/*
 * Lot F : robot de migration hébergé (connexion assistée sans installation).
 * Même contrat HTTP que migration/robot/serveur-local.mjs, sous /api/v1/migration/robot :
 *   POST   /api/v1/migration/robot              {adresse, logiciel?, acces?: {identifiant, mot_de_passe}, consentement?}
 *                                                → 201 {id, largeur, hauteur, auto}
 *          avec « acces » (option « Donnez-nous vos codes ») le robot se connecte seul : les identifiants sont scellés
 *          ici même (coffre.ts, AES-GCM, clé du Worker), jamais écrits en base ni journalisés, effacés après la connexion.
 *   POST   /api/v1/migration/robot/:id/code     {code} : code de vérification demandé par l'ancien logiciel
 *   GET    /api/v1/migration/robot/:id/flux     SSE : événements « image » (JPEG base64) et « etat »
 *   POST   /api/v1/migration/robot/:id/entree   {type: clic|texte|touche|defiler, …} (phase connexion seulement)
 *   POST   /api/v1/migration/robot/:id/demarrer lance la copie sans attendre la détection
 *   GET    /api/v1/migration/robot/:id/capture  capture piaffe-capture (puis la session est fermée)
 *   DELETE /api/v1/migration/robot/:id          abandon
 * Réservé au gérant (owner ou manager) connecté par session ; une session n'est visible que de son créateur.
 */
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { getCookie } from "hono/cookie";
import type { AppEnv, Env } from "../env";
import { requireRole, SESSION_COOKIE } from "../lib/auth";
import { csrf } from "../auth/csrf";
import { audit, rateLimit } from "../lib/db";
import { ApiError, bad, body, forbidden } from "../lib/http";
import { adresseAutorisee } from "./migration";
import { accesValide, sceller, type EnvRobot } from "./coffre";
import { SESSIONS_PAR_HEURE } from "./reglages";
import { creerColonnesIA } from "./ia";
// @ts-ignore : module JavaScript sans déclaration de types
import { CONSIGNE_COLONNES, schemaReponse } from "../../../../migration/core/champs-ia.mjs";
// @ts-ignore : module JavaScript sans déclaration de types
import { depuisRecords, retour, zip } from "../../../../migration/core/retour.mjs";
import { all as tout } from "../lib/db";

export { setBrowserFactory } from "./navigateur";
export { setRobotTiming } from "./reglages";

const app = new Hono<AppEnv>();
const BASE = "/api/v1/migration/robot";

const gerantParSession: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (c.get("apiKey")) throw forbidden("La connexion assistée se pilote depuis la session du gérant, pas avec une clé d'API.");
  return requireRole("owner", "manager")(c, next);
};
app.use(BASE, csrf, gerantParSession);
app.use(BASE + "/*", csrf, gerantParSession);

