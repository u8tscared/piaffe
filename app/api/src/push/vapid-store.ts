/*
 * Clés des notifications : celles de Cloudflare (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY) si elles sont posées,
 * sinon une paire créée par le serveur au premier besoin et gardée en base (server_secrets). Ainsi les
 * notifications marchent sans aucune saisie. Ne jamais changer la paire : les téléphones abonnés la gardent.
 */
import type { Env } from "../env";
import { getServerSecret } from "../lib/server-secrets";
import { generateVapidKeys, vapidFromEnv, type Vapid } from "./webpush";

let cached: { pub: string; priv: string } | null = null;

export async function vapidFor(env: Env): Promise<Vapid | null> {
  const fromEnv = vapidFromEnv(env);
  if (fromEnv) return fromEnv;
  if (!cached) {
    const db = env.DB;
    let pub = await getServerSecret(db, "vapid_public"), priv = await getServerSecret(db, "vapid_private");
    if (!pub || !priv) {
      const k = await generateVapidKeys();
      /* la paire est écrite en une fois : si deux requêtes se croisent, la première gagne pour les deux clés */
      await db.batch([
        db.prepare("INSERT OR IGNORE INTO server_secrets (name, value) SELECT 'vapid_public', ? WHERE NOT EXISTS (SELECT 1 FROM server_secrets WHERE name IN ('vapid_public','vapid_private'))").bind(k.pub),
        db.prepare("INSERT OR IGNORE INTO server_secrets (name, value) SELECT 'vapid_private', ? WHERE NOT EXISTS (SELECT 1 FROM server_secrets WHERE name = 'vapid_private')").bind(k.priv),
      ]);
      pub = await getServerSecret(db, "vapid_public"); priv = await getServerSecret(db, "vapid_private");
    }
    if (!pub || !priv) return null;
    cached = { pub, priv };
  }
  return vapidFromEnv(env, cached);
}

/** Tests seulement. */
export function resetVapidCache() { cached = null; }
