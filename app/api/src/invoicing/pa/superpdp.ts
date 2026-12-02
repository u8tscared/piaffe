import type { Env } from "../../env";
import type { PaProvider, PaAccount, LifecycleEvent } from "./types";
import { PaError, paFetch } from "./types";

/**
 * Adaptateur SUPER PDP (plateforme agréée, https://www.superpdp.tech), choisi pour son coût quasi nul :
 * compte gratuit jusqu'à 1 000 factures par mois, API à 0,01 € HT par facture, e-reporting compté une facture
 * par jour (voir REGLES.md).
 *
 * Sources (vérifiées le 2 décembre 2026) :
 * - spécification OpenAPI publique « SUPER PDP API 1.10.0.beta » (https://www.superpdp.tech/openapi, copie dans le
 *   dépôt QrCommunication/skills) : routes /v1.beta/…, OAuth2 (authorization code et client credentials), schémas
 *   invoice, event, directory_entry, http_ko ;
 * - SDK PHP bluerock/superpdp-php-client (MIT) et module Invoice Ninja LightD31/invoiceninja-superpdp (testé contre
 *   l'API 1.38.0.beta) : dépôt d'un Factur-X en corps brut « application/pdf », paramètres external_id (64 caractères)
 *   et processing_rule (B2B, B2C, B2BInt), détail de l'encaissement fr:212 (reported_data).
 *
 * E-reporting : SUPER PDP n'expose pas de route de dépôt de totaux agrégés. Il calcule lui-même l'e-reporting à
 * partir des factures aux particuliers déposées avec processing_rule=B2C (jamais remises au client) et des statuts
 * fr:212 « Encaissée ». D'où ereporting = "per_invoice".
 *
 * Authentification : chaque club autorise Stabl sur son propre compte SUPER PDP (OAuth2 authorization code), Stabl agit
 * ensuite pour son compte. EINVOICE_API_KEY = « client_id:client_secret » de l'application Stabl créée chez SUPER PDP.
 * Bac à sable ou production : c'est l'application (le couple client_id/client_secret) qui décide, l'URL est la même.
 */
export const SUPERPDP_BASE = "https://api.superpdp.tech";

/** Statuts techniques propres à SUPER PDP qui signifient un échec définitif du dépôt. */
export const SUPERPDP_FAILURES = new Set(["api:invalid", "api:rejected"]);

function client(env: Env) {
  const raw = String(env.EINVOICE_API_KEY || "").trim();
  const i = raw.indexOf(":");
  const id = i > 0 ? raw.slice(0, i).trim() : "", secret = i > 0 ? raw.slice(i + 1).trim() : "";
  if (!id || !secret) throw new PaError("auth", "La clé EINVOICE_API_KEY (client_id:client_secret SUPER PDP) n'est pas configurée.");
  return { id, secret };
}

async function tokenRequest(env: Env, params: Record<string, string>) {
  const { id, secret } = client(env);
  const r = await paFetch(SUPERPDP_BASE + "/oauth2/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({ ...params, client_id: id, client_secret: secret }).toString(),
  });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new PaError("auth", "La plateforme a refusé l'authentification : reconnectez le compte de facture électronique.", r.status);
  return { access_token: j.access_token as string, refresh_token: (j.refresh_token as string) || params.refresh_token, expires_at: Date.now() + (Number(j.expires_in) || 3600) * 1000 - 60_000 };
}

async function token(env: Env, acc: PaAccount, self: PaProvider, force = false): Promise<string> {
  const c = acc.credentials;
  if (!force && c.access_token && c.expires_at && c.expires_at > Date.now()) return c.access_token;
  if (!c.refresh_token) throw new PaError("auth", "Le compte de facture électronique doit être reconnecté.");
  const t = await tokenRequest(env, { grant_type: "refresh_token", refresh_token: c.refresh_token });
  Object.assign(acc.credentials, t);
  self.refreshed?.set(acc.club_id, { ...acc.credentials }); // rotation : l'ancien jeton de rafraîchissement est invalide
  return t.access_token;
}

/** Message d'erreur de la plateforme (schéma http_ko : { code, http_status_code, message }). */
async function errMessage(r: Response): Promise<string> {
  const txt = await r.text().catch(() => "");
  try { const j = JSON.parse(txt); return String(j.message || j.error || j.detail || "").slice(0, 300); } catch { return txt.slice(0, 300); }
}

