import { describe, it, expect } from "vitest";
import { call, env, seed } from "./helpers";
import { contactLinks, extractEmails, ffeGrid, normalizeSite, osmTiles, robotsAllows, robotsRules, scoreEmail, nameSimilarity } from "../src/admin/annuaire-extract";

describe("Base France · lecture des pages", () => {
  it("trouve les adresses en clair, cachées et Cloudflare, sans les fausses", () => {
    const cf = (e: string, k = 0x42) => k.toString(16).padStart(2, "0") + [...e].map((c) => (c.charCodeAt(0) ^ k).toString(16).padStart(2, "0")).join("");
    const html = `<a href="mailto:Contact@Ecurie-Bleue.fr">écrire</a> secretariat [at] ecurie-bleue [dot] fr
      <img src="logo@2x.png"> noreply@ecurie-bleue.fr support@ovh.com jean@example.com contact@local.fr utilisateur@domaine.com service@linkeo.com
      <span data-cfemail="${cf("club.poney@gmail.com")}">[email protected]</span> x&#64;wixpress.com`;
    const e = extractEmails(html);
    expect(e).toContain("contact@ecurie-bleue.fr");
    expect(e).toContain("secretariat@ecurie-bleue.fr");
    expect(e).toContain("club.poney@gmail.com");
    expect(e.some((x) => /2x\.png|noreply|ovh|example|wixpress|local\.fr|domaine\.com|linkeo/.test(x))).toBe(false);
  });
  it("préfère l'adresse du domaine du club", () => {
    expect(scoreEmail("contact@ecurie-bleue.fr", "ecurie-bleue.fr", false)).toBeGreaterThan(scoreEmail("agence@webdesign.fr", "ecurie-bleue.fr", true));
    expect(scoreEmail("ecurie.bleue@gmail.com", "ecurie-bleue.fr", false)).toBeGreaterThan(scoreEmail("agence@webdesign.fr", "ecurie-bleue.fr", false));
  });
  it("trouve contact et mentions légales du même site seulement", () => {
    const l = contactLinks(`<a href="/mentions-legales">Mentions</a><a href="https://autre.fr/contact">x</a><a href="contact.html">Nous contacter</a><a href="/tarifs">Tarifs</a>`, "https://www.club.fr/");
    expect(l).toEqual(["https://www.club.fr/contact.html", "https://www.club.fr/mentions-legales"]);
  });
  it("respecte robots.txt", () => {
    const r = robotsRules("User-agent: Googlebot\nDisallow:\n\nUser-agent: *\nDisallow: /contact\nAllow: /contact/public\n");
    expect(robotsAllows(r, "/")).toBe(true);
    expect(robotsAllows(r, "/contact")).toBe(false);
    expect(robotsAllows(r, "/contact/public")).toBe(true);
    expect(robotsAllows(robotsRules("User-agent: *\nDisallow: /\n"), "/")).toBe(false);
    expect(robotsAllows(robotsRules("User-agent: StablBot\nDisallow: /\nUser-agent: *\nDisallow:\n"), "/")).toBe(false);
  });
  it("sites, réseaux sociaux, noms, grille", () => {
    expect(normalizeSite("www.club.fr").url).toBe("https://www.club.fr");
    expect(normalizeSite("facebook.com/club").social).toBe(true);
    expect(normalizeSite("néant").url).toBe(null);
    expect(nameSimilarity("Centre équestre des Grillons", "LES GRILLONS")).toBe(1);
    expect(ffeGrid().length).toBeGreaterThan(500);
    expect(ffeGrid().length).toBeLessThan(1200);
    expect(osmTiles().length).toBeGreaterThan(100);
  });
});

describe("Base France · API admin", () => {
  it("404 hors admin, lancer prépare la grille une seule fois, lignes vides au départ", async () => {
    const owner = await seed("owner");
    expect((await call("/admin/api/annuaire", { token: owner.token })).status).toBe(404);
    const admin = await seed("owner", { email: "admin.stabl@exemple.fr" });
    const r = await call("/admin/api/annuaire/lancer", { method: "POST", token: admin.token, json: { confirm: true } });
    expect(r.status).toBe(200);
    const j = (await r.json()) as any;
    expect(j.points).toBeGreaterThan(600);
    const again = (await (await call("/admin/api/annuaire/lancer", { method: "POST", token: admin.token, json: { confirm: true } })).json()) as any;
    expect(again.deja).toBe(true);
    await env.DB.prepare("INSERT INTO annuaire (id, origin, name, email, email_source, email_origin, crawl_status) VALUES ('ffe1','ffe','Club A','a@club-a.fr','https://club-a.fr/contact','site','ok'),('ffe2','ffe','Club B',NULL,NULL,NULL,'aucun')").run();
    await call("/admin/api/annuaire/optout", { method: "POST", token: admin.token, json: { email: "A@club-a.fr" } });
    const l = (await (await call("/admin/api/annuaire/lignes?tout=1", { token: admin.token })).json()) as any;
    expect(l.rows.map((x: any) => x.id)).toEqual(["ffe2"]);
    const s = (await (await call("/admin/api/annuaire", { token: admin.token })).json()) as any;
    expect(s.totals.total).toBe(2);
    expect(s.optout).toBe(1);
  });
});
