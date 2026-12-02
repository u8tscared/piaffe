/* Parcours de paiement de bout en bout avec les VRAIES factures (lot C) et un faux Stripe qui répond comme l'API réelle :
   facture émise → paiement par l'adhérent → webhooks Connect → facture « Payée » et encaissement en comptabilité ;
   remboursement ; prélèvement SEPA ; paiement en plusieurs fois ; lien signé des e-mails ; lecture seule de l'abonnement. */
import { describe, it, expect, afterEach } from "vitest";
import { Hono } from "hono";
import { env, call } from "./helpers";
import { setupClub, addUser, issued } from "./invoicing.helpers";
import { fakeStripe, sendEvent, evtId } from "./billing-helpers";
import { cron } from "../src/billing/routes";
import { connectState, invoicePayUrl, addMonths, splitInstallments, chargeDueInstallments } from "../src/billing/connect";
import { planGuard, computeAccess } from "../src/billing/access";
import { on } from "../src/lib/events";

let fake: ReturnType<typeof fakeStripe> | undefined;
afterEach(() => { fake?.restore(); fake = undefined; });
const j = async (r: Response) => (await r.json()) as any;
const day = (d: number) => new Date(Date.now() + d * 864e5).toISOString();

/** Club réel (factures du lot C) avec un compte Stripe connecté actif, et l'adhérente Léa (m001). */
async function club(o: { ready?: boolean; sepa?: boolean } = {}) {
  const owner = await setupClub({ regime: "franchise" });
  const acct = "acct_" + owner.clubId.slice(-10);
  const ready = o.ready !== false;
  await env.DB.prepare("INSERT INTO connect_accounts (club_id, stripe_account_id, charges_enabled, payouts_enabled, details_submitted, card_enabled, sepa_enabled) VALUES (?,?,?,?,?,?,?)")
    .bind(owner.clubId, acct, ready ? 1 : 0, ready ? 1 : 0, ready ? 1 : 0, ready ? 1 : 0, ready && o.sepa !== false ? 1 : 0).run();
  const lea = await addUser(owner.clubId, "member", "m001");
  return { owner, lea, acct };
}

async function invoiceFor(token: string, cents: number, ref = "m001") {
  return issued(token, { customer_ref: ref, label: "Pension de décembre", lines: [{ label: "Pension complète", category: "boarding", quantity: 1, unit_price: cents }] });
}

async function getInvoice(token: string, id: string) {
  const r = await call(`/api/invoices/${id}`, { token });
  return (await j(r)).invoice ?? (await j(await call(`/api/invoices/${id}`, { token })));
}

/** PaymentIntent tel que Stripe le renvoie (champs utiles). */
function pi(id: string, amount: number, meta: Record<string, string>, method = "card", status = "succeeded") {
  return { id, object: "payment_intent", amount, amount_received: status === "succeeded" ? amount : 0, currency: "eur", status, payment_method_types: [method], latest_charge: "ch_" + id.slice(3), metadata: meta, livemode: false };
}

async function payments(clubId: string, invoiceId: string) {
  return (await env.DB.prepare("SELECT amount, method, stripe_ref FROM invoice_payments WHERE club_id = ? AND invoice_id = ? ORDER BY created_at").bind(clubId, invoiceId).all<any>()).results;
}

