import { describe, it, expect, beforeAll } from "vitest";
import { call, env, seed } from "./helpers";
import { logSent } from "../src/mail/providers";
import { cron, dailyCap, inWindow } from "../src/admin/envois";

let admin: Awaited<ReturnType<typeof seed>>;
const post = (p: string, json: unknown = {}) => call(p, { method: "POST", token: admin.token, json });
const j = async (r: Response) => (await r.json()) as any;
// mardi 15/12/2026, 9 h 30 à Paris (8 h 30 UTC)
const TUESDAY = new Date("2026-12-15T08:30:00Z");

beforeAll(async () => {
  admin = await seed("owner", { email: "admin.stabl@exemple.fr" });
  const ins = env.DB.prepare("INSERT INTO annuaire (id, origin, name, city, region, email, email_source, email_origin, site_host, crawl_status) VALUES (?,?,?,?,?,?,?,?,?,'ok')");
  await env.DB.batch([
    ins.bind("ffe1", "ffe", "Écurie du Lac", "Annecy", "Auvergne-Rhone-Alpes", "contact@ecuriedulac.fr", "https://ecuriedulac.fr/contact", "site", "ecuriedulac.fr"),
    ins.bind("ffe2", "ffe", "Poney Club Ouest", "Nantes", "Pays de la Loire", "pcouest@gmail.com", "https://pcouest.fr/", "site", "pcouest.fr"),
    ins.bind("ffe3", "ffe", "Club A", "X", "Bretagne", "agence@web.fr", "https://a.fr", "site", "a.fr"),
    ins.bind("ffe4", "ffe", "Club B", "X", "Bretagne", "agence@web.fr", "https://b.fr", "site", "b.fr"),
    ins.bind("ffe5", "ffe", "Club C", "X", "Bretagne", "agence@web.fr", "https://c.fr", "site", "c.fr"),
    ins.bind("ffe6", "ffe", "Désinscrit", "X", "Bretagne", "non@merci.fr", "https://d.fr", "site", "d.fr"),
  ]);
  await env.DB.prepare("INSERT INTO annuaire_optout (email) VALUES ('non@merci.fr')").run();
});

describe("prospection par e-mail", () => {
  it("chauffe et fenêtre d'envoi", () => {
    expect(dailyCap(null)).toBe(15);
    expect(dailyCap("2026-12-01T00:00:00Z", new Date("2026-12-10T00:00:00Z"))).toBe(30);
    expect(dailyCap("2026-11-01T00:00:00Z", new Date("2026-12-10T00:00:00Z"))).toBe(80);
    expect(inWindow(TUESDAY)).toBe(true);
    expect(inWindow(new Date("2026-12-14T08:30:00Z"))).toBe(false); // lundi
    expect(inWindow(new Date("2026-12-15T11:30:00Z"))).toBe(false); // 12 h 30
  });
  it("rien ne part avant le lancement ; la file écarte adresses partagées et désinscrits", async () => {
    await cron(env as any, TUESDAY);
    expect(logSent.filter((m) => m.tags.some((t) => t.value === "prospection")).length).toBe(0);
    const p = await j(await post("/admin/api/envois/preparer", { confirm: true }));
    expect(p.ajoutes).toBe(2);
    const s = await j(await call("/admin/api/envois", { token: admin.token }));
    expect(s.campagne.etat).toBe("brouillon");
    expect(s.prochains.map((x: any) => x.email)).toEqual(["contact@ecuriedulac.fr", "pcouest@gmail.com"]);
    expect(s.apercu.text).toContain("publiée sur le site ecuriedulac.fr");
    expect(s.apercu.text).toContain("/api/prospection/stop?e=");
    expect(s.apercu.subject).toBe("Un logiciel pour Écurie du Lac ?");
  });
  it("essai à l'admin, puis lancement : 2 mails par minute, sans pixel, avec désinscription en un clic", async () => {
    const e = await j(await post("/admin/api/envois/essai"));
    expect(e.to).toBe("admin.stabl@exemple.fr");
    expect((await post("/admin/api/envois/lancer", {})).status).toBe(409);
    expect((await post("/admin/api/envois/lancer", { confirm: true })).status).toBe(200);
    await cron(env as any, TUESDAY);
    const sent = logSent.filter((m) => m.tags.some((t) => t.value === "prospection"));
    expect(sent.map((m) => m.to)).toEqual(["contact@ecuriedulac.fr", "pcouest@gmail.com"]);
    expect(sent[0].headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
    expect(sent[0].html).not.toMatch(/<img/i);
    expect(sent[0].fromAddress).toBe("marceau@go.stablapp.fr");
  });
  it("le lien de désinscription retire l'adresse ; un lien falsifié est refusé", async () => {
    const m = logSent.find((x) => x.to === "pcouest@gmail.com")!;
    const url = new URL(/https?:\/\/\S+\/api\/prospection\/stop\?\S+/.exec(m.text)![0]);
    expect((await call(url.pathname + url.search)).status).toBe(200);
    expect((await call(url.pathname + url.search.replace(/t=./, "t=x"))).status).toBe(400);
    expect((await call(url.pathname + url.search, { method: "POST" })).status).toBe(200);
    expect(await env.DB.prepare("SELECT 1 FROM annuaire_optout WHERE email = 'pcouest@gmail.com'").first()).toBeTruthy();
  });
  it("relance 7 jours après, sauf si la structure a répondu ou s'est désinscrite", async () => {
    await post("/admin/api/envois/repondu", { email: "contact@ecuriedulac.fr" });
    const later = new Date("2026-12-22T08:05:00Z"); // mardi suivant 9 h 05
    await cron(env as any, later);
    const rows = await env.DB.prepare("SELECT email, statut FROM prospection_envois WHERE etape = 2 ORDER BY email").all();
    expect(rows.results.every((r: any) => r.statut === "ecarte")).toBe(true);
  });
});