async function api(env: Env, acc: PaAccount, self: PaProvider, path: string, init: RequestInit = {}): Promise<Response> {
  let r: Response | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const t = await token(env, acc, self, attempt > 0);
    const h = new Headers(init.headers); h.set("authorization", "Bearer " + t); if (!h.has("accept")) h.set("accept", "application/json");
    r = await paFetch(SUPERPDP_BASE + path, { ...init, headers: h });
    // Jeton révoqué avant son expiration : un seul renouvellement, puis on demande de reconnecter.
    if (r.status !== 401 || !acc.credentials.refresh_token) break;
  }
  if (r!.status === 401 || r!.status === 403) throw new PaError("auth", "Le compte de facture électronique doit être reconnecté.", r!.status);
  if (r!.status === 404) throw new PaError("not_supported", "Service non disponible chez la plateforme.", 404);
  if (r!.status === 400 || r!.status === 409 || r!.status === 422) {
    throw new PaError("rejected", "Refusé par la plateforme : " + ((await errMessage(r!)) || "format invalide"), r!.status);
  }
  if (!r!.ok) throw new PaError("unavailable", "La plateforme ne répond pas, nouvel essai automatique plus tard.", r!.status);
  return r!;
}

/** « fr:205 » → « 205 » ; les statuts techniques « api:… » sont gardés tels quels. */
export const code = (s: string) => String(s || "").replace(/^fr:/, "");
/** Motif d'un événement : details[].reason, data.reason, sinon le texte du statut pour un échec. */
function reasonOf(e: any): string | null {
  const d = (Array.isArray(e.details) ? e.details : []).map((x: any) => x && x.reason).filter(Boolean);
  const r = d.length ? d.join(", ") : e.data && typeof e.data === "object" && e.data.reason ? String(e.data.reason) : null;
  if (r) return String(r).slice(0, 500);
  const c = code(e.status_code);
  return SUPERPDP_FAILURES.has(c) || c === "210" || c === "213" || c === "207" ? (e.status_text ? String(e.status_text).slice(0, 500) : null) : null;
}
const eur = (cents: number) => (cents / 100).toFixed(2);

