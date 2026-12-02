/* QA écuries 3 : comptes autres que le gérant (parent de plusieurs enfants, employé, praticien) et cas limites. */
import { describe, it, expect } from "vitest";
import { env, call, seed } from "./helpers";
import { setupClub, lessonLines } from "./invoicing.helpers";

const j = async (r: Response) => (await r.json()) as any;
const put = (clubId: string, coll: string, id: string, data: Record<string, unknown>) =>
  env.DB.prepare("INSERT OR REPLACE INTO records (club_id, coll, id, data) VALUES (?,?,?,?)").bind(clubId, coll, id, JSON.stringify({ id, ...data })).run();
const rec = async (clubId: string, coll: string, id: string) => {
  const r = await env.DB.prepare("SELECT data FROM records WHERE club_id = ? AND coll = ? AND id = ?").bind(clubId, coll, id).first<{ data: string }>();
  return r ? JSON.parse(r.data) : null;
};
const batch = (token: string, ops: unknown[]) => call("/api/records/batch", { method: "POST", token, json: { ops } }).then(j);
const today = () => new Date().toISOString().slice(0, 10);

/** Famille Bernard : la mère (adulte, e-mail) et trois enfants sans e-mail ; le compte du parent est relié aux trois enfants. */
async function family(clubId: string) {
  await put(clubId, "members", "mp", { first: "Sophie", last: "Bernard", fam: "FB", minor: false, email: "sophie.bernard@exemple.fr", address: "5 rue des Saules, 69000 Lyon" });
  await put(clubId, "members", "e1", { first: "Jules", last: "Bernard", fam: "FB", minor: true });
  await put(clubId, "members", "e2", { first: "Zoé", last: "Bernard", fam: "FB", minor: true });
  await put(clubId, "members", "e3", { first: "Noël", last: "Bernard", fam: "FB", minor: true });
}

describe("parent de plusieurs enfants (person_ref « e1,e2,e3 »)", () => {
  it("voit et télécharge les factures de chacun de ses enfants, pas celles des autres", async () => {
    const g = await setupClub();
    await family(g.clubId);
    // fiches des enfants sans foyer commun : seul person_ref les relie au compte
    await put(g.clubId, "members", "e3", { first: "Noël", last: "Recomposé", minor: true });
    const parent = await seed("member", { clubId: g.clubId, personRef: "e1,e2,e3" });
    const ids: string[] = [];
    for (const m of ["e1", "e2", "e3", "m003"]) {
      const r = await j(await call("/api/invoices", { method: "POST", token: g.token, json: { customer_ref: m, issue: true, lines: lessonLines.slice(0, 1) } }));
      ids.push(r.invoice.id);
    }
    const list = await j(await call("/api/invoices", { token: parent.token }));
    expect(list.invoices.map((i: any) => i.customer.ref).sort()).toEqual(["e1", "e2", "e3"]);
    expect((await call(`/api/invoices/${ids[2]}/pdf`, { token: parent.token })).status).toBe(200);
    expect((await call(`/api/invoices/${ids[3]}/pdf`, { token: parent.token })).status).toBe(404);
  });

  it("la facture d'un enfant sans e-mail part au parent, avec l'adresse du foyer", async () => {
    const g = await setupClub();
    await family(g.clubId);
    const r = await j(await call("/api/invoices", { method: "POST", token: g.token, json: { customer_ref: "e2", lines: lessonLines.slice(0, 1) } }));
    expect(r.invoice.customer.email).toBe("sophie.bernard@exemple.fr");
    expect(r.invoice.customer.address).toMatchObject({ zip: "69000", city: "Lyon" });
    expect(r.invoice.customer.name).toBe("Zoé Bernard");
  });

  it("la confirmation de réservation d'un enfant sans e-mail part au parent", async () => {
    const g = await setupClub();
    await family(g.clubId);
    const parent = await seed("member", { clubId: g.clubId, personRef: "e1,e2,e3", email: "compte.parent@exemple.fr" });
    await put(g.clubId, "lessons", "l1", { dow: 3, day: "Mer", start: "14:00", dur: 60, title: "Galop 2", coach: "s1", cap: 6, riders: [] });
    const b = await j(await call("/api/club/bootstrap", { token: parent.token }));
    const l = b.data.lessons.find((x: any) => x.id === "l1");
    const r = await batch(parent.token, [{ op: "upsert", coll: "lessons", id: "l1", data: { ...l, riders: ["e2"] }, version: b.versions["lessons/l1"] }]);
    expect(r.results[0].ok).toBe(true);
    await new Promise((res) => setTimeout(res, 50));
    const m = await env.DB.prepare("SELECT to_email, subject FROM email_outbox WHERE club_id = ? AND template = 'booking_confirmed'").bind(g.clubId).all<any>();
    expect(m.results.map((x) => x.to_email)).toEqual(["sophie.bernard@exemple.fr"]);
    expect(m.results[0].subject).toContain("Zoé");
  });

  it("le calendrier du parent contient les reprises de ses enfants", async () => {
    const g = await setupClub();
    await family(g.clubId);
    const parent = await seed("member", { clubId: g.clubId, personRef: "e1,e2,e3" });
    await put(g.clubId, "members", "e3", { first: "Noël", last: "Autre", minor: true });
    await put(g.clubId, "lessons", "l3", { dow: new Date().getDay(), day: "Lun", start: "10:00", dur: 60, title: "Reprise de Noël", cap: 6, riders: ["e3"] });
    await put(g.clubId, "lessons", "l4", { dow: new Date().getDay(), day: "Lun", start: "11:00", dur: 60, title: "Reprise d'un inconnu", cap: 6, riders: ["m003"] });
    const cal = await j(await call("/api/calendars", { method: "POST", token: parent.token, json: { scope: "member" } }));
    const path = new URL(cal.links.url).pathname;
    const ics = await (await call(path)).text();
    expect(ics).toContain("Reprise de No");
    expect(ics).not.toContain("inconnu");
  });
});