function espace(env: Env) {
  if (!env.ROBOT || !env.BROWSER) throw new ApiError(503, "robot_indisponible", "La connexion assistée n'est pas encore activée. Déposez un export de votre logiciel en attendant.");
  return env.ROBOT;
}
function idValide(id: string | undefined) {
  id = id ?? "";
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(id)) throw new ApiError(404, "session", "Cette session de connexion assistée est terminée. Relancez-la depuis la page de migration.");
  return id;
}
function relayer(c: Context<AppEnv>, action: string, method: string, id: string | undefined, corps?: string) {
  const ns = espace(c.env);
  const stub = ns.get(ns.idFromName(idValide(id)));
  return stub.fetch("https://robot/" + action, {
    method, body: corps,
    headers: { "x-robot-club": c.get("club")!.id, "x-robot-user": c.get("user")!.id, "content-type": "application/json" },
  }).then((r) => new Response(r.body, r)); // en-têtes modifiables pour les middlewares (secureHeaders)
}
function jetonDeSession(c: Context<AppEnv>) {
  const a = c.req.header("authorization") || "";
  return a.startsWith("Bearer ") ? a.slice(7).trim() : getCookie(c, SESSION_COOKIE) || "";
}
function identifiant() {
  const b = crypto.getRandomValues(new Uint8Array(18));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

app.post(BASE, async (c) => {
  const ns = espace(c.env);
  const b = await body<{ adresse?: unknown; logiciel?: unknown; acces?: unknown; consentement?: unknown }>(c);
  if (!adresseAutorisee(b.adresse)) throw bad("adresse", "Adresse refusée : indiquez l'adresse https de votre logiciel (par exemple https://app.monlogiciel.fr).", { field: "adresse" });
  const acces = b.acces === undefined || b.acces === null ? null : accesValide(b.acces);
  if (b.acces != null && !acces) throw bad("acces", "Indiquez l'identifiant et le mot de passe de votre ancien logiciel.", { field: "acces" });
  if (acces && b.consentement !== true) throw bad("consentement", "Cochez la case qui autorise Stabl à se connecter à votre logiciel.", { field: "consentement" });
  const logiciel = typeof b.logiciel === "string" && /^[a-z0-9][a-z0-9_.-]{0,39}$/.test(b.logiciel) ? b.logiciel : null;
  const club = c.get("club")!.id, user = c.get("user")!.id;
  if (!(await rateLimit(c.env.DB, "robot:" + club, SESSIONS_PAR_HEURE, 3600)))
    throw new ApiError(429, "rate_limited", `Vous avez ouvert ${SESSIONS_PAR_HEURE} sessions de connexion assistée cette heure-ci. Réessayez un peu plus tard.`);
  const id = identifiant();
  let scelle: string | null = null;
  if (acces) {
    try { scelle = await sceller(c.env as EnvRobot, acces, id); }
    catch { throw new ApiError(503, "robot_indisponible", "La connexion automatique n'est pas encore activée. Connectez-vous vous-même dans l'écran du robot."); }
    finally { acces.identifiant = ""; acces.mot_de_passe = ""; }
  }
  const r = await ns.get(ns.idFromName(id)).fetch("https://robot/creer", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ id, adresse: b.adresse, club_id: club, user_id: user, jeton: jetonDeSession(c), logiciel, scelle }),
  });
  // L'audit garde l'origine visitée, jamais le chemin complet (il peut contenir un jeton) ni ce qui est tapé.
  // Avec des identifiants confiés : le consentement du gérant est noté (date, utilisateur), jamais les identifiants.
  if (r.ok) await audit(c.env.DB, { club_id: club, user_id: user, action: acces ? "migration.robot.acces" : "migration.robot.open", target: id, data: { origine: new URL(String(b.adresse)).origin, logiciel, ...(acces ? { consentement: true } : {}) } });
  return new Response(r.body, r);
});
app.get(BASE + "/:id/flux", (c) => relayer(c, "flux", "GET", c.req.param("id")));
app.post(BASE + "/:id/entree", async (c) => {
  const t = await c.req.text();
  if (t.length > 4096) throw bad("entree", "Saisie trop longue.");
  return relayer(c, "entree", "POST", c.req.param("id"), t);
});
app.post(BASE + "/:id/demarrer", (c) => relayer(c, "demarrer", "POST", c.req.param("id")));
app.post(BASE + "/:id/code", async (c) => {
  const t = await c.req.text();
  if (t.length > 512) throw bad("code", "Code trop long.");
  return relayer(c, "code", "POST", c.req.param("id"), t);
});
app.get(BASE + "/:id/capture", (c) => relayer(c, "capture", "GET", c.req.param("id")));
app.delete(BASE + "/:id", (c) => relayer(c, "fermer", "DELETE", c.req.param("id")));

/* Colonnes inconnues d'un fichier ou d'une liste : question préparée par la passerelle (champs-ia.mjs, intitulés et
   au plus 5 exemples par colonne), réponse revérifiée par la passerelle avant d'être appliquée. Sans clé : 503. */
const COLONNES_IA = "/api/v1/migration/colonnes-ia";
app.use(COLONNES_IA, csrf, requireRole("owner", "manager"));
/* La passerelle demande d'abord si l'IA est là : sans clé, elle ne l'appelle pas (aucune erreur à l'écran ni en console). */
app.get(COLONNES_IA, (c) => c.json({ disponible: !!creerColonnesIA(c.env as unknown as EnvRobot) }));
app.post(COLONNES_IA, async (c) => {
  const b = await body<{ question?: unknown }>(c);
  if (typeof b.question !== "string" || !b.question || b.question.length > 40000) throw bad("question", "Question absente ou trop longue.", { field: "question" });
  const demander = creerColonnesIA(c.env as unknown as EnvRobot);
  if (!demander) throw new ApiError(503, "ia_indisponible", "Le rangement par l'IA n'est pas activé : rangez les colonnes à la main.");
  if (!(await rateLimit(c.env.DB, "colonnes-ia:" + c.get("club")!.id, 120, 3600))) throw new ApiError(429, "trop_de_demandes", "Trop de demandes, réessayez dans une heure.");
  try { return c.json({ reponse: await demander(b.question, schemaReponse(), CONSIGNE_COLONNES) }); }
  catch { throw new ApiError(502, "ia_injoignable", "L'IA ne répond pas pour l'instant : rangez les colonnes à la main."); }
});

/* Fin d'essai : les données actuelles du club, au format des exports Kavalog (CSV Windows-1252 dans un zip),
   pour les rendre à l'ancien logiciel. En-têtes à confirmer avec un vrai export (migration/core/retour.mjs). */
