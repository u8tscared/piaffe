/**
 * Logo du club retrouvé sur son site internet (onboarding et Réglages › Identité).
 *
 * 1. findLogos(site) lit la page d'accueil et liste les images candidates : logo dans le code (img « logo »,
 *    données structurées schema.org), icônes (apple-touch-icon, icon), image de partage (og:image), favicon.
 * 2. fetchImage(url) relaie une image candidate depuis le serveur : le navigateur l'affiche sans blocage
 *    entre sites, la redessine dans un canvas et envoie un PNG au point d'envoi habituel (POST /api/onboarding/logo).
 *
 * Gratuit : un simple appel sortant du Worker, aucune API payante.
 */

export interface LogoCandidate { url: string; kind: "logo" | "schema" | "apple" | "icon" | "og" | "favicon"; size: number }
export interface LogoResult { site: string; name: string | null; candidates: LogoCandidate[] }

let fetcher: typeof fetch = (...a) => fetch(...a);
/** Pour les tests : remplace fetch. */
export function setLogoFetch(f: typeof fetch | null) { fetcher = f || ((...a) => fetch(...a)); }

const UA = "Mozilla/5.0 (compatible; StablBot/1.0; +https://stablapp.fr) logo du club";
const HTML_MAX = 1_500_000;
export const IMAGE_MAX = 3_000_000;

/** « ecurie-du-moulin.fr », « www.x.fr/accueil », « https://x.fr » → URL https propre, ou null. */
export function normalizeSite(raw: string): URL | null {
  let s = String(raw || "").trim().replace(/\s+/g, "");
  if (!s || s.length > 300) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^https?:\/\//i.test(s)) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s.replace(/^\/+/, "");
  let u: URL;
  try { u = new URL(s); } catch { return null; }
  return safeUrl(u) ? u : null;
}

/** N'accepte que des adresses publiques en http(s), sur les ports habituels. */
export function safeUrl(u: URL): boolean {
  if (u.protocol !== "https:" && u.protocol !== "http:") return false;
  if (u.username || u.password) return false;
  if (u.port && u.port !== "80" && u.port !== "443") return false;
  const h = u.hostname.toLowerCase().replace(/\.$/, "");
  if (!h.includes(".") || h.length > 253) return false;
  if (/^\[|^[\d.]+$/.test(h)) return false; // adresses IP brutes : refusées
  if (/(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|invalid|example)$/.test(h)) return false;
  if (!/^[a-z0-9.-]+$/.test(h)) return false; // les noms accentués arrivent déjà en punycode
  return true;
}

async function get(url: URL, accept: string, signal: AbortSignal): Promise<Response> {
  let cur = url;
  for (let i = 0; i < 5; i++) {
    const r = await fetcher(cur.toString(), { headers: { "user-agent": UA, accept, "accept-language": "fr-FR,fr;q=0.9" }, redirect: "manual", signal });
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
      let next: URL;
      try { next = new URL(r.headers.get("location")!, cur); } catch { throw new Error("bad_redirect"); }
      if (!safeUrl(next)) throw new Error("unsafe_redirect");
      cur = next;
      continue;
    }
    Object.defineProperty(r, "finalUrl", { value: cur.toString() });
    return r;
  }
  throw new Error("too_many_redirects");
}