export const superpdp: PaProvider = {
  name: "superpdp",
  ereporting: "per_invoice",
  refreshed: new Map(),

  async connect(env, club, redirectUri) {
    if (!club.siren) throw new PaError("rejected", "Renseignez le SIREN de votre structure avant de la raccorder à la plateforme.");
    const { id } = client(env);
    const state = crypto.randomUUID();
    const u = new URL(SUPERPDP_BASE + "/oauth2/authorize");
    u.searchParams.set("response_type", "code"); u.searchParams.set("client_id", id);
    u.searchParams.set("redirect_uri", redirectUri); u.searchParams.set("state", state);
    return { status: "pending", authorize_url: u.toString(), credentials: { state, siren: club.siren } };
  },

  async completeConnect(env, code_, redirectUri) {
    const t = await tokenRequest(env, { grant_type: "authorization_code", code: code_, redirect_uri: redirectUri });
    const r = await paFetch(SUPERPDP_BASE + "/v1.beta/companies/me", { headers: { authorization: "Bearer " + t.access_token, accept: "application/json" } });
    const me: any = r.ok ? await r.json().catch(() => ({})) : {};
    return {
      external_id: me.id != null ? String(me.id) : me.number || null,
      credentials: { ...t, siren: me.number || null, company_name: me.formal_name || me.trade_name || null, env: me.env || null, number_scheme: me.number_scheme || null },
    };
  },

  /** Inscription du club dans l'annuaire de la réforme (PPF), adresse 0225:SIREN : c'est ce qui lui permet de recevoir. */
  async ensureDirectory(env, acc, siren) {
    try {
      const j: any = await (await api(env, acc, this, "/v1.beta/directory_entries")).json();
      const ppf = (j.data || []).filter((e: any) => e.directory === "ppf" && !e.is_replyto);
      if (ppf.some((e: any) => e.status === "created")) return "exists";
      if (ppf.length) return ppf.some((e: any) => e.status === "pending") ? "pending" : "error";
      const c: any = await (await api(env, acc, this, "/v1.beta/directory_entries", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ directory: "ppf", identifier: "0225:" + siren }),
      })).json();
      return c.status === "created" ? "created" : c.status === "error" ? "error" : "pending";
    } catch (e) {
      if (e instanceof PaError && e.code === "auth") throw e;
      return "error";
    }
  },

  async submitInvoice(env, acc, doc) {
    const q = new URLSearchParams({ external_id: doc.external_id.slice(0, 64), processing_rule: doc.channel === "b2c" ? "B2C" : "B2B" });
    const r = await api(env, acc, this, `/v1.beta/invoices?${q}`, {
      method: "POST", headers: { "content-type": "application/pdf" }, body: doc.pdf,
    });
    const j: any = await r.json().catch(() => ({}));
    if (j.id == null) throw new PaError("unavailable", "Réponse inattendue de la plateforme, nouvel essai automatique plus tard.");
    const evs = Array.isArray(j.events) ? j.events : [];
    const last = evs.length ? evs[evs.length - 1] : null;
    return { ref: String(j.id), code: last ? code(last.status_code) : "api:uploaded" };
  },

  async getStatus(env, acc, since) {
    const events: LifecycleEvent[] = [];
    let cursor = since;
    for (let page = 0; page < 20; page++) {
      const q = new URLSearchParams({ limit: "500" }); if (cursor) q.set("starting_after_id", cursor);
      const j: any = await (await api(env, acc, this, "/v1.beta/invoice_events?" + q)).json();
      for (const e of j.data || []) {
        events.push({ provider_event_id: String(e.id), invoice_ref: String(e.invoice_id), code: code(e.status_code), at: e.created_at || new Date().toISOString(), reason: reasonOf(e) });
        cursor = String(e.id);
      }
      if (!j.has_after) break;
    }
    return { events, cursor };
  },

  async sendStatus(env, acc, invoiceRef, statusCode, opts) {
    const body: Record<string, unknown> = { invoice_id: Number(invoiceRef) || invoiceRef, status_code: "fr:" + statusCode };
    const pay = opts?.payment;
    // Encaissement complet : sans détail, la plateforme déclare le total de la facture (documenté). Sinon, montant
    // encaissé TTC par taux (MDG-43, code MEN), au format accepté par l'API (reported_data).
    if (statusCode === "212" && pay && !pay.full) {
      body.details = [{
        reported_data: pay.parts.map((p) => ({ amount: eur(p.ttc), currency_code: "EUR", type_code: "MEN", value_percent: (p.rate_bp / 100).toFixed(2), date: pay.date })),
      }];
    } else if (opts?.reason) body.details = [{ reason: String(opts.reason).slice(0, 200) }];
    await api(env, acc, this, "/v1.beta/invoice_events", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  },

  async submitEreporting() {
    throw new PaError("not_supported", "SUPER PDP calcule l'e-reporting à partir des factures déposées : pas de dépôt séparé.");
  },

  async listIncoming(env, acc, cursor) {
    const items: { ref: string; received_at: string }[] = [];
    let c = cursor;
    for (let page = 0; page < 10; page++) {
      const q = new URLSearchParams({ direction: "in", limit: "100" }); if (c) q.set("starting_after_id", c);
      const j: any = await (await api(env, acc, this, "/v1.beta/invoices?" + q)).json();
      for (const i of j.data || []) { items.push({ ref: String(i.id), received_at: i.created_at || new Date().toISOString() }); c = String(i.id); }
      if (!j.has_after) break;
    }
    return { items, cursor: c };
  },

  async fetchIncoming(env, acc, ref) {
    const r = await api(env, acc, this, `/v1.beta/invoices/${encodeURIComponent(ref)}/download`, { headers: { accept: "application/pdf, application/xml, */*" } });
    const type = r.headers.get("content-type") || "";
    const buf = new Uint8Array(await r.arrayBuffer());
    if (/pdf/.test(type) || (buf[0] === 0x25 && buf[1] === 0x50)) return { ref, format: "facturx", xml: null, pdf: buf };
    const xml = new TextDecoder().decode(buf);
    return { ref, format: xml.includes("urn:oasis:names:specification:ubl") ? "ubl" : "cii", xml, pdf: null };
  },
};