describe("employé : ses données à lui, pas celles des collègues", () => {
  it("pointe et demande un congé pour lui seul, ne valide pas son congé, ne lit pas les congés ni les messages des autres", async () => {
    const g = await seed("owner");
    const k = await seed("staff", { clubId: g.clubId, personRef: "s5" });
    await put(g.clubId, "empLeaves", "v1", { who: "s2", kind: "Congé payé", from: "2026-12-20", to: "2026-12-24", st: "en attente", note: "Opération" });
    await put(g.clubId, "empThreads", "t1", { title: "Gérance", from: "s2", grp: ["s2"], msgs: [{ w: "s2", x: "Je suis malade" }] });
    await put(g.clubId, "empDocs", "b10", { t: "Bulletin de paie d'octobre", pay: { net: "1 742,18 €" } });
    await put(g.clubId, "empDocs", "d3", { t: "Consignes de sécurité" });
    const b = await j(await call("/api/club/bootstrap", { token: k.token }));
    expect(b.data.empLeaves || []).toEqual([]);
    expect(b.data.empThreads || []).toEqual([]);
    expect((b.data.empDocs || []).map((d: any) => d.id)).toEqual(["d3"]);

    let r = await batch(k.token, [{ op: "upsert", coll: "empPresence", id: "pt1", data: { id: "pt1", who: "s2", date: today(), in: "07:00" } }]);
    expect(r.results[0].ok).toBe(false);
    r = await batch(k.token, [{ op: "upsert", coll: "empPresence", id: "pt2", data: { id: "pt2", who: "s5", date: today(), in: "07:00" } }]);
    expect(r.results[0].ok).toBe(true);

    r = await batch(k.token, [{ op: "upsert", coll: "empLeaves", id: "v2", data: { id: "v2", who: "s5", kind: "Congé payé", from: "2027-01-02", to: "2027-01-03", st: "validé" } }]);
    expect(r.results[0].ok).toBe(true);
    expect((await rec(g.clubId, "empLeaves", "v2")).st).toBe("en attente");
    r = await batch(k.token, [{ op: "upsert", coll: "empLeaves", id: "v2", data: { id: "v2", who: "s5", kind: "Congé payé", from: "2027-01-02", to: "2027-01-04", st: "validé" } }]);
    expect((await rec(g.clubId, "empLeaves", "v2"))).toMatchObject({ to: "2027-01-04", st: "en attente" });
    r = await batch(k.token, [{ op: "upsert", coll: "empLeaves", id: "v1", data: { id: "v1", who: "s2", st: "validé" } }]);
    expect(r.results[0].ok).toBe(false);
    // le gérant valide : la demande ne bouge plus
    await batch(g.token, [{ op: "upsert", coll: "empLeaves", id: "v2", data: { ...(await rec(g.clubId, "empLeaves", "v2")), st: "validé" } }]);
    r = await batch(k.token, [{ op: "delete", coll: "empLeaves", id: "v2" }]);
    expect(r.results[0].ok).toBe(false);
  });
});