async function readCapped(r: Response, max: number): Promise<Uint8Array> {
  const len = Number(r.headers.get("content-length") || 0);
  if (len > max) throw new Error("too_large");
  if (!r.body) return new Uint8Array(0);
  const reader = r.body.getReader();
  const parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.byteLength;
    if (n > max) { try { await reader.cancel(); } catch { /* rien */ } throw new Error("too_large"); }
    parts.push(value);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.byteLength; }
  return out;
}

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'", "#x27": "'", "#038": "&" };
const decode = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => {
  const k = e.toLowerCase();
  if (ENT[k]) return ENT[k];
  if (k[0] === "#") { const c = k[1] === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10); return Number.isFinite(c) && c > 0 && c < 0x110000 ? String.fromCodePoint(c) : m; }
  return m;
});
function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m: RegExpExecArray | null;
  const body = tag.replace(/^<\s*[a-zA-Z0-9-]+/, "").replace(/\/?>$/, "");
  while ((m = re.exec(body))) { const k = m[1].toLowerCase(); if (!(k in out)) out[k] = decode(m[2] ?? m[3] ?? m[4] ?? ""); }
  return out;
}
function sizeOf(s: string | undefined): number {
  if (!s) return 0;
  if (/any/i.test(s)) return 512;
  let best = 0;
  for (const m of s.matchAll(/(\d+)\s*x\s*(\d+)/gi)) best = Math.max(best, Math.min(+m[1], +m[2]));
  return best;
}

/** Extrait les images candidates d'une page HTML (pure : testée sans réseau). */
export function parseLogos(html: string, base: string): { name: string | null; candidates: LogoCandidate[] } {
  const head = html.slice(0, HTML_MAX);
  const out: LogoCandidate[] = [];
  const seen = new Set<string>();
  const add = (raw: string | undefined, kind: LogoCandidate["kind"], size = 0) => {
    if (!raw) return;
    const v = raw.trim().split(/\s+/)[0];
    if (!v || /^data:/i.test(v) || v.length > 1500) return;
    let u: URL;
    try { u = new URL(v, base); } catch { return; }
    if (!safeUrl(u)) return;
    u.hash = "";
    const k = u.toString();
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ url: k, kind, size });
  };
  let baseHref = base;
  const bm = head.match(/<base\s[^>]*>/i);
  if (bm) { const h = attrs(bm[0]).href; if (h) { try { baseHref = new URL(h, base).toString(); } catch { /* rien */ } } }
  base = baseHref;

  /* 1. images dont le nom, la classe, l'identifiant ou le texte alternatif parle de logo (souvent dans l'en-tête) */
  const imgs = head.match(/<img\s[^>]*>/gi) || [];
  let nLogo = 0;
  for (const t of imgs) {
    const a = attrs(t);
    const hay = [a.class, a.id, a.alt, a.src, a["data-src"], a.title].join(" ").toLowerCase();
    if (!/logo|brand|marque|embl[eè]me/.test(hay)) continue;
    if (/partenaire|partner|sponsor|ffe-|ffe_|logo-ffe|facebook|instagram|twitter|youtube|tripadvisor|google|paypal|visa|mastercard|cheval-qualite|qualite/.test(hay) && !/site-logo|custom-logo|header/.test(hay)) continue;
    const src = a.src && !/^data:/i.test(a.src) ? a.src : a["data-src"] || a["data-lazy-src"] || (a.srcset || a["data-srcset"] || "").split(",").pop();
    add(src, "logo", Math.min(+a.width || 0, +a.height || 0));
    if (++nLogo >= 6) break;
  }
  /* SVG en ligne marqué « logo » : non récupérable tel quel, ignoré. */

  /* 2. données structurées schema.org : "logo": "…" ou "logo": {"url": "…"} */
  for (const m of head.matchAll(/"logo"\s*:\s*(?:"([^"]+)"|\{[^}]*?"(?:url|contentUrl)"\s*:\s*"([^"]+)")/gi)) add((m[1] || m[2] || "").replace(/\\\//g, "/"), "schema");

  /* 3. icônes déclarées et image de partage */
  let name: string | null = null;
  for (const t of head.match(/<(link|meta)\s[^>]*>/gi) || []) {
    const a = attrs(t);
    const rel = (a.rel || "").toLowerCase();
    if (t.toLowerCase().startsWith("<link")) {
      if (/apple-touch-icon/.test(rel)) add(a.href, "apple", sizeOf(a.sizes) || 180);
      else if (/(^|\s)icon(\s|$)|shortcut/.test(rel)) add(a.href, "icon", sizeOf(a.sizes) || (/\.svg(\?|$)/i.test(a.href || "") ? 512 : 0));
      else if (/mask-icon/.test(rel)) { /* monochrome, sans couleur : ignoré */ }
    } else {
      const p = (a.property || a.name || "").toLowerCase();
      if (p === "og:image" || p === "og:image:url" || p === "og:image:secure_url" || p === "twitter:image") add(a.content, "og");
      if (p === "og:site_name" && a.content && !name) name = a.content.trim().slice(0, 120);
      if ((p === "msapplication-tileimage") && a.content) add(a.content, "icon", 144);
    }
  }
  if (!name) { const tm = head.match(/<title[^>]*>([^<]{1,200})<\/title>/i); if (tm) name = decode(tm[1]).trim().split(/\s+[|–—-]\s+/)[0].slice(0, 120) || null; }

  /* 4. emplacements habituels, essayés par le navigateur (ceux qui n'existent pas disparaissent) */
  try { add(new URL("/apple-touch-icon.png", base).toString(), "apple", 180); } catch { /* rien */ }
  try { add(new URL("/favicon.ico", base).toString(), "favicon", 32); } catch { /* rien */ }
  return { name, candidates: out.slice(0, 16) };
}

/** Lit la page d'accueil du site et renvoie les logos candidats. */
export async function findLogos(site: string): Promise<LogoResult> {
  const u = normalizeSite(site);
  if (!u) throw new Error("bad_url");
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 9000);
  try {
    let r: Response;
    try { r = await get(u, "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", ctl.signal); }
    catch (e) {
      /* certains petits sites n'ont pas de https : on retente en http */
      if (u.protocol === "https:" && !/unsafe|too_many/.test(String((e as Error).message))) { const h = new URL(u); h.protocol = "http:"; r = await get(h, "text/html", ctl.signal); }
      else throw e;
    }
    const final = (r as any).finalUrl || u.toString();
    if (!r.ok) throw new Error("http_" + r.status);
    const ct = (r.headers.get("content-type") || "").toLowerCase();
    if (ct && !/html|xml|text\/plain/.test(ct)) throw new Error("not_html");
    const html = new TextDecoder("utf-8").decode(await readCapped(r, HTML_MAX).catch((e) => { if (String(e.message) === "too_large") return new Uint8Array(0); throw e; }));
    const p = parseLogos(html, final);
    return { site: final, name: p.name, candidates: p.candidates };
  } finally { clearTimeout(timer); }
}

