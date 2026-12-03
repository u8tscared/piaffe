import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { env, call, seed } from "./helpers";
import { b64url, b64urlDecode } from "../src/lib/crypto";
import { encryptPayload, decryptPayload, importPrivate, vapidJwt, buildPushRequest, vapidFromEnv } from "../src/push/webpush";
import { setFetch, sendDueReminders, cron, deviceLabel } from "../src/push/routes";
import { vapidFor, resetVapidCache } from "../src/push/vapid-store";

/* RFC 8291, annexe A */
const V = {
  plaintext: "When I grow up, I want to be a watermelon",
  asPrivate: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw",
  asPublic: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8",
  uaPrivate: "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94",
  uaPublic: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
  auth: "BTBZMqHH6r4Tts7J_aSIgg",
  salt: "DGv6ra1nlYgDCS1FRnbzlw",
  message: "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
};
const enc = new TextEncoder(), dec = new TextDecoder();

describe("chiffrement Web Push (RFC 8291)", () => {
  it("reproduit exactement le vecteur de l'annexe A", async () => {
    const asPrivate = await importPrivate(V.asPrivate, b64urlDecode(V.asPublic), "ECDH");
    const out = await encryptPayload({ p256dh: V.uaPublic, auth: V.auth }, enc.encode(V.plaintext),
      { asPrivate, asPublic: b64urlDecode(V.asPublic), salt: b64urlDecode(V.salt) });
    expect(b64url(out)).toBe(V.message);
  });
  it("déchiffre le message de la RFC avec la clé du navigateur", async () => {
    const uaPriv = await importPrivate(V.uaPrivate, b64urlDecode(V.uaPublic), "ECDH");
    const pt = await decryptPayload(b64urlDecode(V.message), uaPriv, b64urlDecode(V.uaPublic), b64urlDecode(V.auth));
    expect(dec.decode(pt)).toBe(V.plaintext);
  });
  it("aller-retour avec clés éphémères aléatoires (deux envois différents)", async () => {
    const uaPriv = await importPrivate(V.uaPrivate, b64urlDecode(V.uaPublic), "ECDH");
    const msg = JSON.stringify({ title: "Rentrer Caramel au box", body: "16 h 30 · écurie principale" });
    const a = await encryptPayload({ p256dh: V.uaPublic, auth: V.auth }, enc.encode(msg));
    const b = await encryptPayload({ p256dh: V.uaPublic, auth: V.auth }, enc.encode(msg));
    expect(b64url(a)).not.toBe(b64url(b));
    expect(new DataView(a.buffer).getUint32(16)).toBe(4096);
    expect(a[20]).toBe(65);
    expect(dec.decode(await decryptPayload(a, uaPriv, b64urlDecode(V.uaPublic), b64urlDecode(V.auth)))).toBe(msg);
  });
  it("refuse des clés d'abonnement invalides et un message trop long", async () => {
    await expect(encryptPayload({ p256dh: "AAAA", auth: V.auth }, enc.encode("x"))).rejects.toThrow();
    await expect(encryptPayload({ p256dh: V.uaPublic, auth: V.auth }, new Uint8Array(5000))).rejects.toThrow();
  });
});

