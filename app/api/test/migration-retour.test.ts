import { describe, it, expect } from "vitest";
import { call, seed } from "./helpers";

const post = (path: string, token: string, json: unknown) => call(path, { method: "POST", token, json, headers: { "x-requested-with": "piaffe" } });

describe("Fin d'essai et IA des colonnes", () => {
  it("rend les données du club au format Kavalog (zip de CSV)", async () => {
    const o = await seed("owner");
    const job: any = await (await post("/api/v1/import/jobs", o.token, { source: "kavalog", dry_run: false })).json();
    expect(job.job_id).toBeTruthy();
    await post(`/api/v1/import/jobs/${job.job_id}/items`, o.token, { coll: "members", items: [
      { external_id: "lic:1234567A", data: { first: "Léa", last: "Martin", email: "lea@exemple.fr", birth: "2012-03-12" } },
      { external_id: "lic:7654321B", data: { first: "Hugo", last: "Durand" } }] });
    await post(`/api/v1/import/jobs/${job.job_id}/items`, o.token, { coll: "horses", items: [{ external_id: "sire:12345678A", data: { name: "Tonnerre", sire: "12345678A" } }] });
    await post(`/api/v1/import/jobs/${job.job_id}/items`, o.token, { coll: "invoices", items: [{ external_id: "facture:F-1", data: { id: "F-1", member: "ext:lic:1234567A", amount: 120, date: "2026-10-01", status: "envoyée", rest: 120 } }] });
    const cm = await post(`/api/v1/import/jobs/${job.job_id}/commit`, o.token, {});
    expect(cm.status).toBe(200);
    const r = await call("/api/v1/migration/retour-kavalog", { token: o.token });
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("application/zip");
    const b = new Uint8Array(await r.arrayBuffer());
    const txt = new TextDecoder("latin1").decode(b);
    expect(b[0]).toBe(0x50); expect(b[1]).toBe(0x4b);
    for (const f of ["cavaliers.csv", "chevaux.csv", "factures.csv", "reglements.csv"]) expect(txt).toContain(f);
    expect(txt).toMatch(/MARTIN|Martin/); expect(txt).toContain("Tonnerre"); expect(txt).toContain("120,00");
  });

  it("refuse le retour à un adhérent", async () => {
    const o = await seed("member");
    expect((await call("/api/v1/migration/retour-kavalog", { token: o.token })).status).toBe(403);
  });

  it("IA des colonnes : 503 sans clé, 400 sans question", async () => {
    const o = await seed("owner");
    expect((await post("/api/v1/migration/colonnes-ia", o.token, {})).status).toBe(400);
    const r = await post("/api/v1/migration/colonnes-ia", o.token, { question: "{}" });
    expect([503, 502]).toContain(r.status);
  });
});
