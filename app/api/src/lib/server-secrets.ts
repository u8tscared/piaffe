/* Secrets fabriqués par le serveur lui-même (table server_secrets, migration 0031). Jamais renvoyés au client. */

export async function getServerSecret(db: D1Database, name: string): Promise<string | null> {
  try {
    const r = await db.prepare("SELECT value FROM server_secrets WHERE name = ?").bind(name).first<{ value: string }>();
    return r?.value ?? null;
  } catch (e) { console.error("server_secrets", (e as Error)?.message); return null; } // table absente : comme avant

}

/** Enregistre un secret s'il n'existe pas encore et renvoie la valeur gardée (la première écrite gagne). */
export async function putServerSecretOnce(db: D1Database, name: string, value: string): Promise<string> {
  await db.prepare("INSERT OR IGNORE INTO server_secrets (name, value) VALUES (?, ?)").bind(name, value).run();
  return (await getServerSecret(db, name)) ?? value;
}

export async function setServerSecret(db: D1Database, name: string, value: string): Promise<void> {
  await db.prepare("INSERT INTO server_secrets (name, value) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value").bind(name, value).run();
}
