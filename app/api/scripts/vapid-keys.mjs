#!/usr/bin/env node
/* Crée la paire de clés VAPID des notifications sur téléphone (Web Push). À faire UNE seule fois :
   changer de clés désabonne tous les appareils (chacun devra réactiver les notifications).

     cd app/api && node scripts/vapid-keys.mjs            affiche les clés et les commandes à lancer
     cd app/api && node scripts/vapid-keys.mjs --put      les enregistre directement avec wrangler secret put

   Clé publique : point P-256 non compressé (65 octets), clé privée : scalaire d (32 octets), en base64url
   (même format que la bibliothèque web-push). */
import { webcrypto as crypto } from "node:crypto";
import { execFileSync } from "node:child_process";

const b64url = (b) => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const pub = b64url(new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey)));
const priv = (await crypto.subtle.exportKey("jwk", kp.privateKey)).d;
const subject = process.env.VAPID_SUBJECT || "mailto:contact@stablapp.fr";

if (process.argv.includes("--put")) {
  for (const [name, val] of [["VAPID_PUBLIC_KEY", pub], ["VAPID_PRIVATE_KEY", priv], ["VAPID_SUBJECT", subject]]) {
    execFileSync("npx", ["wrangler", "secret", "put", name], { input: val, stdio: ["pipe", "inherit", "inherit"] });
  }
  console.log("Clés VAPID enregistrées. Gardez une copie de la clé privée en lieu sûr (gestionnaire de mots de passe).");
} else {
  console.log("VAPID_PUBLIC_KEY=" + pub);
  console.log("VAPID_PRIVATE_KEY=" + priv);
  console.log("VAPID_SUBJECT=" + subject);
  console.log("\nPour les enregistrer sur Cloudflare : node scripts/vapid-keys.mjs --put");
  console.log("(ou trois fois « npx wrangler secret put NOM » en collant chaque valeur).");
  console.log("En local (wrangler dev), copiez ces trois lignes dans app/api/.dev.vars.");
}
