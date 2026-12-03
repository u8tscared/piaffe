/*
 * Web Push standard, sans service payant ni bibliothèque Node : uniquement WebCrypto (runtime Workers).
 *   - chiffrement du message : RFC 8291 (« aes128gcm », RFC 8188), un seul bloc ;
 *   - identification du serveur : VAPID, RFC 8292 (jeton JWT signé en ES256).
 * Les clés VAPID sont au format habituel de web-push : clé publique = point P-256 non compressé (65 octets),
 * clé privée = scalaire d (32 octets), toutes deux en base64url. Voir scripts/vapid-keys.mjs.
 */
import { b64url, b64urlDecode } from "../lib/crypto";

const enc = new TextEncoder();

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
async function hmac(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, data));
}
/** HKDF-SHA256 en une seule étape d'expansion (longueur ≤ 32), comme le décrit RFC 8291. */
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, len: number): Promise<Uint8Array> {
  const prk = await hmac(salt, ikm);
  return (await hmac(prk, concat(info, new Uint8Array([1])))).slice(0, len);
}

/** Clé publique P-256 brute (65 octets, 0x04‖x‖y) → JWK. */
function pubJwk(raw: Uint8Array): JsonWebKey {
  if (raw.length !== 65 || raw[0] !== 4) throw new Error("Clé publique P-256 invalide");
  return { kty: "EC", crv: "P-256", x: b64url(raw.slice(1, 33)), y: b64url(raw.slice(33, 65)), ext: true };
}
export function importPublicEcdh(raw: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey("jwk", pubJwk(raw), { name: "ECDH", namedCurve: "P-256" }, true, []);
}
/** Clé privée (d en base64url) et sa clé publique brute → CryptoKey. */
export function importPrivate(d: string, pubRaw: Uint8Array, alg: "ECDH" | "ECDSA"): Promise<CryptoKey> {
  const jwk = { ...pubJwk(pubRaw), d };
  return crypto.subtle.importKey("jwk", jwk, alg === "ECDH" ? { name: "ECDH", namedCurve: "P-256" } : { name: "ECDSA", namedCurve: "P-256" },
    false, alg === "ECDH" ? ["deriveBits"] : ["sign"]);
}

export interface Subscription { endpoint: string; p256dh: string; auth: string }

/**
 * Chiffre un message pour un abonnement (RFC 8291). `fixed` ne sert qu'aux tests (vecteur de l'annexe A) :
 * en production, la paire de clés éphémère et le sel sont tirés au hasard à chaque message.
 */
export async function encryptPayload(sub: { p256dh: string; auth: string }, plaintext: Uint8Array,
  fixed?: { asPrivate: CryptoKey; asPublic: Uint8Array; salt: Uint8Array }, recordSize = 4096): Promise<Uint8Array> {
  const uaPublic = b64urlDecode(sub.p256dh);
  const authSecret = b64urlDecode(sub.auth);
  if (uaPublic.length !== 65 || authSecret.length !== 16) throw new Error("Clés d'abonnement invalides");
  let asPrivate: CryptoKey, asPublic: Uint8Array;
  if (fixed) { asPrivate = fixed.asPrivate; asPublic = fixed.asPublic; }
  else {
    const kp = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
    asPrivate = kp.privateKey;
    asPublic = new Uint8Array((await crypto.subtle.exportKey("raw", kp.publicKey)) as ArrayBuffer);
  }
  const salt = fixed ? fixed.salt : crypto.getRandomValues(new Uint8Array(16));
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await importPublicEcdh(uaPublic) } as any, asPrivate, 256));
  const ikm = await hkdf(authSecret, ecdh, concat(enc.encode("WebPush: info\0"), uaPublic, asPublic), 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  if (plaintext.length + 1 + 16 > recordSize - 86) throw new Error("Message trop long pour une notification");
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const padded = concat(plaintext, new Uint8Array([2])); // délimiteur du dernier bloc, sans bourrage
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, padded));
  const header = new Uint8Array(21);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, recordSize);
  header[20] = asPublic.length;
  return concat(header, asPublic, ct);
}

