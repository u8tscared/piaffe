/*
 * Base France · fonctions pures (sans réseau) : lire les e-mails d'une page, choisir le meilleur,
 * trouver les pages « contact » et « mentions légales », appliquer robots.txt.
 * Tout est pensé pour rester sous les 10 ms de calcul du palier gratuit des Workers.
 */

/** Domaines qui ne sont jamais l'adresse du club : hébergeurs, créateurs de sites, administrations, fédération. */
const BAD_DOMAINS = [
  "example.com", "exemple.fr", "local.fr", "domaine.com", "linkeo.com", "visicod.com", "equivil.fr", "votresite.fr", "monsite.com", "site.com", "nom.fr", "test.com", "exemple.com", "domain.com", "domaine.fr", "email.com", "votre-domaine.fr", "votredomaine.fr", "monsite.fr", "mail.com",
  "sentry.io", "sentry-next.wixpress.com", "wixpress.com", "wix.com", "jimdo.com", "squarespace.com", "wordpress.com", "wordpress.org", "webflow.io", "weebly.com", "e-monsite.com", "site-solocal.com", "solocal.com", "pagesjaunes.fr",
  "ovh.com", "ovh.net", "ovhcloud.com", "ionos.fr", "ionos.com", "1and1.fr", "1and1.com", "o2switch.fr", "gandi.net", "hostinger.com", "hostinger.fr", "lws.fr", "planethoster.info", "infomaniak.com", "online.net", "scaleway.com", "amazon.com", "google.com", "godaddy.com", "shopify.com", "hubspot.com", "mailchimp.com",
  "cnil.fr", "gouv.fr", "service-public.fr", "ffe.com", "ffecompet.ffe.com", "facebook.com", "instagram.com", "sncf.com", "apple.com", "microsoft.com", "cloudflare.com", "w3.org", "schema.org", "jquery.com", "github.com", "gravatar.com",
];
const FREE_MAIL = ["gmail.com", "orange.fr", "wanadoo.fr", "free.fr", "sfr.fr", "neuf.fr", "laposte.net", "hotmail.fr", "hotmail.com", "outlook.fr", "outlook.com", "live.fr", "yahoo.fr", "yahoo.com", "icloud.com", "aliceadsl.fr", "bbox.fr", "numericable.fr", "club-internet.fr", "aol.com", "gmx.fr", "me.com"];
const GOOD_LOCAL = /^(contact|info|infos|information|accueil|secretariat|secr[ée]tariat|club|ecurie|ecuries|centre|centreequestre|equitation|direction|bonjour|hello|reservation|reservations|poneyclub|haras|pension|administration|admin|asso|association|bureau)\b/;
const BAD_LOCAL = /^(no-?reply|ne-?pas-?repondre|donotreply|mailer-daemon|postmaster|abuse|webmaster|wordpress|privacy|rgpd|dpo|support|hostmaster|test|user|nom|prenom|votre|your|name|email|e-mail|mail|xxx|sentry|utilisateur|exemple|example|prenom\.nom|nom\.prenom)$/;
const ASSET = /\.(png|jpe?g|gif|webp|svg|ico|css|js|pdf|mp4|woff2?|ttf)$/i;