describe("praticien : contact des propriétaires des seuls chevaux qu'il suit", () => {
  it("ne voit pas les coordonnées du propriétaire d'un cheval sans soin, acte ni demande à son nom", async () => {
    const g = await seed("owner");
    await put(g.clubId, "practitioners", "p2", { name: "Benoît Gautier", short: "B. Gautier", job: "Maréchal-ferrant" });
    await put(g.clubId, "members", "m1", { first: "Léa", last: "Martin", phone: "06 01", email: "lea@exemple.fr" });
    await put(g.clubId, "members", "m2", { first: "Étienne", last: "Œuvray", phone: "06 02", email: "etienne@exemple.fr" });
    await put(g.clubId, "members", "m3", { first: "Ana", last: "Silva", phone: "06 03" });
    await put(g.clubId, "horses", "h1", { name: "Ulysse", owner: "m1" });
    await put(g.clubId, "horses", "h2", { name: "Pépite", owner: "m2" });
    await put(g.clubId, "horses", "h3", { name: "Quartz", owner: "m3" });
    await put(g.clubId, "proRequests", "r1", { pro: "p2", horse: "h1", date: today() });
    await put(g.clubId, "care", "c3", { horse: "h3", kind: "Maréchal", who: "B. Gautier", date: today(), status: "planifié" });
    const v = await seed("provider", { clubId: g.clubId, personRef: "p2" });
    const b = await j(await call("/api/club/bootstrap", { token: v.token }));
    expect(b.data.horses.length).toBe(3);
    expect(b.data.members.map((m: any) => m.id).sort()).toEqual(["m1", "m3"]);
  });

  it("une adresse envoyée en objet dans le profil ne devient pas « [object Object] »", async () => {
    const g = await seed("owner");
    const v = await seed("provider", { clubId: g.clubId, personRef: "p1" });
    const r = await j(await call("/api/pro/profil", { method: "PUT", token: v.token, json: { name: "Dr Leclerc", address: { line1: "2 rue des Vétos", zip: "69001", city: "Lyon" } } }));
    expect(r.profile.address).toBe("2 rue des Vétos, 69001 Lyon");
  });
});

describe("moniteur salarié sans fiche coaches", () => {
  it("crée sa propre fiche (créneaux) liée à sa fiche staff, sans fixer son tarif ni sa note, et une seule", async () => {
    const g = await setupClub();
    await put(g.clubId, "staff", "s2", { first: "Hugo", last: "Moniteur", role: "Moniteur" });
    const h = await seed("coach", { clubId: g.clubId, personRef: "s2" });
    let r = await batch(h.token, [{ op: "upsert", coll: "coaches", id: "cx1", data: { id: "cx1", staff: "s2", first: "Hugo", slots: ["Mar 18:00"], rate: 90, rating: 5, reviews: 300, ext: true } }]);
    expect(r.results[0].ok).toBe(true);
    expect(await rec(g.clubId, "coaches", "cx1")).toMatchObject({ staff: "s2", slots: ["Mar 18:00"], rate: 0, rating: 0, reviews: 0, ext: false });
    // ensuite il modifie la sienne, mais n'en crée ni une deuxième ni une pour un collègue
    r = await batch(h.token, [{ op: "upsert", coll: "coaches", id: "cx1", data: { ...(await rec(g.clubId, "coaches", "cx1")), slots: ["Mar 18:00", "Jeu 17:00"] } }]);
    expect(r.results[0].ok).toBe(true);
    r = await batch(h.token, [{ op: "upsert", coll: "coaches", id: "cx2", data: { id: "cx2", staff: "s2" } }]);
    expect(r.results[0].ok).toBe(false);
    r = await batch(h.token, [{ op: "upsert", coll: "coaches", id: "cx3", data: { id: "cx3", staff: "s9" } }]);
    expect(r.results[0].ok).toBe(false);
  });
});