/** Déchiffrement côté navigateur (utilisé par les tests pour vérifier l'aller-retour). */
export async function decryptPayload(body: Uint8Array, uaPrivate: CryptoKey, uaPublic: Uint8Array, authSecret: Uint8Array): Promise<Uint8Array> {
  const salt = body.slice(0, 16);
  const idlen = body[20];
  const asPublic = body.slice(21, 21 + idlen);
  const ct = body.slice(21 + idlen);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await importPublicEcdh(asPublic) } as any, uaPrivate, 256));
  const ikm = await hkdf(authSecret, ecdh, concat(enc.encode("WebPush: info\0"), uaPublic, asPublic), 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]);
  const pt = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, key, ct));
  let end = pt.length - 1;
  while (end >= 0 && pt[end] === 0) end--;
  if (pt[end] !== 2) throw new Error("Délimiteur absent");
  return pt.slice(0, end);
}

export interface Vapid { publicKey: string; privateKey: string; subject: string }

/** Jeton VAPID (JWT ES256) pour l'origine du service de push. Gardé en mémoire 11 h (valable 12 h). */
const jwtCache = new Map<string, { token: string; until: number }>();
export async function vapidJwt(v: Vapid, audience: string, now = Date.now()): Promise<string> {
  const ck = v.publicKey + "|" + audience;
  const hit = jwtCache.get(ck);
  if (hit && hit.until > now) return hit.token;
  const header = b64url(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64url(enc.encode(JSON.stringify({ aud: audience, exp: Math.floor(now / 1000) + 12 * 3600, sub: v.subject })));
  const key = await importPrivate(v.privateKey, b64urlDecode(v.publicKey), "ECDSA");
  // WebCrypto renvoie déjà la signature au format JWS (r‖s, 64 octets)
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(header + "." + claims)));
  const token = header + "." + claims + "." + b64url(sig);
  jwtCache.set(ck, { token, until: now + 11 * 3600 * 1000 });
  return token;
}

export function vapidFromEnv(env: { VAPID_PUBLIC_KEY?: string; VAPID_PRIVATE_KEY?: string; VAPID_SUBJECT?: string; APP_URL?: string }, stored?: { pub: string; priv: string } | null): Vapid | null {
  let pub = (env.VAPID_PUBLIC_KEY || "").trim(), priv = (env.VAPID_PRIVATE_KEY || "").trim();
  if ((!pub || !priv) && stored) { pub = stored.pub; priv = stored.priv; }
  if (!pub || !priv) return null;
  let subject = (env.VAPID_SUBJECT || "").trim();
  if (!subject) subject = /^https:/.test(env.APP_URL || "") ? env.APP_URL! : "mailto:contact@stablapp.fr";
  return { publicKey: pub, privateKey: priv, subject };
}

/** Prépare la requête HTTP vers le service de push (Google, Mozilla, Apple…). */
export async function buildPushRequest(sub: Subscription, payload: unknown, v: Vapid, o: { ttl?: number; urgency?: "very-low" | "low" | "normal" | "high"; topic?: string } = {}): Promise<Request> {
  const url = new URL(sub.endpoint);
  const body = await encryptPayload(sub, enc.encode(JSON.stringify(payload)));
  const jwt = await vapidJwt(v, url.origin);
  const h: Record<string, string> = {
    authorization: `vapid t=${jwt}, k=${v.publicKey}`,
    "content-encoding": "aes128gcm",
    "content-type": "application/octet-stream",
    ttl: String(Math.max(0, Math.floor(o.ttl ?? 3600))),
    urgency: o.urgency || "high",
  };
  if (o.topic) h.topic = o.topic.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32);
  return new Request(sub.endpoint, { method: "POST", headers: h, body });
}

/** Nouvelle paire de clés VAPID (P-256) : publique = point non compressé, privée = « d », en base64url. */
export async function generateVapidKeys(): Promise<{ pub: string; priv: string }> {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]) as CryptoKeyPair;
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey) as ArrayBuffer);
  const jwk = await crypto.subtle.exportKey("jwk", kp.privateKey) as JsonWebKey;
  return { pub: b64url(raw), priv: String(jwk.d) };
}