function sniff(b: Uint8Array): string | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return "image/gif";
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  if (b.length > 4 && b[0] === 0 && b[1] === 0 && (b[2] === 1 || b[2] === 2) && b[3] === 0) return "image/x-icon";
  if (b.length > 12 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 && /avif|avis/.test(String.fromCharCode(b[8], b[9], b[10], b[11]))) return "image/avif";
  const txt = new TextDecoder().decode(b.subarray(0, 1024)).trimStart().toLowerCase();
  if (/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!doctype svg[^>]*>\s*)?<svg[\s>]/.test(txt)) return "image/svg+xml";
  return null;
}

/** Télécharge une image candidate (3 Mo au plus) ; le type est vérifié sur les octets, pas sur l'en-tête annoncé. */
export async function fetchImage(raw: string): Promise<{ bytes: Uint8Array; type: string }> {
  let u: URL;
  try { u = new URL(raw); } catch { throw new Error("bad_url"); }
  if (!safeUrl(u)) throw new Error("bad_url");
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await get(u, "image/avif,image/webp,image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5", ctl.signal);
    if (!r.ok) throw new Error("http_" + r.status);
    const bytes = await readCapped(r, IMAGE_MAX);
    const type = sniff(bytes);
    if (!type) throw new Error("not_image");
    return { bytes, type };
  } finally { clearTimeout(timer); }
}
