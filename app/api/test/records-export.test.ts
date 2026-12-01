import { describe, it, expect } from "vitest";
import { call, env, setupClub, issued, lessonLines, addUser } from "./invoicing.helpers";
import { unzipStored } from "../src/invoicing/zip";
import { csv, dateFr, eur } from "../src/records/export";

async function put(clubId: string, coll: string, rows: Record<string, unknown>[]) {
  for (const r of rows) await env.DB.prepare("INSERT INTO records (club_id, coll, id, data) VALUES (?,?,?,?)").bind(clubId, coll, r.id as string, JSON.stringify(r)).run();
}

const td = new TextDecoder("utf-8", { ignoreBOM: true } as any);
function parseCsv(bytes: Uint8Array) {
  const t = td.decode(bytes);
  expect(t.charCodeAt(0)).toBe(0xfeff);
  const rows: string[][] = []; let row: string[] = [], f = "", q = false;
  const s = t.slice(1);
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"' && s[i + 1] === '"') { f += '"'; i++; } else if (ch === '"') q = false; else f += ch; continue; }
    if (ch === '"') q = true; else if (ch === ";") { row.push(f); f = ""; } else if (ch === "\r") { /* fin de ligne CRLF */ } else if (ch === "\n") { row.push(f); rows.push(row); row = []; f = ""; } else f += ch;
  }
  return { header: rows[0], rows: rows.slice(1), obj: rows.slice(1).map((r) => Object.fromEntries(rows[0].map((h, i) => [h, r[i]]))) };
}

async function fixture() {
  const o = await setupClub();
  const c = o.clubId;
  await env.DB.prepare("UPDATE records SET data = json_set(data, '$.birth', '2012-03-14', '$.lic', '0458127K', '$.galop', 4, '$.phone', '06 12 34 56 78', '$.forfait', 'f1', '$.balance', -45.5) WHERE club_id = ? AND id = 'm002'").bind(c).run();
  await put(c, "forfaits", [{ id: "f1", name: "Forfait annuel 1 h / semaine", price: 780, kind: "annuel" }]);
  await put(c, "horses", [
    { id: "h01", name: "Ulysse de la Roche", sire: "25025960012345A", chip: "250259812345678", breed: "Selle Français", owner: "m001", kind: "proprietaire", box: "B01", vacc: "2026-10-02", pension: 520 },
    { id: "h02", name: "Quiétude; la \"douce\"", sire: "25025960054321B", chip: "250259887654321", kind: "club" },
  ]);
  await put(c, "staff", [{ id: "s02", first: "Hugo", last: "Lefèvre", role: "Moniteur", contract: "CDI 35 h", hours: 35 }]);
  await put(c, "lessons", [{ id: "l01", title: "Galop 3-4", dow: 2, start: "17:00", dur: 60, coach: "s02", arena: "a1", cap: 8, riders: ["m002", "m003"], horses: { m002: "h02" } }]);
  await put(c, "cards", [{ id: "k1", member: "m003", label: "Carte 10 séances", total: 10, left: 7, until: "2027-06-30" }]);
  await put(c, "care", [{ id: "s1", horse: "h01", kind: "Vaccin", who: "Dr Leclerc", date: "2026-11-20", note: "Grippe" }]);
  await put(c, "halfboard", [{ id: "dp1", horse: "h01", rider: "m003", days: ["Mar", "Sam"], price: 180, status: "Actif", since: "2026-09-01" }]);
  await put(c, "invoices", [{ id: "F-OLD-1", member: "m001", amount: 120, vat: 20, status: "payée", date: "2026-05-01", label: "Ancienne facture" }]);
  await put(c, "club", [{ id: "_", name: "Écurie des Tilleuls", arenas: [{ id: "a1", name: "Grand manège" }] }]);
  const inv = await issued(o.token, { customer_ref: "m001", lines: lessonLines });
  await call(`/api/invoices/${inv.id}/payments`, { method: "POST", token: o.token, json: { amount: 5000, method: "check", reference: "CHQ 123" } });
  return { o, inv };
}