describe("paiement par carte de bout en bout (facture réelle)", () => {
  it("l'adhérente paie depuis son espace : facture « Payée », encaissement en comptabilité une seule fois, reçu envoyé", async () => {
    const { owner, lea, acct } = await club();
    const inv = await invoiceFor(owner.token, 42000);
    let meta: Record<string, string> = {};
    fake = fakeStripe({
      "POST /v1/checkout/sessions": (c) => { meta = { piaffe_payment_id: c.params["metadata[piaffe_payment_id]"], piaffe_club_id: c.params["metadata[piaffe_club_id]"], piaffe_invoice_id: c.params["metadata[piaffe_invoice_id]"] }; return { id: "cs_test_card1", object: "checkout.session", url: "https://checkout.stripe.com/c/pay/cs_test_card1", mode: "payment" }; },
      "GET /v1/payment_intents/*": (c) => pi(c.path.split("/").pop()!, 42000, meta),
    });
    const r = await call(`/api/pay/invoice/${inv.id}`, { method: "POST", token: lea.token });
    expect(r.status).toBe(200);
    const out = await j(r);
    expect(out.url).toContain("checkout.stripe.com");
    expect(out.amount_cents).toBe(42000);
    const cs = fake.find("POST", "/v1/checkout/sessions")[0];
    expect(cs.headers["stripe-account"]).toBe(acct);
    expect(cs.params["payment_method_types[0]"]).toBe("card");
    expect(cs.params["payment_method_types[1]"]).toBe("sepa_debit");
    expect(cs.params.success_url).toContain("/mes-factures?paiement=succes");

    // checkout.session.completed (carte : déjà payée) suffit à marquer la facture payée
    const w = await sendEvent({ id: evtId(), type: "checkout.session.completed", account: acct, data: { object: { id: "cs_test_card1", object: "checkout.session", mode: "payment", status: "complete", payment_status: "paid", payment_intent: "pi_test_card1", metadata: meta, amount_total: 42000 } } }, { connect: true });
    expect(w.status).toBe(200);
    let got = await getInvoice(owner.token, inv.id);
    expect(got.status).toBe("paid");
    expect(got.amount_due).toBe(0);
    // payment_intent.succeeded arrive ensuite : aucun doublon en comptabilité
    await sendEvent({ id: evtId(), type: "payment_intent.succeeded", account: acct, data: { object: pi("pi_test_card1", 42000, meta) } }, { connect: true });
    const pays = await payments(owner.clubId, inv.id);
    expect(pays.length).toBe(1);
    expect(pays[0]).toMatchObject({ amount: 42000, method: "card", stripe_ref: "pi:pi_test_card1" });
    const receipts = (await env.DB.prepare("SELECT template FROM email_outbox WHERE to_email = ? AND template = 'payment_receipt'").bind("lea.martin@exemple.fr").all()).results;
    expect(receipts.length).toBe(1);
    // l'adhérente ne peut plus repayer
    got = await j(await call(`/api/pay/invoice/${inv.id}`, { method: "POST", token: lea.token }));
    expect(got.error.code).toBe("nothing_due");
  });

  it("remboursement partiel par le gérant : charge.refunded remet la facture en « partiellement payée » et passe l'écriture négative", async () => {
    const { owner, lea, acct } = await club();
    const inv = await invoiceFor(owner.token, 30000);
    let meta: Record<string, string> = {};
    fake = fakeStripe({ "POST /v1/checkout/sessions": (c) => { meta = { piaffe_payment_id: c.params["metadata[piaffe_payment_id]"], piaffe_club_id: owner.clubId, piaffe_invoice_id: inv.id }; return { id: "cs_test_rf", url: "https://checkout.stripe.com/c/pay/cs_test_rf" }; } });
    await call(`/api/pay/invoice/${inv.id}`, { method: "POST", token: lea.token });
    await sendEvent({ id: evtId(), type: "payment_intent.succeeded", account: acct, data: { object: pi("pi_test_rf", 30000, meta) } }, { connect: true });
    const pay = (await j(await call(`/api/pay/payments?invoice_id=${inv.id}`, { token: owner.token }))).payments[0];
    expect(pay.status).toBe("succeeded");
    expect((await call(`/api/pay/payments/${pay.id}/refund`, { method: "POST", token: lea.token, json: { amount_cents: 100 } })).status).toBe(403);
    const rf = await call(`/api/pay/payments/${pay.id}/refund`, { method: "POST", token: owner.token, json: { amount_cents: 10000 } });
    expect(rf.status).toBe(200);
    expect(fake.find("POST", "/v1/refunds")[0].headers["stripe-account"]).toBe(acct);
    await sendEvent({ id: evtId(), type: "charge.refunded", account: acct, data: { object: { id: "ch_test_rf", object: "charge", payment_intent: "pi_test_rf", amount: 30000, amount_refunded: 10000, refunded: false } } }, { connect: true });
    const got = await getInvoice(owner.token, inv.id);
    expect(got.status).toBe("partially_paid");
    expect(got.amount_due).toBe(10000);
    const pays = await payments(owner.clubId, inv.id);
    expect(pays.map((p: any) => p.amount)).toEqual([30000, -10000]);
    // même événement rejoué : rien de plus
    await sendEvent({ id: evtId(), type: "charge.refunded", account: acct, data: { object: { id: "ch_test_rf", object: "charge", payment_intent: "pi_test_rf", amount: 30000, amount_refunded: 10000 } } }, { connect: true });
    expect((await payments(owner.clubId, inv.id)).length).toBe(2);
  });

  it("prélèvement SEPA via Checkout : « en cours » au retour, payé à payment_intent.succeeded (quelques jours plus tard)", async () => {
    const { owner, lea, acct } = await club();
    const inv = await invoiceFor(owner.token, 18000);
    let meta: Record<string, string> = {};
    fake = fakeStripe({ "POST /v1/checkout/sessions": (c) => { meta = { piaffe_payment_id: c.params["metadata[piaffe_payment_id]"], piaffe_club_id: owner.clubId, piaffe_invoice_id: inv.id }; return { id: "cs_test_sepa", url: "https://checkout.stripe.com/c/pay/cs_test_sepa" }; } });
    await call(`/api/pay/invoice/${inv.id}`, { method: "POST", token: lea.token });
    await sendEvent({ id: evtId(), type: "checkout.session.completed", account: acct, data: { object: { id: "cs_test_sepa", mode: "payment", payment_status: "unpaid", payment_intent: "pi_test_sepa", metadata: meta } } }, { connect: true });
    let pay = (await j(await call(`/api/pay/payments?invoice_id=${inv.id}`, { token: lea.token }))).payments[0];
    expect(pay.status).toBe("processing");
    // pendant le prélèvement, la facture ne peut pas être payée une seconde fois
    expect((await j(await call(`/api/pay/invoice/${inv.id}`, { method: "POST", token: lea.token }))).error.code).toBe("nothing_due");
    await sendEvent({ id: evtId(), type: "payment_intent.succeeded", account: acct, data: { object: pi("pi_test_sepa", 18000, meta, "sepa_debit") } }, { connect: true });
    pay = (await j(await call(`/api/pay/payments?invoice_id=${inv.id}`, { token: lea.token }))).payments[0];
    expect(pay).toMatchObject({ status: "succeeded", method: "sepa_debit" });
    expect((await getInvoice(owner.token, inv.id)).status).toBe("paid");
    expect((await payments(owner.clubId, inv.id))[0].method).toBe("sepa");
  });

  it("une panne de l'enregistrement comptable répond 500 : Stripe renvoie l'événement et la facture finit payée", async () => {
    const { owner, lea, acct } = await club();
    const inv = await invoiceFor(owner.token, 9000);
    let meta: Record<string, string> = {};
    fake = fakeStripe({ "POST /v1/checkout/sessions": (c) => { meta = { piaffe_payment_id: c.params["metadata[piaffe_payment_id]"], piaffe_club_id: owner.clubId, piaffe_invoice_id: inv.id }; return { id: "cs_test_fail", url: "https://checkout.stripe.com/c/pay/cs_test_fail" }; } });
    await call(`/api/pay/invoice/${inv.id}`, { method: "POST", token: lea.token });
    let broken = true;
    on("invoice.paid", () => { if (broken && meta.piaffe_invoice_id === inv.id) { broken = false; throw new Error("D1 indisponible"); } });
    const id = evtId();
    const evt = { id, type: "payment_intent.succeeded", account: acct, data: { object: pi("pi_test_fail", 9000, meta) } };
    expect((await sendEvent(evt, { connect: true })).status).toBe(500);
    expect((await j(await call(`/api/pay/payments?invoice_id=${inv.id}`, { token: owner.token }))).payments[0].status).toBe("pending");
    expect((await sendEvent(evt, { connect: true })).status).toBe(200);
    expect((await getInvoice(owner.token, inv.id)).status).toBe("paid");
    expect((await payments(owner.clubId, inv.id)).length).toBe(1);
  });
});