export function hostOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try { return new URL(/^https?:\/\//i.test(url) ? url : "https://" + url).hostname.toLowerCase().replace(/^www\d?\./, ""); } catch { return null; }
}

/** Normalise le site saisi dans l'annuaire (« www.club.fr », « http://… ») ; null si ce n'est pas un site. */
export function normalizeSite(raw: string | null | undefined): { url: string | null; social: boolean } {
  const s = String(raw || "").trim().replace(/\s+/g, "");
  if (!s || !/\./.test(s)) return { url: null, social: false };
  const url = /^https?:\/\//i.test(s) ? s : "https://" + s;
  const h = hostOf(url);
  if (!h) return { url: null, social: false };
  if (/(^|\.)(facebook|fb|instagram|linkedin|twitter|x|youtube|tiktok)\.com$|(^|\.)fb\.me$/.test(h)) return { url, social: true };
  return { url, social: false };
}

/** Décode les adresses cachées par Cloudflare (data-cfemail / #email-protection). */
function cfDecode(hex: string): string {
  const k = parseInt(hex.slice(0, 2), 16);
  let out = "";
  for (let i = 2; i + 1 < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ k);
  return out;
}

const EMAIL_RE = /[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9](?:[a-z0-9-]{0,62}\.)+[a-z]{2,15}/gi;

/** true si l'adresse peut être celle d'un club (mêmes filtres que la lecture des pages). */
export function plausibleEmail(e: string): boolean {
  const [local, dom] = e.toLowerCase().split("@");
  if (!local || !dom || ASSET.test(e) || BAD_LOCAL.test(local) || /^[0-9a-f]{16,}$/.test(local)) return false;
  return !BAD_DOMAINS.some((d) => dom === d || dom.endsWith("." + d));
}

/** Toutes les adresses plausibles d'une page HTML (en minuscules, sans doublon). */
export function extractEmails(html: string): string[] {
  let t = html;
  if (/&#0*64;|&#x0*40;|%40|\[\s*(?:at|arobase)\s*\]|\(\s*(?:at|arobase)\s*\)|&commat;/i.test(t)) {
    t = t.replace(/&#0*64;|&#x0*40;|%40|&commat;/gi, "@")
      .replace(/\s*[[(]\s*(?:at|arobase)\s*[\])]\s*/gi, "@")
      .replace(/\s*[[(]\s*(?:dot|point)\s*[\])]\s*/gi, ".")
      .replace(/&#0*46;|&#x0*2e;/gi, ".");
  }
  const found = new Set<string>();
  if (t.includes("cfemail") || t.includes("email-protection#")) {
    for (const m of t.matchAll(/data-cfemail="([0-9a-f]{4,})"|email-protection#([0-9a-f]{4,})/gi)) {
      const e = cfDecode(m[1] || m[2]).toLowerCase();
      if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e)) found.add(e);
    }
  }
  for (const m of t.matchAll(EMAIL_RE)) {
    let e = m[0].toLowerCase().replace(/^(?:mailto:|u003e|x3e|3e)/, "").replace(/\.+$/, "");
    if (ASSET.test(e)) continue;
    const [local, dom] = e.split("@");
    if (!local || !dom || BAD_LOCAL.test(local) || /^[0-9a-f]{16,}$/.test(local)) continue;
    if (BAD_DOMAINS.some((d) => dom === d || dom.endsWith("." + d))) continue;
    found.add(e);
  }
  return [...found];
}

/** Note d'une adresse pour un club dont le site est `siteHost` : plus c'est haut, plus c'est l'adresse de contact du club. */
export function scoreEmail(email: string, siteHost: string | null, onContactPage: boolean): number {
  const [local, dom] = email.split("@");
  let s = 0;
  const base = (h: string) => h.split(".").slice(-2).join(".");
  if (siteHost && (dom === siteHost || base(dom) === base(siteHost))) s += 4;
  else if (FREE_MAIL.includes(dom)) s += 2;
  if (GOOD_LOCAL.test(local)) s += 2;
  if (onContactPage) s += 1;
  if (/^(dpo|rgpd|jobs|recrutement|compta|comptabilite|factur)/.test(local)) s -= 2;
  return s;
}

/** Liens vers « contact », « mentions légales »… du même site, dans l'ordre de préférence (2 au plus). */
export function contactLinks(html: string, pageUrl: string): string[] {
  const out: { u: string; p: number }[] = [];
  const seen = new Set<string>();
  let base: URL;
  try { base = new URL(pageUrl); } catch { return []; }
  const host = base.hostname.replace(/^www\./, "");
  for (const m of html.matchAll(/<a\b[^>]*?href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]{0,200}?)<\/a>/gi)) {
    const href = m[1], label = m[2].replace(/<[^>]+>/g, " ").toLowerCase();
    const both = (href + " " + label).toLowerCase();
    let p = 0;
    if (/contact|nous[- ]?(joindre|[ée]crire|trouver)|coordonn/.test(both)) p = 3;
    else if (/mentions?[- ]?l[ée]gales?|legal|informations?[- ]?l[ée]gales?|impressum/.test(both)) p = 2;
    else if (/infos?[- ]?pratiques|acc[eè]s|qui[- ]sommes|a[- ]propos|about/.test(both)) p = 1;
    if (!p || /^(mailto|tel|javascript):/i.test(href)) continue;
    let u: URL;
    try { u = new URL(href, base); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || u.hostname.replace(/^www\./, "") !== host || ASSET.test(u.pathname)) continue;
    u.hash = "";
    const k = u.toString();
    if (seen.has(k) || k === base.toString()) continue;
    seen.add(k);
    out.push({ u: k, p });
  }
  return out.sort((a, b) => b.p - a.p).slice(0, 2).map((x) => x.u);
}