describe("récupération de toutes les données du club", () => {
  it("formats : dates JJ/MM/AAAA, montants à virgule, CSV point-virgule avec BOM et guillemets", () => {
    expect(dateFr("2026-03-04")).toBe("04/03/2026");
    expect(dateFr("2026-03-04T10:00:00.000Z")).toBe("04/03/2026");
    expect(dateFr("2019")).toBe("2019");
    expect(eur(520)).toBe("520,00");
    expect(eur(-45.5)).toBe("-45,50");
    const t = csv(["A", "B"], [["x;y", 'il a dit "oui"'], ["=1+1", null]]);
    expect(t).toBe('﻿A;B\r\n"x;y";"il a dit ""oui"""\r\n\'=1+1;\r\n');
  });

  it("ZIP complet : un CSV par sorte de fiche, donnees.json, LISEZMOI.txt, journal d'audit", async () => {
    const { o, inv } = await fixture();
    const r = await call("/api/club/export.zip", { token: o.token });
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("application/zip");
    expect(r.headers.get("content-disposition")).toMatch(/attachment; filename="stabl-.*-donnees-\d{4}-\d{2}-\d{2}\.zip"/);
    const files = new Map(unzipStored(new Uint8Array(await r.arrayBuffer())).map((f) => [f.name, f.data]));
    for (const n of ["LISEZMOI.txt", "donnees.json", "adherents.csv", "familles.csv", "chevaux.csv", "pensions.csv", "demi-pensions.csv", "forfaits.csv",
      "cartes.csv", "reprises.csv", "reservations.csv", "factures.csv", "paiements.csv", "employes.csv", "soins.csv"]) expect(files.has(n), n).toBe(true);

    const adh = parseCsv(files.get("adherents.csv")!);
    expect(adh.header.slice(0, 8)).toEqual(["Identifiant", "Nom", "Prénom", "Date de naissance", "Âge", "Sexe", "E-mail", "Téléphone"]);
    expect(adh.header).toContain("N° licence FFE");
    expect(adh.header).toContain("Galop");
    const hugo = adh.obj.find((m) => m["Prénom"] === "Hugo")!;
    expect(hugo["Date de naissance"]).toBe("14/03/2012");
    expect(hugo["N° licence FFE"]).toBe("0458127K");
    expect(hugo["Galop"]).toBe("4");
    expect(hugo["Forfait"]).toBe("Forfait annuel 1 h / semaine");
    expect(hugo["Solde (€)"]).toBe("-45,50");
    expect(adh.obj.find((m) => m["Prénom"] === "Léa")!["Adresse"]).toBe("3 rue des Lilas, 78120 Rambouillet");

    const fam = parseCsv(files.get("familles.csv")!);
    expect(fam.obj.find((f) => f["Code famille"] === "F1")!["Nombre de membres"]).toBe("2");

    const ch = parseCsv(files.get("chevaux.csv")!);
    const u = ch.obj.find((h) => h["Nom"] === "Ulysse de la Roche")!;
    expect(u["N° SIRE ou UELN"]).toBe("25025960012345A");
    expect(u["N° de puce"]).toBe("250259812345678");
    expect(u["Propriétaire"]).toBe("Léa Martin");
    expect(u["Dernier vaccin"]).toBe("02/10/2026");
    expect(ch.obj.some((h) => h["Nom"] === 'Quiétude; la "douce"')).toBe(true);

    const pen = parseCsv(files.get("pensions.csv")!);
    expect(pen.rows.length).toBe(1);
    expect(pen.obj[0]["Prix mensuel (€)"]).toBe("520,00");

    const resa = parseCsv(files.get("reservations.csv")!);
    expect(resa.obj.map((x) => x["Prénom"]).sort()).toEqual(["Chloé", "Hugo"]);
    expect(resa.obj.find((x) => x["Prénom"] === "Hugo")!["Cheval attribué"]).toBe('Quiétude; la "douce"');
    const rep = parseCsv(files.get("reprises.csv")!);
    expect(rep.obj[0]["Jour"]).toBe("Mardi");
    expect(rep.obj[0]["Moniteur"]).toBe("Hugo Lefèvre");
    expect(rep.obj[0]["Lieu"]).toBe("Grand manège");

    const fac = parseCsv(files.get("factures.csv")!);
    const f1 = fac.obj.find((f) => f["N° de facture"] === inv.number)!;
    expect(f1["Montant TTC (€)"]).toBe((inv.total_ttc / 100).toFixed(2).replace(".", ","));
    expect(f1["Déjà payé (€)"]).toBe("50,00");
    expect(f1["Date"]).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    expect(fac.obj.find((f) => f["N° de facture"] === "F-OLD-1")!["Origine"]).toBe("Reprise d'un autre logiciel");
    const pay = parseCsv(files.get("paiements.csv")!);
    expect(pay.obj[0]["Moyen de paiement"]).toBe("Chèque");
    expect(pay.obj[0]["Référence (chèque, virement…)"]).toBe("CHQ 123");

    const cartes = parseCsv(files.get("cartes.csv")!);
    expect(cartes.obj[0]).toMatchObject({ "Adhérent": "Chloé Bernard", "Séances restantes": "7", "Valable jusqu'au": "30/06/2027" });

    const j = JSON.parse(td.decode(files.get("donnees.json")!));
    expect(j.format).toBe("stabl-export");
    expect(j.fiches.members.length).toBe(3);
    expect(j.fiches.horses.length).toBe(2);
    expect(j.factures.length).toBe(1);
    expect(j.paiements.length).toBe(1);
    expect(JSON.stringify(j)).not.toMatch(/password|pass_hash/i);

    const readme = td.decode(files.get("LISEZMOI.txt")!);
    expect(readme).toContain("adherents.csv (3 lignes)");
    expect(readme).toContain("Importer");

    const a = await env.DB.prepare("SELECT data FROM audit_log WHERE club_id = ? AND action = 'club.export.full'").bind(o.clubId).first<{ data: string }>();
    expect(JSON.parse(a!.data).counts["chevaux.csv"]).toBe(2);
  });

  it("réservé au gérant ; jamais les données d'un autre club", async () => {
    const { o } = await fixture();
    for (const role of ["staff", "member", "accountant", "coach"] as const) {
      const u = await addUser(o.clubId, role, role === "member" ? "m001" : undefined);
      expect((await call("/api/club/export.zip", { token: u.token })).status, role).toBe(403);
    }
    expect((await call("/api/club/export.zip")).status).toBe(401);
    const other = await setupClub();
    const r = await call("/api/club/export.zip", { token: other.token, club: o.clubId });
    expect(r.status).not.toBe(200);
    const mine = await call("/api/club/export.zip", { token: other.token });
    const files = new Map(unzipStored(new Uint8Array(await mine.arrayBuffer())).map((f) => [f.name, f.data]));
    expect(td.decode(files.get("chevaux.csv")!)).not.toContain("Ulysse");
  });
});
