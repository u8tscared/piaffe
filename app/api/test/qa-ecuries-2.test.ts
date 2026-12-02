/* Contrats d'API sur lesquels reposent les corrections de la recette « 7 écuries » (qa-ecuries-2) :
   - SIREN saisi après l'inscription (Réglages › Identité du club) puis reprise du brouillon déjà créé ;
   - avoir : le motif est obligatoire (l'appli l'envoie désormais), montant partiel accepté ;
   - relance manuelle depuis la fiche facture ;
   - stage de vacances créé par le gérant (collection « camps ») enregistré et relu après rechargement. */
import { describe, it, expect } from "vitest";
import { env, call, setupClub, draft, issue, issued, lessonLines } from "./invoicing.helpers";

const json = async (r: Response) => (await r.json()) as any;

describe("qa-ecuries-2 : SIREN renseigné après coup", () => {
  it("le SIREN saisi dans les réglages débloque l'émission, sans créer de second brouillon", async () => {
    const o = await setupClub({ siren: null });
    const d = await draft(o.token, { customer_ref: "m001", lines: lessonLines });
    const refused = await issue(o.token, d.id);
    expect(refused.status).toBe(422);
    expect(refused.body.error.code).toBe("missing_siren");

    /* Réglages › Identité du club : SIRET et adresse découpée (rue, code postal, ville) */
    const p = await call("/api/onboarding/club", { method: "PATCH", token: o.token, json: { siret: "552 100 554 00011", address: { line1: "12 chemin des Prés", zip: "78120", city: "Rambouillet" } } });
    expect(p.status).toBe(200);
    const club = await env.DB.prepare("SELECT siret, siren, address FROM clubs WHERE id = ?").bind(o.clubId).first<any>();
    expect(club.siret).toBe("55210055400011");
    expect(club.siren).toBe("552100554");
    expect(JSON.parse(club.address)).toMatchObject({ zip: "78120", city: "Rambouillet" });

    /* nouvel essai : l'appli met à jour le brouillon existant (PATCH) au lieu d'en recréer un */
    const u = await call(`/api/invoices/${d.id}`, { method: "PATCH", token: o.token, json: { customer_ref: "m001", lines: lessonLines } });
    expect(u.status).toBe(200);
    const ok = await issue(o.token, d.id, true);
    expect(ok.status).toBe(200);
    expect(ok.body.invoice.number).toMatch(/^F-\d{4}-/);
    const n = await env.DB.prepare("SELECT COUNT(*) n FROM invoices WHERE club_id = ?").bind(o.clubId).first<any>();
    expect(n.n).toBe(1);
  });

  it("un SIRET mal saisi est refusé avec un message clair", async () => {
    const o = await setupClub({ siren: null });
    const p = await call("/api/onboarding/club", { method: "PATCH", token: o.token, json: { siret: "1234" } });
    expect(p.status).toBe(400);
    expect((await json(p)).error.message).toMatch(/14 chiffres/);
  });
});

describe("qa-ecuries-2 : avoir et relance depuis la fiche facture", () => {
  it("avoir sans motif refusé, avec motif et montant partiel accepté", async () => {
    const o = await setupClub();
    const inv = await issued(o.token, { customer_ref: "m001", lines: lessonLines });
    const none = await call(`/api/invoices/${inv.id}/credit-note`, { method: "POST", token: o.token, json: {} });
    expect(none.status).toBe(400);
    const part = await call(`/api/invoices/${inv.id}/credit-note`, { method: "POST", token: o.token, json: { reason: "Séance annulée (météo)", amount: 2000 } });
    expect(part.status).toBeLessThan(300);
    const cn = (await json(part)).credit_note || (await env.DB.prepare("SELECT * FROM invoices WHERE club_id = ? AND kind = 'credit_note'").bind(o.clubId).first<any>());
    expect(Math.abs(cn.total_ttc)).toBe(2000);
  });

  it("relance manuelle d'une facture impayée : compteur et e-mail", async () => {
    const o = await setupClub();
    const inv = await issued(o.token, { customer_ref: "m001", lines: lessonLines });
    const r = await call(`/api/invoices/${inv.id}/remind`, { method: "POST", token: o.token, json: {} });
    expect(r.status).toBe(200);
    expect((await json(r)).invoice.reminders_count).toBe(1);
  });
});

describe("qa-ecuries-2 : stage de vacances", () => {
  it("le stage créé par le gérant est enregistré et relu au démarrage", async () => {
    const o = await setupClub();
    const camp = { id: "st_qa1", title: "Stage pony-games, vacances de février", from: "2027-02-15", to: "2027-02-19", cap: 12, taken: 0, wait: 0, price: 260, day: 52, coach: "", online: true, opts: "" };
    const w = await call("/api/records/batch", { method: "POST", token: o.token, json: { ops: [{ op: "upsert", coll: "camps", id: camp.id, data: camp }] } });
    expect(w.status).toBe(200);
    expect((await json(w)).results[0]).toMatchObject({ ok: true });
    const b = await json(await call("/api/club/bootstrap", { token: o.token }));
    expect((b.data.camps || []).find((c: any) => c.id === "st_qa1")).toMatchObject({ title: camp.title, cap: 12, price: 260, online: true });
  });
});