describe("lien « Payer en ligne » des e-mails", () => {
  it("lien signé seulement si le club encaisse en ligne ; il ouvre Checkout sans connexion ; un lien trafiqué est refusé", async () => {
    const off = await club({ ready: false });
    const invOff = await invoiceFor(off.owner.token, 5000);
    expect(await invoicePayUrl(env, off.owner.clubId, invOff.id)).toBeUndefined();

    const { owner } = await club();
    const inv = await invoiceFor(owner.token, 5000);
    const url = await invoicePayUrl(env, owner.clubId, inv.id);
    expect(url).toMatch(/\/api\/pay\/f\/clb_[^.]+\.[^.]+\.[A-Za-z0-9_-]+$/);
    fake = fakeStripe();
    const path = new URL(url!).pathname;
    const r = await call(path, { redirect: "manual" });
    expect(r.status).toBe(303);
    expect(r.headers.get("location")).toContain("checkout.stripe.test");
    const cs = fake.find("POST", "/v1/checkout/sessions")[0].params;
    expect(cs.success_url).toContain("/api/pay/merci");
    expect(cs.customer_email ?? "").toBe("");
    const bad = await call(path.slice(0, -3) + "AAA");
    expect(bad.status).toBe(404);
    expect(await bad.text()).toContain("Lien invalide");
    // une facture d'un autre club avec la signature d'un club : refusée
    const other = await call(`/api/pay/f/${off.owner.clubId}.${inv.id}.${path.split(".").pop()}`);
    expect(other.status).toBe(404);
    // les pages de retour existent et sont publiques
    expect((await call("/api/pay/merci")).status).toBe(200);
    expect(await (await call("/api/pay/annule")).text()).toContain("Rien n'a été débité");
  });

  it("e-mail de facture : bouton de paiement vers le lien signé quand le club encaisse, aucun sinon", async () => {
    const { owner } = await club();
    const issueSend = await (async () => {
      const d = await call("/api/invoices", { method: "POST", token: owner.token, json: { customer_ref: "m002", label: "Cours", lines: [{ label: "Cours", category: "lesson", quantity: 1, unit_price: 4000 }] } });
      const id = (await j(d)).invoice.id;
      return call(`/api/invoices/${id}/issue`, { method: "POST", token: owner.token, json: { send: true } });
    })();
    expect(issueSend.status).toBe(200);
    const mail = await env.DB.prepare("SELECT html FROM email_outbox WHERE to_email = ? AND template = 'invoice_issued' ORDER BY created_at DESC LIMIT 1").bind("hugo.martin@exemple.fr").first<any>();
    expect(mail.html).toContain("/api/pay/f/");
    expect(mail.html).not.toContain("/payer/");
    const off = await club({ ready: false });
    const d2 = await call("/api/invoices", { method: "POST", token: off.owner.token, json: { customer_ref: "m003", label: "Cours", lines: [{ label: "Cours", category: "lesson", quantity: 1, unit_price: 4000 }] } });
    await call(`/api/invoices/${(await j(d2)).invoice.id}/issue`, { method: "POST", token: off.owner.token, json: { send: true } });
    const mail2 = await env.DB.prepare("SELECT html FROM email_outbox WHERE club_id = ? AND template = 'invoice_issued' ORDER BY created_at DESC LIMIT 1").bind(off.owner.clubId).first<any>();
    expect(mail2.html).not.toContain("/api/pay/f/");
    expect(mail2.html).not.toContain("/payer/");
  });
});