const RETOUR = "/api/v1/migration/retour-kavalog";
app.use(RETOUR, requireRole("owner", "manager"));
app.get(RETOUR, async (c) => {
  const club = c.get("club")!.id;
  const rows = await tout<{ coll: string; id: string; data: string }>(c.env.DB,
    "SELECT coll, id, data FROM records WHERE club_id = ? AND coll IN ('members','horses','invoices','forfaits') AND deleted = 0", club);
  const par: Record<string, { id: string; data: any }[]> = { members: [], horses: [], invoices: [], forfaits: [] };
  for (const r of rows) { let d: any = {}; try { d = JSON.parse(r.data); } catch { /* fiche illisible */ } par[r.coll]?.push({ id: r.id, data: d }); }
  // Les règlements sont rangés dans la facture qu'ils soldent, ou sur la fiche de l'adhérent.
  const payments: { id: string; data: any }[] = [];
  // Factures faites dans Stabl pendant l'essai (moteur de facturation) : elles repartent aussi.
  const natives = await tout<any>(c.env.DB,
    "SELECT id, number, status, kind, customer_ref, customer_name, label, issue_date, due_date, total_ttc, paid_amount, prepaid_amount, credited_amount, payment_method FROM invoices WHERE club_id = ? AND issuer = 'club' AND number IS NOT NULL AND status <> 'draft'", club);
  if (natives.length) {
    // Sous-requête plutôt qu'une liste d'identifiants : D1 limite le nombre de paramètres d'une requête.
    const emises = "SELECT id FROM invoices WHERE club_id = ? AND issuer = 'club' AND number IS NOT NULL AND status <> 'draft'";
    const lignes = await tout<any>(c.env.DB, `SELECT invoice_id, label, quantity, vat_rate_bp, line_ttc, position FROM invoice_lines WHERE club_id = ? AND invoice_id IN (${emises}) ORDER BY position`, club, club);
    const regs = await tout<any>(c.env.DB, `SELECT id, invoice_id, amount, method, paid_at, reference FROM invoice_payments WHERE club_id = ? AND invoice_id IN (${emises})`, club, club);
    const MOYEN: Record<string, string> = { card: "Carte bancaire", sepa: "Prélèvement SEPA", transfer: "Virement", check: "Chèque", cash: "Espèces", ancv: "Chèques-vacances ANCV", pass_sport: "Pass'Sport", other: "Autre" };
    const eur = (cts: number) => Math.round(Number(cts || 0)) / 100;
    for (const f of natives) {
      const total = eur(f.total_ttc) * (f.kind === "credit_note" ? -1 : 1), regle = eur(f.paid_amount) + eur(f.prepaid_amount) + eur(f.credited_amount);
      const reste = f.status === "cancelled" || f.kind === "credit_note" ? 0 : Math.max(0, Math.round((total - regle) * 100) / 100);
      par.invoices.push({ id: f.id, data: {
        number: f.number, member: f.customer_ref || null, label: f.label || f.customer_name || "Facture", amount: total, date: f.issue_date, due: f.due_date,
        paid: Math.round((total - reste) * 100) / 100, rest: reste, method: MOYEN[f.payment_method] || null,
        status: f.status === "paid" ? "payée" : f.status === "cancelled" ? "annulée" : f.kind === "credit_note" ? "avoir" : "envoyée",
        lines: lignes.filter((l) => l.invoice_id === f.id).map((l) => ({ libelle: l.label, quantite: l.quantity, prix_unitaire_ttc: l.quantity ? Math.round(eur(l.line_ttc) / l.quantity * 100) / 100 : eur(l.line_ttc), tva: l.vat_rate_bp / 100, total_ttc: eur(l.line_ttc) })),
        payments: regs.filter((r) => r.invoice_id === f.id).map((r) => ({ id: r.id, date: r.paid_at, amount: eur(r.amount), method: MOYEN[r.method] || "Autre", ref: r.reference || null })),
      } });
    }
  }
  // Le règlement renvoie au numéro de la facture (« FA2026-00121 »), pas à l'identifiant interne de Stabl.
  for (const f of par.invoices) for (const p of f.data.payments || []) payments.push({ id: p.id, data: { ...p, member: p.member || f.data.member, invoice: f.data.number || f.data.id || f.id } });
  for (const m of par.members) for (const p of m.data.payments || []) payments.push({ id: p.id, data: { ...p, member: p.member || m.id } });
  const fichiers = retour(depuisRecords({ ...par, payments }));
  await audit(c.env.DB, { club_id: club, user_id: c.get("user")?.id ?? null, action: "migration.retour_kavalog", target: club, data: { fichiers: fichiers.map((f: any) => [f.nom, f.lignes]) } });
  return new Response(zip(fichiers), { headers: { "content-type": "application/zip", "content-disposition": 'attachment; filename="stabl-vers-kavalog.zip"', "cache-control": "no-store" } });
});

export default app;

/** Rien à planifier : chaque session se ferme elle-même par l'alarme de son Durable Object. */
export async function cron(_env: Env, _expr: string): Promise<void> {}