describe("VAPID (RFC 8292)", () => {
  const vapid = { publicKey: V.asPublic, privateKey: V.asPrivate, subject: "mailto:test@stablapp.fr" };
  it("jeton JWT ES256 bien formé et signature valide", async () => {
    const now = Date.UTC(2026, 11, 1, 15, 0, 0);
    const jwt = await vapidJwt(vapid, "https://fcm.googleapis.com", now);
    const [h, p, s] = jwt.split(".");
    expect(JSON.parse(dec.decode(b64urlDecode(h)))).toEqual({ typ: "JWT", alg: "ES256" });
    const claims = JSON.parse(dec.decode(b64urlDecode(p)));
    expect(claims).toEqual({ aud: "https://fcm.googleapis.com", exp: Math.floor(now / 1000) + 12 * 3600, sub: "mailto:test@stablapp.fr" });
    expect(b64urlDecode(s).length).toBe(64);
    const pubRaw = b64urlDecode(V.asPublic);
    const pub = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: b64url(pubRaw.slice(1, 33)), y: b64url(pubRaw.slice(33)) }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    expect(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub, b64urlDecode(s), enc.encode(h + "." + p))).toBe(true);
  });
  it("requête de push : en-têtes VAPID, aes128gcm, TTL, urgence", async () => {
    const r = await buildPushRequest({ endpoint: "https://web.push.apple.com/QGuQyavXut", p256dh: V.uaPublic, auth: V.auth }, { title: "x" }, vapid, { ttl: 120 });
    expect(r.method).toBe("POST");
    expect(r.headers.get("authorization")).toMatch(new RegExp("^vapid t=[\\w-]+\\.[\\w-]+\\.[\\w-]+, k=" + V.asPublic + "$"));
    const claims = JSON.parse(dec.decode(b64urlDecode(r.headers.get("authorization")!.split(".")[1])));
    expect(claims.aud).toBe("https://web.push.apple.com");
    expect(r.headers.get("content-encoding")).toBe("aes128gcm");
    expect(r.headers.get("ttl")).toBe("120");
    expect(r.headers.get("urgency")).toBe("high");
  });
  it("sans clés, les notifications sont désactivées ; sujet par défaut", () => {
    expect(vapidFromEnv({})).toBeNull();
    expect(vapidFromEnv({ VAPID_PUBLIC_KEY: "a", VAPID_PRIVATE_KEY: "b", APP_URL: "https://app.stablapp.fr" })!.subject).toBe("https://app.stablapp.fr");
  });
  it("nom d'appareil lisible", () => {
    expect(deviceLabel("Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit Version/17.4 Mobile/15E148 Safari/604.1")).toBe("iPhone");
    expect(deviceLabel("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36")).toBe("Android · Chrome");
  });
});

/* ---------- Routes et envoi ---------- */
type Sent = { url: string; headers: Headers; body: Uint8Array };
let sent: Sent[] = [];
let reply: (url: string) => number = () => 201;
beforeEach(() => {
  sent = [];
  reply = () => 201;
  setFetch(async (r: Request) => { sent.push({ url: r.url, headers: r.headers, body: new Uint8Array(await r.arrayBuffer()) }); return new Response(null, { status: reply(r.url) }); });
});
afterEach(() => setFetch(null));

let n = 0;
const sub = (host = "fcm.googleapis.com") => ({ endpoint: `https://${host}/fcm/send/dev${++n}-${Math.random().toString(36).slice(2)}`, keys: { p256dh: V.uaPublic, auth: V.auth } });
const inMin = (m: number) => new Date(Date.now() + m * 60e3).toISOString();