describe("paiement en plusieurs fois (échéancier SEPA)", () => {
  it("l'adhérente choisit 3 fois : mandat signé chez Stripe, échéancier actif, prélèvements mensuels, facture soldée à la dernière", async () => {
    const { owner, lea, acct } = await club();
    const inv = await invoiceFor(owner.token, 60001);
    fake = fakeStripe();
    const r = await call("/api/pay/schedule", { method: "POST", token: lea.token, json: { invoice_id: inv.id, count: 3 } });
    expect(r.status).toBe(200);
    const out = await j(r);
    expect(out.active).toBe(false);
    expect(out.url).toContain("checkout.stripe.test");
    expect(out.installments.map((i: any) => i.amount_cents)).toEqual([20001, 20000, 20000]);
    const setup = fake.find("POST", "/v1/checkout/sessions")[0].params;
    expect(setup.mode).toBe("setup");
    expect(setup["payment_method_types[0]"]).toBe("sepa_debit");
    expect(setup.success_url).toContain("/mes-factures?echeancier=succes");
    const mandateId = setup["metadata[piaffe_mandate_id]"];
    // tant que le mandat n'est pas signé, rien n'est prélevé
    let sch = (await j(await call(`/api/pay/schedules?invoice_id=${inv.id}`, { token: lea.token }))).schedules[0];
    expect(sch.status).toBe("pending_mandate");
    // Stripe confirme le mandat
    await sendEvent({ id: evtId(), type: "setup_intent.succeeded", account: acct, data: { object: { id: "seti_test_3x", object: "setup_intent", status: "succeeded", payment_method: "pm_test_3x", mandate: "mandate_test_3x", metadata: { piaffe_mandate_id: mandateId, piaffe_club_id: owner.clubId } } } }, { connect: true });
    sch = (await j(await call(`/api/pay/schedules?invoice_id=${inv.id}`, { token: lea.token }))).schedules[0];
    expect(sch.status).toBe("active");
    // la carte n'est plus proposée : déjà réglée par échéances
    expect((await j(await call(`/api/pay/invoice/${inv.id}`, { method: "POST", token: lea.token }))).error.code).toBe("schedule_active");
    // chaque mois, le cron prélève l'échéance du jour ; Stripe confirme quelques jours plus tard
    const dates = sch.installments.map((i: any) => i.due_date);
    // aujourd'hui (avant la 1re échéance, J+3) : rien n'est prélevé
    await cron(env, "*/10 * * * *");
    expect(fake.find("POST", "/v1/payment_intents").length).toBe(0);
    // le cron du lot B lit l'heure réelle : on appelle l'implémentation à chaque date d'échéance
    for (let k = 0; k < 3; k++) await chargeDueInstallments(env, new Date(dates[k] + "T12:00:00Z"));
    const pis = fake.find("POST", "/v1/payment_intents");
    expect(pis.length).toBe(3);
    expect(pis.map((p) => Number(p.params.amount))).toEqual([20001, 20000, 20000]);
    expect(pis[0].params.off_session).toBe("true");
    expect(pis[0].params.payment_method).toBe("pm_test_3x");
    for (const p of pis) {
      await sendEvent({ id: evtId(), type: "payment_intent.succeeded", account: acct, data: { object: { ...pi("pi_" + p.params["metadata[piaffe_installment_id]"], Number(p.params.amount), { piaffe_payment_id: p.params["metadata[piaffe_payment_id]"], piaffe_club_id: owner.clubId, piaffe_invoice_id: inv.id }, "sepa_debit") } } }, { connect: true });
    }
    expect((await getInvoice(owner.token, inv.id)).status).toBe("paid");
    sch = (await j(await call(`/api/pay/schedules?invoice_id=${inv.id}`, { token: owner.token }))).schedules[0];
    expect(sch.status).toBe("completed");
    expect((await payments(owner.clubId, inv.id)).length).toBe(3);
  });

  it("avec un prélèvement déjà en place, l'échéancier démarre tout de suite ; un échéancier abandonné n'empêche pas de payer par carte", async () => {
    const { owner, lea } = await club();
    const inv = await invoiceFor(owner.token, 30000);
    const inv2 = await invoiceFor(owner.token, 30000);
    fake = fakeStripe();
    // abandon du formulaire Stripe : l'échéancier reste en attente puis s'efface devant un paiement par carte
    await call("/api/pay/schedule", { method: "POST", token: lea.token, json: { invoice_id: inv.id, count: 2 } });
    expect((await call(`/api/pay/invoice/${inv.id}`, { method: "POST", token: lea.token })).status).toBe(200);
    const sch = (await j(await call(`/api/pay/schedules?invoice_id=${inv.id}`, { token: lea.token }))).schedules[0];
    expect(sch.status).toBe("canceled");
    // mandat actif existant
    await env.DB.prepare("INSERT INTO payment_mandates (id, club_id, person_ref, stripe_customer_id, stripe_payment_method, method, label, status) VALUES (?,?,?,?,?,?,?,?)")
      .bind("mdt_e2e_" + owner.clubId.slice(-6), owner.clubId, "m001", "cus_test_lea", "pm_test_lea", "sepa_debit", "IBAN se terminant par 4321", "active").run();
    const r = await j(await call("/api/pay/schedule", { method: "POST", token: lea.token, json: { invoice_id: inv2.id, count: 3 } }));
    expect(r).toMatchObject({ active: true, mandate_label: "IBAN se terminant par 4321" });
    expect(r.url).toBeUndefined();
  });

  it("garde-fous : nombre d'échéances, montant minimal, facture d'un autre adhérent, SEPA non activé", async () => {
    const { owner, lea } = await club();
    const inv = await invoiceFor(owner.token, 3000);
    const other = await invoiceFor(owner.token, 50000, "m003");
    fake = fakeStripe();
    expect((await j(await call("/api/pay/schedule", { method: "POST", token: lea.token, json: { invoice_id: inv.id, count: 1 } }))).error.code).toBe("invalid_count");
    expect((await j(await call("/api/pay/schedule", { method: "POST", token: lea.token, json: { invoice_id: inv.id, count: 13 } }))).error.code).toBe("invalid_count");
    expect((await j(await call("/api/pay/schedule", { method: "POST", token: lea.token, json: { invoice_id: inv.id, count: 4 } }))).error.code).toBe("amount_too_small");
    expect((await call("/api/pay/schedule", { method: "POST", token: lea.token, json: { invoice_id: other.id, count: 2 } })).status).toBe(403);
    const nosepa = await club({ sepa: false });
    const inv3 = await invoiceFor(nosepa.owner.token, 50000);
    expect((await j(await call("/api/pay/schedule", { method: "POST", token: nosepa.lea.token, json: { invoice_id: inv3.id, count: 2 } }))).error.code).toBe("sepa_not_enabled");
    const opts = await j(await call("/api/pay/options", { token: nosepa.lea.token }));
    expect(opts).toMatchObject({ enabled: true, sepa: false, installments: false, platform: true });
  });

  it("calendrier : même jour chaque mois, borné à la fin du mois ; centimes restants sur la première échéance", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-11-15", 2)).toBe("2027-01-15");
    expect(splitInstallments(10000, 3)).toEqual([3334, 3333, 3333]);
  });
});

