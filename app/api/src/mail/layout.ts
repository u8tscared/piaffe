/*
 * Mise en page des e-mails : un petit langage de blocs rendu deux fois, en HTML (tables, styles en ligne,
 * VML pour Outlook, mode sombre) et en texte brut. Ainsi les deux versions disent toujours la même chose.
 *
 * DA « Saphir » (choisie le 29/11/2026) :
 *   en-tête saphir fixe : pastille ronde du club (ou son logo, ou le logo Stabl), grande silhouette ton sur ton,
 *                         titre, phrase d'accroche, pastille d'état (bloc `hero`, ou à défaut le premier `h`)
 *   carte blanche       : un onglet blanc arrondi « mord » sur l'en-tête, puis les autres blocs
 *   pied de carte       : coordonnées du club et logo Stabl
 *   sous la carte       : « Envoyé avec Stabl », notifications, désinscription ; mention légale seulement pour
 *                         les e-mails de Stabl lui-même (un e-mail de club n'est pas une correspondance de Stabl)
 * Les seules animations sont de petites icônes GIF dans le bloc `features` (Gmail, Apple Mail, Outlook récent ;
 * les anciens Outlook affichent la première image). L'en-tête ne bouge jamais.
 * Clients visés : Apple Mail / iOS (polices web, mode sombre), Gmail web et applis (styles en ligne),
 * Outlook Windows (tables, bgcolor, boutons VML, coins carrés), Outlook.com (data-ogsc).
 */
import { BRAND } from "./brand";

export type Tone = "info" | "ok" | "warn" | "bad";
/** Pictogrammes historiques (PNG @2x), toujours servis depuis BRAND.assetsUrl pour les e-mails déjà envoyés. */
export type IconName = "mail" | "key" | "lock" | "calendar" | "invoice" | "check" | "sparkles" | "horse" | "bell" | "gift" | "users" | "heart";
export const ICONS: IconName[] = ["mail", "key", "lock", "calendar", "invoice", "check", "sparkles", "horse", "bell", "gift", "users", "heart"];
/** Petites icônes animées (GIF 56 px) du bloc `features` : ico-<nom>.gif. */
export type FeatureIcon = "reserver" | "payer" | "suivre" | "signer";
export const FEATURE_ICONS: FeatureIcon[] = ["reserver", "payer", "suivre", "signer"];

export interface DateTile { weekday: string; day: string; month: string }
export type Block =
  | { t: "h"; text: string }
  | { t: "p"; text: string; muted?: boolean }
  | { t: "button"; label: string; url: string; variant?: "primary" | "secondary"; note?: string }
  | { t: "rows"; rows: [string, string][] }
  | { t: "list"; items: string[] }
  | { t: "note"; text: string; tone?: Tone }
  | { t: "code"; text: string }
  | { t: "fallback"; url: string }
  | { t: "divider" }
  /** En-tête saphir : titre, accroche, pastille d'état (`badge`). `icon` et `initial` sont ignorés (anciens appels). */
  | { t: "hero"; title: string; text?: string; badge?: string; icon?: IconName; initial?: string }
  /** Étapes numérotées (mise en route, marche à suivre). */
  | { t: "steps"; items: { title: string; text?: string }[] }
  /** Liste à coches (ce que permet un accès). */
  | { t: "checks"; items: string[] }
  /** Carte d'un objet : reprise, cheval, facture. Avec `date`, elle prend la forme d'un billet. */
  | { t: "card"; kicker?: string; title: string; text?: string; date?: DateTile | null; amount?: string; rows?: [string, string][]; status?: { text: string; tone?: Tone }; link?: { label: string; url: string } }
  /** Pastille de statut seule. */
  | { t: "badge"; text: string; tone?: Tone }
  /** Citation (message d'un cavalier, mot du club). Le texte est échappé, sans mise en forme. */
  | { t: "quote"; text: string; by?: string }
  /** Ce que permet l'espace : grille 2 × 2 avec petites icônes animées. */
  | { t: "features"; title?: string; items: { icon: FeatureIcon; title: string; text: string }[] }
  /** Encadré de conseils numérotés (« Pour votre première fois »). */
  | { t: "tips"; title: string; items: { title: string; text?: string }[] }
  /** Signature d'une personne ou d'une équipe, avec pastille ronde. */
  | { t: "signoff"; text?: string; name: string; role?: string };

export interface Frame {
  subject: string;
  preheader: string;
  blocks: Block[];
  /** Nom affiché en tête et en signature (club ou marque). */
  headerName: string;
  logoUrl?: string | null;
  /** E-mail d'un club : pastille ou logo du club en tête, coordonnées du club en pied. */
  isClub?: boolean;
  /** Lignes du pied de page propres au club (nom, adresse, contact). */
  footer: string[];
  /** Lien de désinscription (e-mails non essentiels). */
  unsubscribeUrl?: string | null;
  unsubscribeLabel?: string | null;
  preferencesUrl?: string | null;
  /** Pixel de suivi d'ouverture (campagnes d'accueil uniquement). */
  pixelUrl?: string | null;
}