describe("routes /api/push et /api/reminders", () => {
  it("clé publique, abonnement idempotent, liste et désabonnement", async () => {
    const s = await seed("staff");
    const k = await (await call("/api/push/key", { token: s.token })).json() as any;
    expect(k).toEqual({ enabled: true, key: V.asPublic });
    expect((await call("/api/push/key")).status).toBe(401);
    const d = sub();
    const r1 = await call("/api/push/subscriptions", { method: "POST", token: s.token, json: { ...d, ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X)" } });
    expect(r1.status).toBe(201);
    expect((await r1.json() as any).ua).toBe("iPhone");
    expect((await call("/api/push/subscriptions", { method: "POST", token: s.token, json: d })).status).toBe(200);
    const list = await (await call("/api/push/subscriptions", { token: s.token })).json() as any;
    expect(list.devices.length).toBe(1);
    const del = await call("/api/push/subscriptions", { method: "DELETE", token: s.token, json: { endpoint: d.endpoint } });
    expect((await del.json() as any).removed).toBe(1);
  });
  it("refuse une adresse ou des clés invalides, et la clé d'API", async () => {
    const s = await seed("staff");
    expect((await call("/api/push/subscriptions", { method: "POST", token: s.token, json: { endpoint: "http://exemple.fr/x", keys: sub().keys } })).status).toBe(400);
    expect((await call("/api/push/subscriptions", { method: "POST", token: s.token, json: { endpoint: sub().endpoint, keys: { p256dh: "abc", auth: V.auth } } })).status).toBe(400);
  });
  it("envoi de test sur mes appareils", async () => {
    const s = await seed("staff");
    expect((await call("/api/push/test", { method: "POST", token: s.token })).status).toBe(409);
    await call("/api/push/subscriptions", { method: "POST", token: s.token, json: sub() });
    const r = await (await call("/api/push/test", { method: "POST", token: s.token })).json() as any;
    expect(r).toMatchObject({ ok: true, sent: 1, devices: 1 });
    expect(sent.length).toBe(1);
  });
  it("employé : rappels pour lui seulement ; gérant : pour l'équipe (compte ou fiche)", async () => {
    const boss = await seed("manager");
    const emp = await seed("staff", { clubId: boss.clubId, personRef: "s05" });
    const other = await seed("staff", { clubId: boss.clubId, personRef: "s06" });
    const adh = await seed("member", { clubId: boss.clubId, personRef: "m01" });
    const mine = await call("/api/reminders", { method: "POST", token: emp.token, json: { title: "Rentrer Caramel au box", body: "16 h 30", at: inMin(30) } });
    expect(mine.status).toBe(201);
    expect((await mine.json() as any).reminder).toMatchObject({ user_id: emp.userId, status: "pending", title: "Rentrer Caramel au box" });
    expect((await call("/api/reminders", { method: "POST", token: emp.token, json: { title: "x", at: inMin(30), user: "s06" } })).status).toBe(403);
    expect((await call("/api/reminders", { method: "POST", token: emp.token, json: { title: "x", at: inMin(30), user: "s05" } })).status).toBe(201);
    const forOther = await call("/api/reminders", { method: "POST", token: boss.token, json: { title: "Herser la carrière", at: inMin(60), user: "s06", url: "/#emp-jour" } });
    expect(forOther.status).toBe(201);
    expect((await forOther.json() as any).reminder.user_id).toBe(other.userId);
    expect((await call("/api/reminders", { method: "POST", token: boss.token, json: { title: "x", at: inMin(60), user: other.userId } })).status).toBe(201);
    expect((await call("/api/reminders", { method: "POST", token: boss.token, json: { title: "x", at: inMin(60), user: "s99" } })).status).toBe(404);
    expect((await call("/api/reminders", { method: "POST", token: boss.token, json: { title: "x", at: inMin(60), user: "m01" } })).status).toBe(403);
    expect((await call("/api/reminders", { method: "POST", token: adh.token, json: { title: "x", at: inMin(60) } })).status).toBe(403);
    /* autre club : la fiche s05 n'y existe pas */
    const ailleurs = await seed("manager");
    expect((await call("/api/reminders", { method: "POST", token: ailleurs.token, json: { title: "x", at: inMin(60), user: "s05" } })).status).toBe(404);
    expect((await (await call("/api/reminders", { token: ailleurs.token })).json() as any).reminders.length).toBe(0);
    /* listes */
    const empList = await (await call("/api/reminders", { token: emp.token })).json() as any;
    expect(empList.reminders.every((r: any) => r.user_id === emp.userId)).toBe(true);
    const all = await (await call("/api/reminders", { token: boss.token })).json() as any;
    expect(all.reminders.length).toBe(4);
    const onlyOther = await (await call("/api/reminders?user=s06", { token: boss.token })).json() as any;
    expect(onlyOther.reminders.length).toBe(2);
  });
  it("valide l'heure, le titre et l'écran", async () => {
    const s = await seed("staff");
    const bad = async (json: any) => (await call("/api/reminders", { method: "POST", token: s.token, json })).status;
    expect(await bad({ title: "x" })).toBe(400);
    expect(await bad({ title: "x", at: "2026-12-01T16:30:00" })).toBe(400); // sans fuseau
    expect(await bad({ title: "x", at: inMin(-60) })).toBe(400);
    expect(await bad({ title: "x", at: inMin(60 * 24 * 500) })).toBe(400);
    expect(await bad({ at: inMin(5) })).toBe(400);
    expect(await bad({ title: "x", at: inMin(5), url: "https://ailleurs.fr" })).toBe(400);
  });
  it("même fiche (source) : le rappel en attente est remplacé, puis annulé", async () => {
    const s = await seed("staff");
    const a = await (await call("/api/reminders", { method: "POST", token: s.token, json: { title: "Vermifuger Bijou", at: inMin(30), source: "t4" } })).json() as any;
    const b = await (await call("/api/reminders", { method: "POST", token: s.token, json: { title: "Vermifuger Bijou", at: inMin(45), source: "t4" } })).json() as any;
    expect(b.replaced).toBe(true);
    expect(b.reminder.id).toBe(a.reminder.id);
    expect(Date.parse(b.reminder.at)).toBeGreaterThan(Date.parse(a.reminder.at));
    const c = await (await call("/api/reminders?source=t4", { method: "DELETE", token: s.token })).json() as any;
    expect(c.cancelled).toBe(1);
    const x = await (await call("/api/reminders", { method: "POST", token: s.token, json: { title: "y", at: inMin(30) } })).json() as any;
    expect((await (await call("/api/reminders/" + x.reminder.id, { method: "DELETE", token: s.token })).json() as any).status).toBe("cancelled");
    const other = await seed("staff", { clubId: s.clubId });
    const y = await (await call("/api/reminders", { method: "POST", token: s.token, json: { title: "z", at: inMin(30) } })).json() as any;
    expect((await call("/api/reminders/" + y.reminder.id, { method: "DELETE", token: other.token })).status).toBe(403);
  });
});

describe("tâche planifiée : envoi des rappels dus", () => {
  async function insert(clubId: string, userId: string, fireAt: string, title = "Rappel") {
    const id = "rmd_t" + Math.random().toString(36).slice(2, 12);
    await env.DB.prepare("INSERT INTO reminders (id, club_id, user_id, title, body, url, fire_at) VALUES (?,?,?,?,?,?,?)").bind(id, clubId, userId, title, "16 h 30", "/#emp-jour", fireAt).run();
    return id;
  }
  const status = async (id: string) => (await env.DB.prepare("SELECT status FROM reminders WHERE id = ?").bind(id).first<any>()).status;

  it("n'envoie que les rappels arrivés à échéance, une seule fois, et le message se déchiffre", async () => {
    await env.DB.prepare("UPDATE reminders SET status = 'cancelled' WHERE status = 'pending'").run();
    const s = await seed("staff");
    await call("/api/push/subscriptions", { method: "POST", token: s.token, json: sub("web.push.apple.com") });
    const due = await insert(s.clubId, s.userId, inMin(-1), "Rentrer Caramel au box");
    const later = await insert(s.clubId, s.userId, inMin(20));
    const tooOld = await insert(s.clubId, s.userId, inMin(-180));
    const r = await sendDueReminders(env);
    expect(r.reminders).toBe(1);
    expect(r.sent).toBe(1);
    expect(sent.length).toBe(1);
    expect(sent[0].url).toMatch(/^https:\/\/web\.push\.apple\.com\//);
    expect(await status(due)).toBe("sent");
    expect(await status(later)).toBe("pending");
    expect(await status(tooOld)).toBe("expired");
    const uaPriv = await importPrivate(V.uaPrivate, b64urlDecode(V.uaPublic), "ECDH");
    const payload = JSON.parse(dec.decode(await decryptPayload(sent[0].body, uaPriv, b64urlDecode(V.uaPublic), b64urlDecode(V.auth))));
    expect(payload).toMatchObject({ title: "Rentrer Caramel au box", body: "16 h 30", url: "/#emp-jour", id: due });
    /* deuxième passage : rien de plus */
    await cron(env, "* * * * *");
    expect(sent.length).toBe(1);
  });
  it("abonnement mort (410) supprimé ; sans appareil : no_device ; 5xx : nouvel essai", async () => {
    await env.DB.prepare("UPDATE reminders SET status = 'cancelled' WHERE status = 'pending'").run();
    const s = await seed("staff");
    const dead = sub("updates.push.services.mozilla.com");
    await call("/api/push/subscriptions", { method: "POST", token: s.token, json: dead });
    reply = () => 410;
    const a = await insert(s.clubId, s.userId, inMin(-1));
    await sendDueReminders(env);
    expect(await status(a)).toBe("no_device");
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM push_subscriptions WHERE endpoint = ?").bind(dead.endpoint).first<any>()).toEqual({ n: 0 });
    const b = await insert(s.clubId, s.userId, inMin(-1));
    await sendDueReminders(env);
    expect(await status(b)).toBe("no_device");

    await call("/api/push/subscriptions", { method: "POST", token: s.token, json: sub() });
    reply = () => 503;
    const c = await insert(s.clubId, s.userId, inMin(-1));
    await sendDueReminders(env);
    expect(await status(c)).toBe("pending");
    reply = () => 201;
    await sendDueReminders(env);
    expect(await status(c)).toBe("sent");
  });
  it("respecte le budget d'envois par passage", async () => {
    await env.DB.prepare("UPDATE reminders SET status = 'cancelled' WHERE status = 'pending'").run();
    const s = await seed("staff");
    await call("/api/push/subscriptions", { method: "POST", token: s.token, json: sub() });
    const ids = [];
    for (let i = 0; i < 5; i++) ids.push(await insert(s.clubId, s.userId, inMin(-1 - i)));
    const r = await sendDueReminders({ ...env, PUSH_MAX_PER_RUN: "3" });
    expect(r.sent).toBe(3);
    const r2 = await sendDueReminders({ ...env, PUSH_MAX_PER_RUN: "3" });
    expect(r2.sent).toBe(2);
    for (const id of ids) expect(await status(id)).toBe("sent");
  });
  it("sans clés VAPID dans Cloudflare : l'appli crée sa paire une fois, la garde, et envoie", async () => {
    resetVapidCache();
    await env.DB.prepare("DELETE FROM server_secrets WHERE name LIKE 'vapid_%'").run();
    await env.DB.prepare("UPDATE reminders SET status = 'cancelled' WHERE status = 'pending'").run();
    const s = await seed("staff");
    const bare = { ...env, VAPID_PUBLIC_KEY: "", VAPID_PRIVATE_KEY: "" };
    const v1 = await vapidFor(bare as any);
    expect(v1).not.toBeNull();
    expect(b64urlDecode(v1!.publicKey).length).toBe(65);
    resetVapidCache();
    const v2 = await vapidFor(bare as any);
    expect(v2!.publicKey).toBe(v1!.publicKey);
    expect(v2!.privateKey).toBe(v1!.privateKey);
    /* la paire signe un jeton valable */
    const jwt = await vapidJwt(v1!, "https://fcm.googleapis.com");
    expect(jwt.split(".").length).toBe(3);
    const a = await insert(s.clubId, s.userId, inMin(-1));
    await call("/api/push/subscriptions", { method: "POST", token: s.token, json: sub() });
    await sendDueReminders(bare as any);
    expect(sent.length).toBe(1);
    expect(await status(a)).toBe("sent");
    resetVapidCache();
  });
});