describe("activation des paiements du club (Connect) : états affichés au gérant", () => {
  const base = { connected: true, charges_enabled: false, payouts_enabled: false, details_submitted: false, card: false, sepa: false, requirements: [] as string[], disabled_reason: null as string | null };
  it("du compte à créer jusqu'à l'activation, en passant par la vérification Stripe", () => {
    expect(connectState({ ...base, connected: false }, false)).toBe("unavailable");
    expect(connectState({ ...base, connected: false }, true)).toBe("not_started");
    expect(connectState({ ...base, requirements: ["external_account"] }, true)).toBe("in_progress");
    expect(connectState({ ...base }, true)).toBe("in_progress");
    expect(connectState({ ...base, details_submitted: true, disabled_reason: "requirements.pending_verification" }, true)).toBe("pending_verification");
    expect(connectState({ ...base, details_submitted: true, requirements: ["individual.verification.document"], disabled_reason: "requirements.past_due" }, true)).toBe("action_required");
    expect(connectState({ ...base, details_submitted: true, disabled_reason: "rejected.fraud" }, true)).toBe("restricted");
    expect(connectState({ ...base, details_submitted: true, charges_enabled: true }, true)).toBe("active");
  });

  it("retour de Stripe : l'état est relu même sans webhook ; une panne de Stripe garde l'état connu", async () => {
    const { owner, acct } = await club({ ready: false });
    fake = fakeStripe({ "GET /v1/accounts/*": () => ({ id: acct, charges_enabled: false, payouts_enabled: false, details_submitted: true, capabilities: { card_payments: "pending" }, requirements: { currently_due: [], past_due: [], disabled_reason: "requirements.pending_verification" } }) });
    let st = await j(await call("/api/connect/status?refresh=1", { token: owner.token }));
    expect(st).toMatchObject({ state: "pending_verification", details_submitted: true, platform: true });
    fake.restore();
    fake = fakeStripe({ "GET /v1/accounts/*": () => { throw Object.assign(new Error("boom"), { status: 500, type: "api_error" }); } });
    st = await j(await call("/api/connect/status?refresh=1", { token: owner.token }));
    expect(st.state).toBe("pending_verification");
  });
});