/** Règles robots.txt qui nous concernent (groupe « * » ou « StablBot »). */
export function robotsRules(txt: string): { allow: string[]; disallow: string[] } {
  const groups: { agents: string[]; allow: string[]; disallow: string[] }[] = [];
  let cur: (typeof groups)[number] | null = null, lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === "user-agent") {
      if (!cur || !lastWasAgent) { cur = { agents: [], allow: [], disallow: [] }; groups.push(cur); }
      cur.agents.push(v.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!cur) continue;
    if (k === "disallow" && v) cur.disallow.push(v);
    if (k === "allow" && v) cur.allow.push(v);
  }
  const mine = groups.filter((g) => g.agents.some((a) => a.includes("stablbot")));
  const pick = mine.length ? mine : groups.filter((g) => g.agents.includes("*"));
  return { allow: pick.flatMap((g) => g.allow), disallow: pick.flatMap((g) => g.disallow) };
}

function ruleMatch(rule: string, path: string): number {
  const end = rule.endsWith("$");
  const re = new RegExp("^" + rule.replace(/\$$/, "").replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + (end ? "$" : ""));
  return re.test(path) ? rule.length : -1;
}
/** true si robots.txt nous laisse lire ce chemin (la règle la plus longue l'emporte, Allow à égalité). */
export function robotsAllows(rules: { allow: string[]; disallow: string[] }, path: string): boolean {
  let best = -1, allowed = true;
  for (const r of rules.disallow) { const n = ruleMatch(r, path); if (n > best) { best = n; allowed = false; } }
  for (const r of rules.allow) { const n = ruleMatch(r, path); if (n >= best && n >= 0) { best = n; allowed = true; } }
  return allowed;
}

/** Ressemblance de deux noms de club (mots communs significatifs), entre 0 et 1. */
export function nameSimilarity(a: string, b: string): number {
  const stop = new Set(["de", "du", "des", "la", "le", "les", "l", "d", "et", "en", "centre", "equestre", "club", "poney", "ecurie", "ecuries", "haras", "association", "asso", "sarl", "earl", "scea", "sas", "the"]);
  const words = (s: string) => new Set(s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !stop.has(w)));
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / Math.min(A.size, B.size);
}

/** Grille de relevé FFE (pas en degrés) et tuiles OpenStreetMap (1°) pour la métropole et l'outre-mer. */
export const ZONES: { name: string; s: number; w: number; n: number; e: number }[] = [
  { name: "metropole", s: 41.3, w: -5.2, n: 51.15, e: 9.6 },
  { name: "reunion", s: -21.4, w: 55.2, n: -20.85, e: 55.85 },
  { name: "guadeloupe", s: 15.8, w: -61.85, n: 16.55, e: -61.0 },
  { name: "martinique", s: 14.38, w: -61.25, n: 14.9, e: -60.8 },
  { name: "guyane", s: 3.6, w: -54.5, n: 5.8, e: -51.6 },
  { name: "nouvelle_caledonie", s: -22.7, w: 164.0, n: -20.0, e: 167.5 },
  { name: "polynesie", s: -17.9, w: -149.7, n: -17.4, e: -149.2 },
  { name: "mayotte", s: -13.0, w: 45.0, n: -12.6, e: 45.3 },
  { name: "saint_pierre", s: 46.75, w: -56.4, n: 47.15, e: -56.1 },
];
export const FFE_STEP = 0.36; // ≈ 40 km en latitude ; l'annuaire renvoie les clubs à ≈ 40 km au plus (152 au plus)
export function ffeGrid(): { lat: number; lng: number; size: number }[] {
  const pts: { lat: number; lng: number; size: number }[] = [];
  for (const z of ZONES) {
    const lngStep = FFE_STEP / Math.max(0.35, Math.cos(((z.s + z.n) / 2) * Math.PI / 180));
    for (let la = z.s + FFE_STEP / 2; la < z.n + FFE_STEP / 2; la += FFE_STEP)
      for (let lo = z.w + lngStep / 2; lo < z.e + lngStep / 2; lo += lngStep)
        pts.push({ lat: +la.toFixed(4), lng: +lo.toFixed(4), size: FFE_STEP });
  }
  return pts;
}
export function osmTiles(): { lat: number; lng: number; size: number }[] {
  const t: { lat: number; lng: number; size: number }[] = [];
  for (const z of ZONES)
    for (let la = Math.floor(z.s); la < z.n; la += 1)
      for (let lo = Math.floor(z.w); lo < z.e; lo += 1) t.push({ lat: la, lng: lo, size: 1 });
  return t;
}
