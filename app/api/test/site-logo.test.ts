import { describe, it, expect, afterEach } from "vitest";
import { call, seed } from "./helpers";
import { normalizeSite, parseLogos, setLogoFetch } from "../src/onboarding/sitelogo";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(100).fill(7)]);
const PAGE = `<!doctype html><html><head><title>Écurie du Moulin | Pension et cours</title>
<link rel="icon" href="/favicon-32.png" sizes="32x32"><link rel="apple-touch-icon" sizes="180x180" href="https://cdn.ecurie-du-moulin.fr/apple.png">
<meta property="og:image" content="/img/partage.jpg"><meta property="og:site_name" content="Écurie du Moulin">
<script type="application/ld+json">{"@type":"Organization","logo":{"@type":"ImageObject","url":"https:\\/\\/ecurie-du-moulin.fr\\/logo-schema.png"}}</script>
</head><body><header><a href="/"><img class="custom-logo" src="/wp-content/uploads/logo.png" width="240" height="80" alt="Écurie du Moulin"></a></header>
<img src="/partenaires/logo-ffe.png" alt="logo FFE partenaire"><img src="http://127.0.0.1/logo.png" alt="logo"><img src="data:image/png;base64,AAA" class="logo"></body></html>`;

afterEach(() => setLogoFetch(null));

describe("logo du club depuis son site", () => {
  it("normalise l'adresse saisie et refuse les adresses internes", () => {
    expect(normalizeSite("ecurie-du-moulin.fr")?.toString()).toBe("https://ecurie-du-moulin.fr/");
    expect(normalizeSite(" www.x.fr/accueil ")?.toString()).toBe("https://www.x.fr/accueil");
    expect(normalizeSite("http://x.fr")?.protocol).toBe("http:");
    for (const bad of ["localhost", "http://127.0.0.1", "http://10.0.0.1/", "ftp://x.fr", "javascript:alert(1)", "x", "http://x.fr:8080", "http://a.local", "http://u:p@x.fr"]) expect(normalizeSite(bad)).toBeNull();
  });

  it("trouve le logo de l'en-tête d'abord, puis schema.org, icônes, image de partage et favicon", () => {
    const r = parseLogos(PAGE, "https://ecurie-du-moulin.fr/");
    expect(r.name).toBe("Écurie du Moulin");
    const urls = r.candidates.map((c) => c.kind + " " + c.url);
    expect(urls[0]).toBe("logo https://ecurie-du-moulin.fr/wp-content/uploads/logo.png");
    expect(urls).toContain("schema https://ecurie-du-moulin.fr/logo-schema.png");
    expect(urls).toContain("apple https://cdn.ecurie-du-moulin.fr/apple.png");
    expect(urls).toContain("icon https://ecurie-du-moulin.fr/favicon-32.png");
    expect(urls).toContain("og https://ecurie-du-moulin.fr/img/partage.jpg");
    expect(urls).toContain("favicon https://ecurie-du-moulin.fr/favicon.ico");
    expect(urls.join(" ")).not.toMatch(/logo-ffe|127\.0\.0\.1|data:/);
  });

  it("le gérant connecté obtient la liste, et l'image relayée est vérifiée sur ses octets", async () => {
    const s = await seed("owner");
    setLogoFetch((async (u: string) => {
      if (u === "https://ecurie-du-moulin.fr/") return new Response(null, { status: 301, headers: { location: "https://www.ecurie-du-moulin.fr/" } });
      if (u === "https://www.ecurie-du-moulin.fr/") return new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8" } });
      if (u.endsWith("/logo.png")) return new Response(PNG, { headers: { "content-type": "image/png" } });
      if (u.endsWith("/faux.png")) return new Response("<html><script>alert(1)</script></html>", { headers: { "content-type": "image/png" } });
      return new Response("introuvable", { status: 404 });
    }) as any);
    const r = await call("/api/onboarding/site-logos?site=" + encodeURIComponent("ecurie-du-moulin.fr"), { token: s.token });
    expect(r.status).toBe(200);
    const j = await r.json() as any;
    expect(j.site).toBe("https://www.ecurie-du-moulin.fr/");
    expect(j.candidates[0].url).toBe("https://www.ecurie-du-moulin.fr/wp-content/uploads/logo.png");
    const img = await call("/api/onboarding/site-logos/image?u=" + encodeURIComponent(j.candidates[0].url), { token: s.token });
    expect(img.status).toBe(200);
    expect(img.headers.get("content-type")).toBe("image/png");
    expect(img.headers.get("content-security-policy")).toContain("sandbox");
    expect((await call("/api/onboarding/site-logos/image?u=" + encodeURIComponent("https://x.fr/faux.png"), { token: s.token })).status).toBe(404);
    expect((await call("/api/onboarding/site-logos/image?u=" + encodeURIComponent("http://169.254.169.254/latest"), { token: s.token })).status).toBe(404);
    expect((await call("/api/onboarding/site-logos?site=localhost", { token: s.token })).status).toBe(400);
  });

  it("site injoignable : message clair ; sans connexion : refusé", async () => {
    const s = await seed("owner");
    setLogoFetch((async () => { throw new Error("dns"); }) as any);
    const r = await call("/api/onboarding/site-logos?site=site-qui-nexiste-pas.fr", { token: s.token });
    expect(r.status).toBe(422);
    expect(((await r.json()) as any).error?.code || "").toBe("site_unreachable");
    expect((await call("/api/onboarding/site-logos?site=x.fr")).status).toBe(401);
  });
});
