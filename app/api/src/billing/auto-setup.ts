/*
 * Mise en route automatique de Stripe : dès qu'une clé Stripe est posée (test ou réelle), la tâche des
 * 10 minutes crée ce qui manque dans le compte, sans rien à copier à la main :
 *   - le webhook « plateforme » (/webhooks/stripe) et le webhook « Connect » (/webhooks/stripe-connect),
 *     leurs secrets de signature étant gardés en base (server_secrets) ;
 *   - le catalogue (produits, prix, coupons) via ensureCatalog.
 * Un webhook qui pointe déjà vers la bonne adresse n'est pas recréé (son secret reste celui de Cloudflare).
 * Un échec est réessayé au plus une fois par heure.
 */
import type { Env } from "../env";
import { getServerSecret, setServerSecret } from "../lib/server-secrets";
import { catalog } from "./plans";
import { ensureCatalog, type Req } from "./setup-stripe";
import { STRIPE_API_VERSION, StripeError, stripeRequest } from "./stripe";
import { appUrl, vatRegime } from "./common";
import { CONNECT_EVENTS, PLATFORM_EVENTS } from "./webhooks";
import { clearPriceCache } from "./subscription";

export const SETUP_VERSION = "1";

export function stripeMode(env: Env): "live" | "test" | null {
  const k = String(env.STRIPE_SECRET_KEY || "");
  if (!k) return null;
  return /^(sk|rk)_live_/.test(k) ? "live" : "test";
}

/** Secrets de signature acceptés pour une source : celui de Cloudflare, puis celui créé par l'appli. */
export async function webhookSecrets(env: Env, source: "platform" | "connect"): Promise<string> {
  const fromEnv = (source === "platform" ? env.STRIPE_WEBHOOK_SECRET : env.STRIPE_CONNECT_WEBHOOK_SECRET) || "";
  const mode = stripeMode(env);
  const stored = mode ? await getServerSecret(env.DB, `stripe_whsec_${source}_${mode}`) : null;
  return [fromEnv, stored || ""].filter(Boolean).join(",");
}

export type SetupResult = { mode: string; done: boolean; log: string[]; error?: string };

export async function stripeAutoSetup(env: Env, opts: { force?: boolean; now?: number } = {}): Promise<SetupResult | null> {
  const mode = stripeMode(env);
  if (!mode) return null;
  const db = env.DB;
  const doneKey = `stripe_setup_${mode}`, failKey = `stripe_setup_${mode}_failed_at`;
  const now = opts.now ?? Date.now();
  if (!opts.force) {
    if ((await getServerSecret(db, doneKey)) === SETUP_VERSION) return { mode, done: true, log: [] };
    const failed = Number(await getServerSecret(db, failKey) || 0);
    if (failed && now - failed < 3600e3) return { mode, done: false, log: [], error: "réessai plus tard" };
  }
  const log: string[] = [];
  try {
    const list = await stripeRequest<{ data: { id: string; url: string; status: string }[] }>(env, "GET", "/v1/webhook_endpoints", { limit: 100 });
    for (const [source, path, events, connect] of [
      ["platform", "/webhooks/stripe", PLATFORM_EVENTS, false],
      ["connect", "/webhooks/stripe-connect", CONNECT_EVENTS, true],
    ] as const) {
      const url = appUrl(env, path);
      const secretKey = `stripe_whsec_${source}_${mode}`;
      const existing = (list.data || []).find((w) => w.url === url);
      if (existing) {
        if (existing.status !== "enabled") await stripeRequest(env, "POST", `/v1/webhook_endpoints/${existing.id}`, { disabled: false });
        await stripeRequest(env, "POST", `/v1/webhook_endpoints/${existing.id}`, { enabled_events: [...events] });
        log.push(`Webhook ${source} déjà présent, événements mis à jour`);
        continue;
      }
      const created = await stripeRequest<{ id: string; secret: string }>(env, "POST", "/v1/webhook_endpoints", {
        url, enabled_events: [...events], connect: connect || undefined, api_version: STRIPE_API_VERSION,
        description: source === "platform" ? "Stabl : abonnements des clubs" : "Stabl : paiements des adhérents (Connect)",
      }, { idempotencyKey: `stabl_whk_${source}_${mode}_${SETUP_VERSION}` });
      if (created?.secret) await setServerSecret(db, secretKey, created.secret);
      log.push(`Webhook ${source} créé`);
    }
    const req: Req = async (m, p, params) => {
      try { return { status: 200, data: await stripeRequest(env, m, p, params || {}) }; }
      catch (e) { if (e instanceof StripeError) return { status: e.status, data: { error: { message: e.message } } }; throw e; }
    };
    log.push(...await ensureCatalog(req, catalog(), { vatRegime: vatRegime(env) }));
    clearPriceCache();
    await setServerSecret(db, doneKey, SETUP_VERSION);
    console.log("stripe auto-setup", mode, log.length, "étapes");
    return { mode, done: true, log };
  } catch (e) {
    const msg = e instanceof StripeError ? `${e.status} ${e.type} ${e.code || ""}`.trim() : String((e as Error)?.message || e);
    console.error("stripe auto-setup", mode, msg);
    await setServerSecret(db, failKey, String(now));
    return { mode, done: false, log, error: msg };
  }
}