export function esc(s: unknown): string {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Typographie française : espace insécable avant : ; ? ! % € » et après «. */
export function typo(s: string): string {
  return s
    .replace(/[ \t]+([:;?!%€»])/g, " $1")
    .replace(/«[ \t]+/g, "« ")
    .replace(/(\d) (\d{3})\b/g, "$1 $2");
}

/** N'accepte que des liens http(s), mailto et webcal. */
export function safeUrl(u: unknown): string {
  const s = String(u ?? "").trim();
  return /^(https?:|mailto:|webcal:)/i.test(s) ? s : "#";
}

/** Initiale d'un nom (pastille du club) : première lettre, sans « Écurie », « Centre équestre »… */
export function initialOf(name: string): string {
  const words = String(name || "").replace(/[^\p{L}\p{N}' -]/gu, " ").split(/[\s'-]+/).filter(Boolean);
  const skip = /^(écurie|ecurie|écuries|ecuries|centre|équestre|equestre|club|haras|poney|poney-club|ranch|domaine|de|du|des|la|le|les|l|d|et|à|a)$/i;
  const w = words.find((x) => !skip.test(x)) || words[0] || "S";
  return w.charAt(0).toLocaleUpperCase("fr");
}

export const iconUrl = (n: IconName) => `${BRAND.assetsUrl}/icone-${n}@2x.png`;
export const featureIconUrl = (n: FeatureIcon) => `${BRAND.assetsUrl}/ico-${n}.gif`;

const plain = (s: string) => typo(s).replace(/\*\*(.+?)\*\*/g, "$1");

/* ---------- Palette et styles ---------- */
const F = BRAND.fontText;
const FD = BRAND.fontDisplay;
const S = BRAND.saphir;
const TB = `role="presentation" border="0" cellpadding="0" cellspacing="0"`;

/** Pastilles de statut (fond clair). */
const TONE: Record<Tone, { fg: string; bg: string; dot: string }> = {
  info: { fg: S.sap, bg: S.tint2, dot: S.sap },
  ok: { fg: "#0f7a47", bg: "#dcf3e6", dot: "#16a05f" },
  warn: { fg: "#9a5600", bg: "#ffefd2", dot: "#e08a00" },
  bad: { fg: "#b8321f", bg: "#ffe2dc", dot: "#dc4a33" },
};

/* Classes reprises par le mode sombre (Apple Mail, Outlook.com via data-ogsc). */
const ink = (extra = "") => `class="ink${extra ? " " + extra : ""}"`;
const txt = (extra = "") => `class="txt${extra ? " " + extra : ""}"`;
const soft = (extra = "") => `class="soft${extra ? " " + extra : ""}"`;

/** Texte enrichi minimal : **gras**. Le reste est échappé. */
function rich(s: string): string {
  return esc(typo(s)).replace(/\*\*(.+?)\*\*/g, `<strong class="ink" style="color:${S.ink};font-weight:700">$1</strong>`);
}
const P = `margin:0 0 18px 0;font-family:${F};font-size:16px;line-height:26px;color:${S.text};`;
const sp = (h: number) => `<div style="height:${h}px;line-height:${h}px;font-size:0">&nbsp;</div>`;

function pill(text: string, tone: Tone = "info"): string {
  const t = TONE[tone];
  return `<table ${TB} style="display:inline-table"><tr><td class="pill-${tone}" style="padding:5px 12px 5px 10px;border-radius:999px;background:${t.bg};font-family:${F};font-size:12px;line-height:16px;font-weight:700;color:${t.fg};white-space:nowrap"><span style="color:${t.dot}">&#9679;</span>&nbsp; ${esc(typo(text))}</td></tr></table>`;
}

function mono(size: number, bg: string, fg: string, letter: string, cls = ""): string {
  return `<table ${TB}><tr><td ${cls ? `class="${cls}"` : ""} width="${size}" height="${size}" align="center" valign="middle" bgcolor="${bg}" style="width:${size}px;height:${size}px;border-radius:50%;background:${bg};font-family:${FD};font-size:${Math.round(size * 0.44)}px;line-height:${size}px;font-weight:800;color:${fg};text-align:center;mso-line-height-rule:exactly">${esc(letter)}</td></tr></table>`;
}

function button(b: { label: string; url: string; variant?: "primary" | "secondary"; note?: string }): string {
  const url = esc(safeUrl(b.url));
  const label = esc(typo(b.label));
  const sec = b.variant === "secondary";
  const w = Math.min(520, Math.max(200, Math.round(b.label.length * 9.2 + 72)));
  const bg = sec ? "#ffffff" : S.sap;
  const fg = sec ? S.sap : "#ffffff";
  const btn = `<table ${TB} class="btn-full"><tr><td align="center" bgcolor="${bg}" class="${sec ? "btn2" : "btn1"}" style="border-radius:999px;background:${bg};${sec ? `border:1.5px solid ${S.edge};` : ""}">` +
    `<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${url}" style="height:54px;v-text-anchor:middle;width:${w}px" arcsize="50%" ${sec ? `strokecolor="${S.edge}" strokeweight="1.5px"` : 'stroke="f"'} fillcolor="${bg}"><w:anchorlock/><center style="color:${fg};font-family:Segoe UI,Arial,sans-serif;font-size:16px;font-weight:bold">${label}</center></v:roundrect><![endif]-->` +
    `<!--[if !mso]><!--><a href="${url}" target="_blank" style="display:block;padding:17px 34px;font-family:${F};font-size:16px;line-height:20px;font-weight:700;color:${fg};text-decoration:none;border-radius:999px;text-align:center;mso-hide:all">${label}</a><!--<![endif]-->` +
    `</td></tr></table>`;
  if (!b.note) return `<table ${TB} class="btn-full" style="margin:6px 0 ${sec ? 26 : 16}px 0"><tr><td>${btn}</td></tr></table>`;
  return `<table ${TB} width="100%" style="margin:6px 0 22px 0"><tr><td class="stack" valign="middle" width="${w}">${btn}</td>` +
    `<td class="stack btn-note" valign="middle" style="padding-left:18px;font-family:${F};font-size:13px;line-height:19px;color:${S.soft}"><span ${soft()}>${esc(typo(b.note))}</span></td></tr></table>`;
}

/** Lignes libellé / valeur, séparées par des filets. */
function rowsHtml(rows: [string, string][]): string {
  return rows.map(([k, v], i) => {
    const bt = i ? `border-top:1px solid ${S.line};` : "";
    return `<tr><td ${soft("k bd")} style="padding:13px 12px 13px 0;${bt}font-family:${F};font-size:14px;line-height:20px;color:${S.soft};vertical-align:top;width:40%">${esc(typo(k))}</td>` +
      `<td ${ink("bd")} align="right" style="padding:13px 0;${bt}font-family:${F};font-size:15px;line-height:21px;color:${S.ink};font-weight:600;vertical-align:top;text-align:right">${rich(v)}</td></tr>`;
  }).join("");
}

const CONFIRM = /(confirm|reçu|recu|payé|paye|validé|valide|prêt|pret|enregistr|créé|cree|activ)/i;

function headHtml(f: Frame, hero: Extract<Block, { t: "hero" }> | null): string {
  let mark: string;
  if (f.isClub) {
    mark = f.logoUrl
      ? `<table ${TB}><tr><td width="36" height="36" align="center" valign="middle" bgcolor="#ffffff" style="width:36px;height:36px;border-radius:50%;background:#ffffff;text-align:center"><img src="${esc(safeUrl(f.logoUrl))}" width="24" height="24" alt="" style="display:block;margin:0 auto;width:24px;height:24px;border:0;border-radius:4px;object-fit:contain"></td></tr></table>`
      : mono(36, "#ffffff", S.sap, initialOf(f.headerName));
  } else mark = "";
  const top = f.isClub
    ? `<table ${TB} width="100%"><tr><td width="46" valign="middle">${mark}</td><td valign="middle" style="font-family:${F};font-size:15px;line-height:20px;font-weight:700;color:#ffffff">${esc(typo(f.headerName))}</td></tr></table>`
    : `<table ${TB} width="100%"><tr><td valign="middle"><img src="${esc(BRAND.img.logoWhite)}" width="${BRAND.logoWidth}" height="${BRAND.logoHeight}" alt="${esc(BRAND.name)}" style="display:block;width:${BRAND.logoWidth}px;height:${BRAND.logoHeight}px;border:0;outline:none;color:#ffffff;font-family:${FD};font-size:20px;font-weight:800"></td></tr></table>`;
  if (!hero) return top + sp(28);
  const chip = hero.badge
    ? `<table ${TB} style="margin-top:22px"><tr><td style="padding:7px 14px 7px 9px;border-radius:999px;background:${S.sapDeep};font-family:${F};font-size:13px;line-height:18px;font-weight:600;color:#ffffff;white-space:nowrap">` +
      `<span style="display:inline-block;width:18px;height:18px;line-height:18px;border-radius:50%;background:#ffffff;color:${S.sap};text-align:center;font-size:11px;font-weight:800;margin-right:8px;vertical-align:-1px">${CONFIRM.test(hero.badge) ? "&#10003;" : "&#9733;"}</span>${esc(typo(hero.badge))}</td></tr></table>`
    : "";
  return top + `<div class="hd-gap" style="height:60px;line-height:60px;font-size:0">&nbsp;</div>` +
    `<h1 class="hero-title" style="margin:0;font-family:${FD};font-size:46px;line-height:50px;font-weight:800;color:#ffffff;letter-spacing:-1.7px">${esc(typo(hero.title))}</h1>` +
    (hero.text ? `<p class="lead" style="margin:16px 0 0 0;font-family:${F};font-size:17px;line-height:27px;color:${S.onSap};max-width:420px">${esc(typo(hero.text)).replace(/\*\*(.+?)\*\*/g, '<strong style="color:#ffffff;font-weight:700">$1</strong>')}</p>` : "") +
    chip + sp(38);
}

function blockHtml(b: Block): string {
  switch (b.t) {
    case "h":
      return `<h2 ${ink()} style="margin:12px 0 16px 0;font-family:${FD};font-size:23px;line-height:28px;font-weight:800;color:${S.ink};letter-spacing:-0.6px">${rich(b.text)}</h2>`;
    case "p":
      return b.muted
        ? `<p ${soft()} style="${P}color:${S.soft};font-size:14px;line-height:22px;">${rich(b.text)}</p>`
        : `<p ${txt()} style="${P}">${rich(b.text)}</p>`;
    case "button":
      return button(b);
    case "rows":
      return `<table ${TB} width="100%" class="tint" style="margin:4px 0 24px 0;border-radius:18px;background:${S.tint}"><tr><td style="padding:6px 22px"><table ${TB} width="100%">${rowsHtml(b.rows)}</table></td></tr></table>`;
    case "list":
      return `<table ${TB} width="100%" style="margin:0 0 18px 0">` +
        b.items.map((it) => `<tr><td width="22" style="vertical-align:top;padding:2px 0 8px 0;font-family:${F};font-size:16px;line-height:24px;color:${S.sap};font-weight:700">&#8226;</td><td ${txt()} style="padding:2px 0 8px 0;font-family:${F};font-size:16px;line-height:24px;color:${S.text}">${rich(it)}</td></tr>`).join("") +
        `</table>`;
    case "checks":
      return `<table ${TB} width="100%" style="margin:2px 0 22px 0">` +
        b.items.map((it) => `<tr><td width="36" style="vertical-align:top;padding:0 0 12px 0"><table ${TB}><tr><td class="tint2" width="22" height="22" align="center" valign="middle" style="width:22px;height:22px;border-radius:50%;background:${S.tint2};font-family:Arial,sans-serif;font-size:12px;line-height:22px;font-weight:700;color:${S.sap};text-align:center">&#10003;</td></tr></table></td>` +
          `<td ${txt()} style="padding:0 0 12px 0;font-family:${F};font-size:16px;line-height:23px;color:${S.text};vertical-align:top">${rich(it)}</td></tr>`).join("") +
        `</table>`;
    case "steps":
      return `<table ${TB} width="100%" style="margin:4px 0 22px 0">` +
        b.items.map((s, i) => `<tr><td width="48" style="vertical-align:top;padding:0 0 20px 0">${mono(32, S.sap, "#ffffff", String(i + 1))}</td>` +
          `<td style="vertical-align:top;padding:4px 0 20px 0"><p ${ink()} style="margin:0;font-family:${FD};font-size:18px;line-height:24px;font-weight:800;color:${S.ink};letter-spacing:-0.3px">${rich(s.title)}</p>` +
          (s.text ? `<p ${soft()} style="margin:4px 0 0 0;font-family:${F};font-size:15px;line-height:23px;color:${S.soft}">${rich(s.text)}</p>` : "") + `</td></tr>`).join("") +
        `</table>`;
    case "card": {
      const status = b.status ? `<td align="right" valign="top" style="padding-left:10px">${pill(b.status.text, b.status.tone)}</td>` : "";
      const head = (b.kicker ? `<p style="margin:0 0 4px 0;font-family:${F};font-size:13px;line-height:18px;font-weight:600;color:${S.sap}" class="acc">${esc(typo(b.kicker))}</p>` : "") +
        `<p ${ink()} style="margin:0;font-family:${FD};font-size:20px;line-height:25px;font-weight:800;color:${S.ink};letter-spacing:-0.4px">${rich(b.title)}</p>` +
        (b.text ? `<p ${txt()} style="margin:6px 0 0 0;font-family:${F};font-size:14px;line-height:21px;color:${S.text}">${rich(b.text)}</p>` : "");
      const amount = b.amount ? `<p ${ink("amount")} style="margin:14px 0 0 0;font-family:${FD};font-size:44px;line-height:48px;font-weight:800;color:${S.ink};letter-spacing:-1.8px">${esc(typo(b.amount))}</p>` : "";
      const rows = b.rows && b.rows.length ? `<table ${TB} width="100%" style="margin-top:14px;border-top:1px solid ${S.line}" class="bd">${rowsHtml(b.rows)}</table>` : "";
      const link = b.link ? `<p style="margin:10px 0 0 0;font-family:${F};font-size:13px;line-height:18px"><a href="${esc(safeUrl(b.link.url))}" style="color:${S.sap};font-weight:600;text-decoration:none">${esc(typo(b.link.label))}&nbsp;&rarr;</a></p>` : "";
      if (b.date) {
        // Billet : la date à gauche, détachée par un pointillé.
        return `<table ${TB} width="100%" class="bd" style="margin:4px 0 26px 0;border:1px solid ${S.line};border-radius:20px"><tr>` +
          `<td class="dcol tint2" width="96" align="center" valign="middle" bgcolor="${S.tint2}" style="background:${S.tint2};border-radius:19px 0 0 19px;padding:20px 0">` +
          `<p class="acc" style="margin:0;font-family:${F};font-size:12px;line-height:14px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:${S.sap}">${esc(b.date.weekday)}</p>` +
          `<p ${ink("big")} style="margin:4px 0 2px 0;font-family:${FD};font-size:46px;line-height:44px;font-weight:800;color:${S.ink};letter-spacing:-1.6px">${esc(b.date.day)}</p>` +
          `<p class="acc" style="margin:0;font-family:${F};font-size:12px;line-height:14px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:${S.sap}">${esc(b.date.month)}</p></td>` +
          `<td class="bd" valign="middle" style="padding:18px 20px;border-left:1.5px dashed ${S.line}"><table ${TB} width="100%"><tr><td valign="top">${head}</td>${status}</tr></table>${amount}${rows}${link}</td></tr></table>`;
      }
      return `<table ${TB} width="100%" class="bd" style="margin:4px 0 26px 0;border:1px solid ${S.line};border-radius:20px"><tr><td class="card-in" style="padding:20px 22px ${rows ? 8 : 20}px 22px">` +
        `<table ${TB} width="100%"><tr><td valign="top">${head}</td>${status}</tr></table>${amount}${rows}${link}</td></tr></table>`;
    }
    case "badge":
      return `<table ${TB} style="margin:0 0 18px 0"><tr><td>${pill(b.text, b.tone)}</td></tr></table>`;
    case "quote":
      return `<table ${TB} width="100%" style="margin:4px 0 24px 0"><tr><td style="padding:2px 0 2px 20px;border-left:3px solid ${S.sap}">` +
        `<p ${ink()} style="margin:0;font-family:${FD};font-size:20px;line-height:28px;font-weight:800;color:${S.ink};letter-spacing:-0.4px;white-space:pre-line">${esc(typo(b.text))}</p>` +
        (b.by ? `<p ${soft()} style="margin:10px 0 0 0;font-family:${F};font-size:13px;line-height:18px;color:${S.soft}">${esc(typo(b.by))}</p>` : "") +
        `</td></tr></table>`;
    case "note": {
      const t = TONE[b.tone || "info"];
      return `<table ${TB} width="100%" style="margin:0 0 22px 0"><tr><td class="tint" style="padding:16px 18px;border-radius:16px;background:${S.tint}">` +
        `<table ${TB} width="100%"><tr><td width="22" valign="top" style="font-family:Arial,sans-serif;font-size:12px;line-height:23px;color:${t.dot}">&#9679;</td>` +
        `<td ${txt()} valign="top" style="font-family:${F};font-size:15px;line-height:23px;color:${S.text}">${rich(b.text)}</td></tr></table></td></tr></table>`;
    }
    case "code":
      return `<table ${TB} width="100%" style="margin:0 0 22px 0"><tr><td ${ink("tint")} align="center" style="padding:20px 16px;background:${S.tint};border:1.5px dashed ${S.edge};border-radius:16px;font-family:Menlo,Consolas,'Courier New',monospace;font-size:32px;line-height:38px;font-weight:700;letter-spacing:9px;color:${S.ink};text-align:center">${esc(b.text)}</td></tr></table>`;
    case "fallback":
      return `<p ${soft()} style="margin:4px 0 18px 0;font-family:${F};font-size:12px;line-height:18px;color:${S.soft}">${esc(typo("Le bouton ne s'ouvre pas ? Copiez ce lien :"))} <a href="${esc(safeUrl(b.url))}" style="color:${S.sap};word-break:break-all">${esc(b.url)}</a></p>`;
    case "divider":
      return `<table ${TB} width="100%" style="margin:8px 0 24px 0"><tr><td class="bd" style="border-top:1px solid ${S.line};font-size:0;line-height:0">&nbsp;</td></tr></table>`;
    case "hero":
      return blockHtml({ t: "h", text: b.title }) + (b.text ? blockHtml({ t: "p", text: b.text }) : "");
    case "features": {
      const cell = (it: { icon: FeatureIcon; title: string; text: string }, i: number) =>
        `<td class="stack feat" width="50%" valign="top" style="padding:0 ${i % 2 ? 0 : 12}px 24px ${i % 2 ? 12 : 0}px"><table ${TB} width="100%"><tr>` +
        `<td width="68" valign="top"><img src="${esc(featureIconUrl(it.icon))}" width="54" height="54" alt="" style="display:block;width:54px;height:54px;border:0;outline:none;border-radius:50%"></td>` +
        `<td valign="top" style="padding-top:3px"><p ${ink()} style="margin:0;font-family:${FD};font-size:17px;line-height:22px;font-weight:800;color:${S.ink};letter-spacing:-0.3px">${esc(typo(it.title))}</p>` +
        `<p ${soft()} style="margin:4px 0 0 0;font-family:${F};font-size:14px;line-height:21px;color:${S.soft}">${rich(it.text)}</p></td></tr></table></td>`;
      const rows: string[] = [];
      for (let i = 0; i < b.items.length; i += 2) rows.push(`<tr>${cell(b.items[i], 0)}${b.items[i + 1] ? cell(b.items[i + 1], 1) : `<td class="stack" width="50%"></td>`}</tr>`);
      return (b.title ? `<h2 ${ink()} style="margin:18px 0 20px 0;font-family:${FD};font-size:23px;line-height:28px;font-weight:800;color:${S.ink};letter-spacing:-0.6px">${esc(typo(b.title))}</h2>` : "") +
        `<table ${TB} width="100%" style="margin:0 0 8px 0">${rows.join("")}</table>`;
    }
    case "tips":
      return `<table ${TB} width="100%" style="margin:6px 0 28px 0"><tr><td class="tint" style="padding:24px;border-radius:20px;background:${S.tint}">` +
        `<p ${ink()} style="margin:0 0 16px 0;font-family:${FD};font-size:18px;line-height:23px;font-weight:800;color:${S.ink};letter-spacing:-0.3px">${esc(typo(b.title))}</p>` +
        `<table ${TB} width="100%">` + b.items.map((it, i) =>
          `<tr><td width="40" valign="top" style="padding-top:${i ? 14 : 0}px">${mono(26, "#ffffff", S.sap, String(i + 1), "chip-w")}</td>` +
          `<td ${txt()} valign="top" style="padding-top:${i ? 16 : 2}px;font-family:${F};font-size:15px;line-height:23px;color:${S.text}"><strong ${ink()} style="color:${S.ink};font-weight:700">${esc(typo(it.title))}</strong>${it.text ? " " + rich(it.text) : ""}</td></tr>`).join("") +
        `</table></td></tr></table>`;
    case "signoff":
      return `<table ${TB} width="100%" style="margin:10px 0 24px 0"><tr><td width="58" valign="top">${mono(44, S.tint2, S.sap, initialOf(b.name.replace(/^l['’]équipe( de)?\s*/i, "")), "tint2")}</td>` +
        `<td valign="top" style="padding-top:2px">` + (b.text ? `<p ${txt()} style="margin:0 0 6px 0;font-family:${F};font-size:15px;line-height:23px;color:${S.text}">${rich(b.text)}</p>` : "") +
        `<p ${ink()} style="margin:${b.text ? 0 : 10}px 0 0 0;font-family:${F};font-size:14px;line-height:20px;color:${S.ink};font-weight:700">${esc(typo(b.name))}${b.role ? ` <span ${soft()} style="font-weight:400;color:${S.soft}">· ${esc(typo(b.role))}</span>` : ""}</p></td></tr></table>`;
  }
}

function blockText(b: Block): string {
  switch (b.t) {
    case "h": return plain(b.text) + "\n";
    case "p": return plain(b.text) + "\n";
    case "button": return plain(b.label) + " :\n" + b.url + "\n";
    case "rows": return b.rows.map(([k, v]) => `${plain(k)} : ${plain(v)}`).join("\n") + "\n";
    case "list": return b.items.map((i) => "- " + plain(i)).join("\n") + "\n";
    case "checks": return b.items.map((i) => "- " + plain(i)).join("\n") + "\n";
    case "steps": return b.items.map((s, i) => `${i + 1}. ${plain(s.title)}${s.text ? "\n   " + plain(s.text) : ""}`).join("\n") + "\n";
    case "card": return [b.kicker ? plain(b.kicker).toUpperCase() : "", plain(b.title) + (b.status ? ` (${plain(b.status.text)})` : ""), b.text ? plain(b.text) : "",
      b.date ? `${b.date.weekday} ${b.date.day} ${b.date.month}` : "", b.amount ? plain(b.amount) : "",
      ...(b.rows || []).map(([k, v]) => `${plain(k)} : ${plain(v)}`), b.link ? `${plain(b.link.label)} : ${b.link.url}` : ""].filter(Boolean).join("\n") + "\n";
    case "badge": return plain(b.text) + "\n";
    case "quote": return `« ${typo(b.text)} »${b.by ? "\n" + typo(b.by) : ""}\n`;
    case "hero": return plain(b.title).toUpperCase() + "\n" + (b.text ? "\n" + plain(b.text) + "\n" : "");
    case "note": return plain(b.text) + "\n";
    case "code": return b.text + "\n";
    case "fallback": return "";
    case "divider": return "----\n";
    case "features": return (b.title ? plain(b.title) + "\n" : "") + b.items.map((i) => `- ${plain(i.title)} : ${plain(i.text)}`).join("\n") + "\n";
    case "tips": return plain(b.title) + "\n" + b.items.map((i, n) => `${n + 1}. ${plain(i.title)}${i.text ? " " + plain(i.text) : ""}`).join("\n") + "\n";
    case "signoff": return (b.text ? plain(b.text) + "\n" : "") + plain(b.name) + (b.role ? ", " + plain(b.role) : "") + "\n";
  }
}

/** Le premier bloc devient l'en-tête : un `hero`, ou à défaut un `h` promu. */
function splitHero(blocks: Block[]): { hero: Extract<Block, { t: "hero" }> | null; rest: Block[] } {
  const [first, ...rest] = blocks;
  if (first?.t === "hero") return { hero: first, rest };
  if (first?.t === "h") return { hero: { t: "hero", title: first.text }, rest };
  return { hero: null, rest: blocks };
}

function footerHtml(f: Frame): string {
  const lines = f.footer.filter(Boolean);
  const link = (href: string, label: string) => `<a href="${esc(href)}" class="soft" style="color:${S.soft};text-decoration:underline">${esc(label)}</a>`;
  const who = lines.length
    ? `<strong ${ink()} style="color:${S.ink}">${esc(typo(lines[0]))}</strong>${lines.slice(1).map((l) => "<br>" + esc(typo(l))).join("")}`
    : `<strong ${ink()} style="color:${S.ink}">${esc(BRAND.name)}</strong><br>${esc(BRAND.tagline)}`;
  const card = `<tr><td class="px foot" bgcolor="${S.foot}" style="background:${S.foot};border-radius:0 0 28px 28px;padding:24px 70px 26px 70px">` +
    `<table ${TB} width="100%"><tr><td ${soft()} valign="top" style="font-family:${F};font-size:12px;line-height:19px;color:${S.soft}">${who}</td>` +
    `<td valign="top" align="right" style="padding-left:12px"><a href="${esc(BRAND.site)}" style="text-decoration:none"><img src="${esc(BRAND.img.logoSapphire)}" width="52" height="22" alt="${esc(BRAND.name)}" style="display:block;width:52px;height:22px;border:0;color:${S.sap};font-family:${FD};font-size:15px;font-weight:800"></a></td></tr></table></td></tr>`;
  const links: string[] = [];
  if (f.isClub) links.push(`Envoyé avec ${link(BRAND.site, BRAND.name)}`);
  else links.push(link(BRAND.site, "stablapp.fr"), link("mailto:" + BRAND.supportEmail, "Aide"), link(BRAND.site + "/#mentions", "Mentions légales"));
  if (f.unsubscribeUrl) {
    if (f.preferencesUrl) links.push(link(safeUrl(f.preferencesUrl), "Gérer mes notifications"));
    links.push(link(safeUrl(f.unsubscribeUrl), f.unsubscribeLabel || "Ne plus recevoir ce type d'e-mail"));
  }
  const under = `<tr><td align="center" ${soft()} style="padding:18px 24px 0 24px;font-family:${F};font-size:11px;line-height:18px;color:${S.soft}">${links.join(" &nbsp;·&nbsp; ")}` +
    // Mention légale : seulement sur les e-mails de Stabl (correspondance de l'entreprise), jamais sur ceux d'un club.
    (f.isClub ? "" : `<br>${esc(BRAND.legal)}`) + `</td></tr>`;
  return card + under;
}

export function renderHtml(f: Frame): string {
  const { hero, rest } = splitHero(f.blocks);
  const wm = esc(BRAND.img.silhouetteHero);
  return `<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${esc(typo(f.subject))}</title>
<!--[if !mso]><!--><link href="${esc(BRAND.fontsHref)}" rel="stylesheet"><!--<![endif]-->
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><style>body,table,td,p,a,h1,h2,span{font-family:'Segoe UI',Arial,sans-serif!important}</style><![endif]-->
<style>
:root{color-scheme:light dark;supported-color-schemes:light dark}
body{margin:0;padding:0;width:100%!important;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;background:${S.page}}
table{border-collapse:separate;mso-table-lspace:0;mso-table-rspace:0}
img{-ms-interpolation-mode:bicubic}
a{color:${S.sap}}
@media screen and (max-width:620px){
.container{width:100%!important}.px{padding-left:22px!important;padding-right:22px!important}.outer{padding:0!important}.inner{padding-left:0!important;padding-right:0!important}
.top,.foot{border-radius:0!important}.hd{background-size:230px auto!important;background-position:right -30px top 70px!important}.hd-gap{height:44px!important;line-height:44px!important}
.hero-title{font-size:38px!important;line-height:42px!important;letter-spacing:-1.3px!important}.lead{font-size:16px!important;line-height:25px!important}
.btn-full{width:100%!important}.stack{display:block!important;width:100%!important}.btn-note{padding:12px 0 0 0!important;text-align:center!important}
.feat{padding:0 0 20px 0!important}.amount{font-size:38px!important;line-height:42px!important}.big{font-size:40px!important}.dcol{width:80px!important}
.card-in{padding-left:18px!important;padding-right:18px!important}.k{width:44%!important}
}
@media (prefers-color-scheme:dark){
body,.page{background:${S.dark.page}!important}.card{background:${S.dark.card}!important}
.ink{color:${S.dark.ink}!important}.txt{color:${S.dark.text}!important}.soft{color:${S.dark.soft}!important}.acc{color:${S.dark.acc}!important}
.tint{background:${S.dark.tint}!important}.tint2{background:${S.dark.tint2}!important;color:${S.dark.acc}!important}.foot{background:${S.dark.foot}!important}
.bd{border-color:${S.dark.line}!important}.btn2{background:${S.dark.card}!important}.chip-w{background:${S.dark.card}!important;color:${S.dark.acc}!important}
}
[data-ogsc] .ink{color:${S.dark.ink}!important}[data-ogsc] .txt{color:${S.dark.text}!important}[data-ogsc] .soft{color:${S.dark.soft}!important}
[data-ogsb] .card{background:${S.dark.card}!important}[data-ogsb] .tint{background:${S.dark.tint}!important}[data-ogsb] .foot{background:${S.dark.foot}!important}
</style>
</head>
<body class="page" style="margin:0;padding:0;background:${S.page}">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${S.page};opacity:0">${esc(typo(f.preheader))}${"&#8204;&nbsp;".repeat(40)}</div>
<table ${TB} width="100%" bgcolor="${S.page}" class="page" style="background:${S.page}">
<tr><td align="center" class="outer" style="padding:32px 12px 36px 12px">
<!--[if mso]><table role="presentation" width="600" border="0" cellpadding="0" cellspacing="0" align="center"><tr><td><![endif]-->
<table ${TB} width="600" class="container" style="width:600px;max-width:600px">
<tr><td class="px hd top" bgcolor="${S.sap}" background="${wm}" style="background-color:${S.sap};background-image:url('${wm}');background-repeat:no-repeat;background-position:right -50px top 50px;background-size:320px auto;border-radius:28px 28px 0 0;padding:30px 44px 0 44px">
${headHtml(f, hero)}
<table ${TB} width="100%"><tr><td class="card" bgcolor="#ffffff" style="background:#ffffff;border-radius:22px 22px 0 0;height:26px;line-height:26px;font-size:0">&nbsp;</td></tr></table>
</td></tr>
<tr><td class="px card" bgcolor="#ffffff" style="background:#ffffff;padding:0 44px">
<table ${TB} width="100%"><tr><td class="inner" style="padding:0 26px 22px 26px">
${rest.map(blockHtml).join("\n")}
</td></tr></table>
</td></tr>
${footerHtml(f)}
</table>
<!--[if mso]></td></tr></table><![endif]-->
${f.pixelUrl ? `<img src="${esc(safeUrl(f.pixelUrl))}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0">` : ""}
</td></tr>
</table>
</body>
</html>`;
}

export function renderText(f: Frame): string {
  const body = f.blocks.map(blockText).filter(Boolean).join("\n");
  const foot = f.footer.filter(Boolean).map(plain).join("\n");
  const unsub = f.unsubscribeUrl ? `\n${f.unsubscribeLabel || "Ne plus recevoir ce type d'e-mail"} :\n${f.unsubscribeUrl}\n` : "";
  const sig = f.isClub ? `Envoyé avec ${BRAND.name}, ${BRAND.site}` : `${BRAND.name}, ${BRAND.tagline.toLowerCase()}.\n${BRAND.site}\n${BRAND.legal}`;
  return `${body}\n--\n${foot ? foot + "\n\n" : ""}${sig}\n${unsub}`.replace(/\n{3,}/g, "\n\n");
}
