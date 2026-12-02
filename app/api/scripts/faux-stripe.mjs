/* Faux Stripe pour la recette locale des paiements (aucune donnée réelle, aucun appel à stripe.com).
   Répond comme l'API Stripe aux appels du Worker, affiche de fausses pages Checkout / activation Connect / portail,
   et envoie des webhooks signés (même format que Stripe) vers /webhooks/stripe et /webhooks/stripe-connect.

   Usage (voir scripts/parcours-paiements.mjs) :
     node scripts/faux-stripe.mjs --port=12111 --app=http://localhost:8791 --secret=whsec_plateforme --connect-secret=whsec_connect
   et dans app/api/.dev.vars : STRIPE_SECRET_KEY=sk_test_faux, STRIPE_API_BASE=http://localhost:12111,
   STRIPE_WEBHOOK_SECRET=whsec_plateforme, STRIPE_CONNECT_WEBHOOK_SECRET=whsec_connect (pris en compte seulement en local).
   Commandes de recette : POST /__test/activate?acct=… (Stripe a fini de vérifier le compte), GET /__test/state. */
import http from "node:http";
import crypto from "node:crypto";

const arg = (k, d) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=") || d;
const PORT = Number(arg("port", "12111"));
const APP = arg("app", "http://localhost:8791");
const SECRET = arg("secret", "whsec_plateforme");
const CSECRET = arg("connect-secret", "whsec_connect");
const ME = `http://localhost:${PORT}`;

let n = 0;
const id = (p) => `${p}_faux${Date.now().toString(36)}${(n++).toString(36)}`;
const now = () => Math.floor(Date.now() / 1000);
const S = { accounts: {}, sessions: {}, pis: {}, subs: {}, customers: {}, events: [] };

/** a[b][0][c]=v → objet imbriqué */
function parseForm(raw) {
  const out = {};
  for (const [k, v] of new URLSearchParams(raw)) {
    const parts = k.replace(/\]/g, "").split("[");
    let o = out;
    parts.forEach((p, i) => { if (i === parts.length - 1) o[p] = v; else o = o[p] ||= {}; });
  }
  return out;
}

async function webhook(type, object, account) {
  const evt = { id: id("evt"), object: "event", api_version: "2026-11-18.endive", created: now(), livemode: false, type, data: { object }, ...(account ? { account } : {}) };
  const payload = JSON.stringify(evt);
  const t = now();
  const sig = crypto.createHmac("sha256", account ? CSECRET : SECRET).update(`${t}.${payload}`).digest("hex");
  const url = APP + (account ? "/webhooks/stripe-connect" : "/webhooks/stripe");
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "stripe-signature": `t=${t},v1=${sig}` }, body: payload });
  const body = await r.text();
  S.events.push({ type, account: account || null, status: r.status });
  console.log(`  webhook ${type}${account ? " (" + account + ")" : ""} → ${r.status} ${body.slice(0, 120)}`);
  return r.status;
}

function account(aid) {
  const a = S.accounts[aid];
  const active = a.active, submitted = a.submitted;
  return { id: aid, object: "account", type: "standard", country: "FR", email: a.email, default_currency: "eur",
    charges_enabled: active, payouts_enabled: active, details_submitted: submitted,
    capabilities: { card_payments: active ? "active" : "inactive", sepa_debit_payments: active ? "active" : "inactive" },
    requirements: { currently_due: submitted ? [] : ["external_account", "representative.first_name", "company.tax_id"], past_due: [], eventually_due: [], disabled_reason: active ? null : submitted ? "requirements.pending_verification" : "requirements.past_due" } };
}