describe("abonnement : lecture seule après le délai de grâce", () => {
  it("essai fini depuis plus de 7 jours : écritures refusées (402), lecture, paiement des factures et abonnement permis", async () => {
    const { owner, lea } = await club();
    await env.DB.prepare("UPDATE clubs SET plan_status = 'unpaid', trial_ends_at = ? WHERE id = ?").bind(day(-10), owner.clubId).run();
    const w = await call("/api/records/batch", { method: "POST", token: owner.token, json: { ops: [{ op: "put", coll: "horses", id: "h1", data: { name: "Ulysse" }, op_id: "op_" + owner.clubId }] } });
    expect(w.status).toBe(402);
    const e = await j(w);
    expect(e.error.code).toBe("plan_inactive");
    expect(e.error.details.reason).toBe("blocked_trial");
    expect(e.error.message).toContain("essai est terminée");
    const wm = await call("/api/records/batch", { method: "POST", token: lea.token, json: { ops: [] } });
    expect(wm.status).toBe(402);
    expect((await j(wm)).error.message).toContain("payer vos factures");
    expect((await call("/api/invoices", { method: "POST", token: owner.token, json: { customer_ref: "m001", lines: [] } })).status).toBe(402);
    expect((await call("/api/club/bootstrap", { token: owner.token })).status).toBe(200);
    const boot = await j(await call("/api/club/bootstrap", { token: owner.token }));
    expect(boot.plan_access).toMatchObject({ write: false, reason: "blocked_trial" });
    expect((await call("/api/billing/subscription", { token: owner.token })).status).toBe(200);
    fake = fakeStripe();
    expect((await call("/api/billing/checkout", { method: "POST", token: owner.token, json: { plan: "club", interval: "month" } })).status).toBe(200);
    expect((await call("/api/pay/options", { token: lea.token })).status).toBe(200);
  });

  it("pendant le délai de grâce tout marche et l'appli connaît la date de blocage", async () => {
    const { owner } = await club();
    await env.DB.prepare("UPDATE clubs SET plan_status = 'unpaid', trial_ends_at = ? WHERE id = ?").bind(day(-2), owner.clubId).run();
    const boot = await j(await call("/api/club/bootstrap", { token: owner.token }));
    expect(boot.plan_access).toMatchObject({ write: true, reason: "trial_grace" });
    const w = await call("/api/records/batch", { method: "POST", token: owner.token, json: { ops: [] } });
    expect(w.status).toBe(200);
  });

  it("sans clé Stripe sur le serveur, rien n'est jamais bloqué (le club ne pourrait pas régulariser)", async () => {
    const app = new Hono<any>();
    app.use("*", async (c, next) => { c.set("club", { id: "clb_x" }); c.set("membership", { role: "owner" }); await next(); });
    app.use("*", planGuard);
    app.post("/api/records/batch", (c) => c.json({ ok: true }));
    await env.DB.prepare("INSERT OR IGNORE INTO clubs (id, name, slug, plan_status, trial_ends_at) VALUES ('clb_x', 'X', 'x-nokey', 'unpaid', ?)").bind(day(-30)).run();
    const blocked = await app.request("/api/records/batch", { method: "POST" }, { ...env });
    expect(blocked.status).toBe(402);
    const free = await app.request("/api/records/batch", { method: "POST" }, { ...env, STRIPE_SECRET_KEY: "" });
    expect(free.status).toBe(200);
  });

  it("essai terminé sans abonnement : motif « fin d'essai », pas « impayé »", () => {
    const now = Date.now();
    const s = { plan_status: "unpaid", trial_ends_at: new Date(now - 10 * 864e5).toISOString(), past_due_since: null, stripe_subscription_id: null };
    expect(computeAccess(s, now).reason).toBe("blocked_trial");
    expect(computeAccess({ ...s, stripe_subscription_id: "sub_1", past_due_since: new Date(now - 864e5).toISOString() }, now).reason).toBe("past_due_grace");
  });
});
