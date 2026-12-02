import { describe, it, expect } from "vitest";
import { call, seed, env } from "./helpers";

const XRW = { "x-requested-with": "piaffe" };
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(200).fill(7)]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...new Array(200).fill(0), 0xff, 0xd9]);
function form(b: Uint8Array, type: string) { const f = new FormData(); f.append("file", new Blob([b], { type }), "logo"); return f; }
const up = (token: string, b: Uint8Array, type = "image/png") => call("/api/onboarding/logo", { method: "POST", token, headers: XRW, body: form(b, type) });

describe("logo du club", () => {
  it("le gérant envoie un logo PNG : gardé dans R2, servi aux e-mails, remplacé proprement", async () => {
    const s = await seed("owner");
    const r = await up(s.token, PNG);
    expect(r.status).toBe(201);
    const j = await r.json() as any;
    const row = await env.DB.prepare("SELECT logo_key FROM clubs WHERE id = ?").bind(s.clubId).first<any>();
    expect(row.logo_key).toBe(j.logo_key);
    expect(await env.FILES.get(row.logo_key)).not.toBeNull();
    const pub = await call("/api/mail/logo/" + s.clubId);
    expect(pub.status).toBe(200);
    expect(pub.headers.get("content-type")).toBe("image/png");
    /* un nouveau logo (JPEG) remplace l'ancien fichier */
    const r2 = await up(s.token, JPEG, "image/jpeg");
    expect(r2.status).toBe(201);
    const k2 = (await r2.json() as any).logo_key;
    expect(k2).toMatch(/\.jpg$/);
    expect(await env.FILES.get(row.logo_key)).toBeNull();
    const d = await call("/api/onboarding/logo", { method: "DELETE", token: s.token, headers: XRW });
    expect(d.status).toBe(200);
    expect((await env.DB.prepare("SELECT logo_key FROM clubs WHERE id = ?").bind(s.clubId).first<any>()).logo_key).toBeNull();
  });
  it("refuse ce qui n'est pas une image PNG ou JPEG, et les rôles autres que gérant", async () => {
    const s = await seed("owner");
    const svg = new TextEncoder().encode("<svg onload=alert(1)></svg>".padEnd(200, " "));
    expect((await up(s.token, svg, "image/png")).status).toBe(400);
    const big = new Uint8Array(1_100_000); big.set(PNG.slice(0, 8));
    expect((await up(s.token, big)).status).toBe(413);
    const m = await seed("member", { clubId: s.clubId });
    expect((await up(m.token, PNG)).status).toBe(403);
  });
});