const page = (title, body) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${title}</title><style>body{font:16px system-ui;margin:40px;background:#f6f9fc}main{background:#fff;max-width:460px;margin:auto;padding:28px;border-radius:12px;box-shadow:0 4px 20px #0001}button{font:inherit;padding:10px 18px;margin:6px 6px 0 0}</style></head><body><main><p style="color:#635bff;font-weight:700">FAUX STRIPE (recette)</p>${body}</main></body></html>`;

function piFor(sess, status = "succeeded", method = "card") {
  const pid = id("pi");
  const meta = (sess.payment_intent_data && sess.payment_intent_data.metadata) || sess.metadata || {};
  const amount = Number(sess.line_items?.["0"]?.price_data?.unit_amount || 0);
  const pi = { id: pid, object: "payment_intent", amount, amount_received: status === "succeeded" ? amount : 0, currency: "eur", status, payment_method_types: [method], latest_charge: "ch_" + pid.slice(3), metadata: meta, customer: sess.customer || null };
  S.pis[pid] = { ...pi, account: sess.account };
  return pi;
}

async function api(req, res, path, params, acct) {
  const m = req.method;
  const send = (o, st = 200) => { res.writeHead(st, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (m === "POST" && path === "/v1/accounts") { const aid = id("acct"); S.accounts[aid] = { email: params.email, submitted: false, active: false }; return send(account(aid)); }
  let x;
  if (m === "GET" && (x = path.match(/^\/v1\/accounts\/(acct_\w+)$/))) return S.accounts[x[1]] ? send(account(x[1])) : send({ error: { type: "invalid_request_error", message: "No such account" } }, 404);
  if (m === "POST" && path === "/v1/account_links") return send({ object: "account_link", url: `${ME}/connect/onboard?acct=${params.account}&return=${encodeURIComponent(params.return_url)}`, expires_at: now() + 300 });
  if (m === "POST" && path === "/v1/customers") { const cid = id("cus"); S.customers[cid] = { ...params, account: acct }; return send({ id: cid, object: "customer", email: params.email || null }); }
  if (m === "GET" && path === "/v1/prices") { const k = params.lookup_keys?.["0"]; const amounts = { essentiel: 5900, club: 14900, domaine: 28900 }; const p = (k || "").split("_")[1]; return send({ object: "list", data: [{ id: "price_" + k, object: "price", lookup_key: k, unit_amount: (amounts[p] || 9900) * (k.endsWith("year") ? 10 : 1), currency: "eur" }] }); }
  if (m === "GET" && path === "/v1/promotion_codes") return send({ object: "list", data: [] });
  if (m === "POST" && path === "/v1/checkout/sessions") {
    const sid = id("cs"); S.sessions[sid] = { ...params, id: sid, account: acct, status: "open" };
    return send({ id: sid, object: "checkout.session", mode: params.mode, url: `${ME}/checkout/${sid}`, status: "open" });
  }
  if (m === "POST" && (x = path.match(/^\/v1\/checkout\/sessions\/(cs_\w+)\/expire$/))) { if (S.sessions[x[1]]) S.sessions[x[1]].status = "expired"; return send({ id: x[1], status: "expired" }); }
  if (m === "GET" && (x = path.match(/^\/v1\/payment_intents\/(pi_\w+)$/))) return S.pis[x[1]] ? send(S.pis[x[1]]) : send({ error: { type: "invalid_request_error", message: "No such payment_intent" } }, 404);
  if (m === "GET" && path.startsWith("/v1/payment_methods/")) return send({ id: path.split("/").pop(), object: "payment_method", type: "sepa_debit", sepa_debit: { last4: "3000", country: "FR" } });
  if (m === "POST" && path.match(/^\/v1\/payment_methods\/.+\/detach$/)) return send({ id: path.split("/")[3], object: "payment_method" });
  if (m === "POST" && path === "/v1/payment_intents") {
    // prélèvement hors session d'une échéance : « processing » puis succès quelques jours plus tard (ici, tout de suite)
    const pid = id("pi");
    const pi = { id: pid, object: "payment_intent", amount: Number(params.amount), amount_received: 0, currency: "eur", status: "processing", payment_method_types: [params["payment_method_types"]?.["0"] || "sepa_debit"], metadata: params.metadata || {}, latest_charge: "ch_" + pid.slice(3) };
    S.pis[pid] = { ...pi, account: acct };
    setTimeout(() => { const ok = { ...pi, status: "succeeded", amount_received: pi.amount }; S.pis[pid] = { ...ok, account: acct }; webhook("payment_intent.succeeded", ok, acct); }, 800);
    return send(pi);
  }
  if (m === "POST" && path === "/v1/refunds") {
    const pi = S.pis[params.payment_intent]; const amount = Number(params.amount);
    pi.refunded = (pi.refunded || 0) + amount;
    setTimeout(() => webhook("charge.refunded", { id: pi.latest_charge, object: "charge", payment_intent: pi.id, amount: pi.amount, amount_refunded: pi.refunded, refunded: pi.refunded >= pi.amount }, acct), 500);
    return send({ id: id("re"), object: "refund", status: "succeeded", amount });
  }
  if (m === "POST" && path === "/v1/billing_portal/sessions") return send({ id: id("bps"), object: "billing_portal.session", url: `${ME}/portal?return=${encodeURIComponent(params.return_url)}` });
  if (m === "GET" && (x = path.match(/^\/v1\/subscriptions\/(sub_\w+)$/))) return send(S.subs[x[1]]);
  if (m === "GET" && path === "/v1/subscriptions") return send({ object: "list", data: Object.values(S.subs).filter((s) => s.customer === params.customer) });
  if (m === "POST" && path.match(/^\/v1\/customers\/.+\/balance_transactions$/)) return send({ id: id("cbtxn") });
  return send({ error: { type: "invalid_request_error", message: "Faux Stripe : route inconnue " + m + " " + path } }, 404);
}

async function pages(req, res, u) {
  const html = (h, st = 200) => { res.writeHead(st, { "content-type": "text/html; charset=utf-8" }); res.end(h); };
  const go = (to) => { res.writeHead(303, { location: to }); res.end(); };
  let x;
  if (u.pathname === "/connect/onboard") {
    const a = S.accounts[u.searchParams.get("acct")];
    if (req.method === "GET") return html(page("Activation Stripe", `<h1>Activez les paiements</h1><p>Compte ${u.searchParams.get("acct")}</p><form method="post"><button id="faux-submit">Envoyer mes informations</button></form>`));
    a.submitted = true;
    await webhook("account.updated", account(u.searchParams.get("acct")), u.searchParams.get("acct"));
    return go(u.searchParams.get("return"));
  }
  if ((x = u.pathname.match(/^\/checkout\/(cs_\w+)$/))) {
    const s = S.sessions[x[1]];
    if (!s || s.status !== "open") return html(page("Session expirée", "<h1>Session expirée</h1>"), 410);
    const amount = Number(s.line_items?.["0"]?.price_data?.unit_amount || 0);
    if (req.method === "GET") return html(page("Paiement", `<h1 id="faux-title">${s.mode === "setup" ? "Mandat de prélèvement SEPA" : s.mode === "subscription" ? "Abonnement" : "Payer " + (amount / 100).toFixed(2) + " €"}</h1><p>Mode : ${s.mode}${s.account ? " · compte " + s.account : ""}</p>
      <form method="post" action="/checkout/${s.id}/pay"><input type="hidden" name="method" value="card"><button id="faux-pay">${s.mode === "setup" ? "Signer le mandat (IBAN FR76…3000)" : "Payer par carte 4242"}</button></form>
      ${s.mode === "payment" ? `<form method="post" action="/checkout/${s.id}/pay"><input type="hidden" name="method" value="sepa_debit"><button id="faux-sepa">Payer par prélèvement SEPA</button></form>` : ""}
      <p><a id="faux-cancel" href="${s.cancel_url}">← Retour (annuler)</a></p>`));
  }
  if ((x = u.pathname.match(/^\/checkout\/(cs_\w+)\/pay$/)) && req.method === "POST") {
    const s = S.sessions[x[1]];
    const form = parseForm(await body(req));
    const method = form.method || "card";
    s.status = "complete";
    const success = String(s.success_url).replace("{CHECKOUT_SESSION_ID}", s.id);
    if (s.mode === "payment") {
      const sepa = method === "sepa_debit";
      const pi = piFor(s, sepa ? "processing" : "succeeded", method);
      await webhook("checkout.session.completed", { id: s.id, object: "checkout.session", mode: "payment", status: "complete", payment_status: sepa ? "unpaid" : "paid", payment_intent: pi.id, metadata: s.metadata || {}, client_reference_id: s.client_reference_id }, s.account);
      if (!sepa) await webhook("payment_intent.succeeded", pi, s.account);
      else setTimeout(async () => { const ok = { ...pi, status: "succeeded", amount_received: pi.amount }; S.pis[pi.id] = { ...ok, account: s.account }; await webhook("payment_intent.succeeded", ok, s.account); }, 1500);
    } else if (s.mode === "setup") {
      const si = { id: id("seti"), object: "setup_intent", status: "succeeded", payment_method: id("pm"), mandate: id("mandate"), metadata: (s.setup_intent_data && s.setup_intent_data.metadata) || s.metadata || {} };
      await webhook("checkout.session.completed", { id: s.id, object: "checkout.session", mode: "setup", status: "complete", setup_intent: si, metadata: s.metadata || {} }, s.account);
    } else if (s.mode === "subscription") {
      const subId = id("sub");
      const key = String(s.line_items?.["0"]?.price || "").replace(/^price_/, "");
      const trialEnd = s.subscription_data?.trial_end ? Number(s.subscription_data.trial_end) : null;
      const sub = { id: subId, object: "subscription", customer: s.customer, status: trialEnd ? "trialing" : "active", trial_end: trialEnd, cancel_at_period_end: false, metadata: s.subscription_data?.metadata || {},
        items: { data: [{ price: { id: "price_" + key, lookup_key: key }, current_period_end: (trialEnd || now()) + 30 * 86400 }] } };
      S.subs[subId] = sub;
      await webhook("checkout.session.completed", { id: s.id, object: "checkout.session", mode: "subscription", customer: s.customer, subscription: subId, client_reference_id: s.client_reference_id }, null);
      await webhook("customer.subscription.created", sub, null);
      if (!trialEnd) await webhook("invoice.paid", { id: id("in"), object: "invoice", customer: s.customer, subscription: subId, amount_paid: 14900, number: "STABL-0001", hosted_invoice_url: ME + "/invoice", period_start: now(), period_end: now() + 30 * 86400 }, null);
    }
    return go(success);
  }
  if (u.pathname === "/portal") return html(page("Portail client", `<h1>Portail client</h1><p>Factures, moyen de paiement, résiliation.</p><p><a id="faux-back" href="${u.searchParams.get("return")}">← Retour à Stabl</a></p>`));
  return html(page("Introuvable", "<h1>404</h1>"), 404);
}

function body(req) { return new Promise((ok) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => ok(b)); }); }

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, ME);
    if (u.pathname === "/__test/state") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify(S)); }
    if (u.pathname === "/__test/activate") {
      const aid = u.searchParams.get("acct"); S.accounts[aid].active = true; S.accounts[aid].submitted = true;
      const st = await webhook("account.updated", account(aid), aid);
      res.writeHead(200); return res.end(String(st));
    }
    if (u.pathname.startsWith("/v1/")) {
      const raw = req.method === "GET" || req.method === "DELETE" ? u.searchParams.toString() : await body(req);
      if (!/^Bearer sk_test_/.test(req.headers.authorization || "")) { res.writeHead(401); return res.end(JSON.stringify({ error: { type: "invalid_request_error", message: "Invalid API Key" } })); }
      return api(req, res, u.pathname, parseForm(raw), req.headers["stripe-account"] || null);
    }
    return pages(req, res, u);
  } catch (e) { console.error(e); res.writeHead(500); res.end(String(e)); }
}).listen(PORT, () => console.log("faux Stripe sur " + ME + " → webhooks vers " + APP));
