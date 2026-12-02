/* Robot « tous les boutons » : un club réel avec quelques données, puis chaque écran du gérant (et de l'adhérent),
   chaque bouton visible touché un par un. Relève les exceptions, les erreurs console, les 500 et les boutons qui ne
   font rien (ni feuille, ni message, ni changement d'écran, ni changement visible).
     cd app/api && node scripts/qa-boutons.mjs --url=http://localhost:8793 [--kind=centre] [--w=1440] [--out=boutons.json] */
import * as L from "./qa-lib.mjs";
const { playwright, sleep, form, go, synced } = L;
const KIND = L.arg("kind", "centre"), W = +L.arg("w", "1440"), OUT = L.arg("out", "");
const SKIP = /supprim|effac|déconnect|retirer|résilier|archiv|vider|tout télécharger|annuler l|révoquer|suspendre|quitter|réinitialis|^\s*$/i;

const browser = await playwright.chromium.launch();
L.setIp("10.8." + (Date.now() % 250) + "." + (W % 250));
const ctx = await browser.newContext(L.ctxOpts({ viewport: { width: W, height: 900 }, isMobile: W < 500, hasTouch: W < 500, acceptDownloads: true }));
const g = await ctx.newPage(); L.ctxLabel("boutons-" + KIND + "-" + W); L.watch(g, "gérant");
g.on("popup", (p) => p.close().catch(() => {}));
await L.signup(g, { first: "Marc", last: "Boutons", email: L.mail("boutons") });
await L.onboarding(g, { kind: KIND, name: "Club Boutons " + L.RUN, line1: "3 rue du Manège", zip: "69004", city: "Lyon", sizes: { horses: 20 } });
await form(g, "horse", { "#fh-name": "Ulysse", "#fh-breed": "Selle Français", "#fh-born": "2014", "#fh-box": "B01" });
await form(g, "horse", { "#fh-name": "Quartz", "#fh-breed": "Connemara", "#fh-born": "2012", "#fh-box": "B02", "#fh-sex": "Jument" });
await form(g, "member", { "#fm-first": "Léa", "#fm-last": "Durand", "#fm-email": L.mail("lea"), "#fm-age": "16", "#fm-galop": "3" });
await form(g, "coach", { "#fo-first": "Inès", "#fo-last": "Moreau", "#fo-spec": "CSO" });
await form(g, "lesson", { "#fl-title": "Galop 3", "#fl-start": "18:00", "#fl-cap": "6" });
await form(g, "care", { "#fc-kind": "Maréchal", "#fc-who": "M. Ferrand" });
await form(g, "stock", { "#fk-n": "Foin", "#fk-q": "40", "#fk-u": "balles", "#fk-min": "10", "#fk-d": "2" });
await form(g, "compet", { "#fk-name": "CSO de printemps", "#fk-place": "Lyon", "#fk-date": new Date(Date.now() + 12 * 864e5).toISOString().slice(0, 10), "#fk-level": "Club 2" });
await synced(g);

const routes = await g.evaluate(() => Object.keys(P.mods).filter((r) => { const m = P.mods[r]; return !m.role || m.role === "gerant"; }));
const out = { noop: [], errors: [], visited: 0, clicked: 0 };
const state = () => g.evaluate(() => ({ r: P.state && P.state.route, sheets: document.querySelectorAll(".sheet").length, toast: document.querySelectorAll(".toast, .toasts > *").length, h: (document.querySelector(".view") || document.body).innerHTML.length, dl: 0 }));
for (const r of routes) {
  try { await g.evaluate((r) => P.go(r), r); await sleep(500); } catch { continue; }
  const route = await g.evaluate(() => P.state && P.state.route);
  if (route !== r) continue;
  out.visited++;
  await L.scanText(g, "écran " + r);
  const n = await g.evaluate(() => [...document.querySelectorAll(".view button")].filter((b) => b.offsetParent && !b.disabled).length);
  for (let i = 0; i < Math.min(n, 40); i++) {
    const info = await g.evaluate(([i, skip]) => { const bs = [...document.querySelectorAll(".view button")].filter((b) => b.offsetParent && !b.disabled); const b = bs[i]; if (!b) return null;
      const t = (b.innerText || b.title || b.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 50);
      if (new RegExp(skip, "i").test(t) || b.closest("[data-needs-net]") && /paiement|stripe/i.test(t)) return { skip: true, t };
      b.setAttribute("data-qa-click", "1"); return { t, attrs: [...b.attributes].filter((a) => a.name.startsWith("data-") && a.name !== "data-qa-click").map((a) => a.name + (a.value ? "=" + a.value.slice(0, 16) : "")).join(" ") }; }, [i, SKIP.source]);
    if (!info || info.skip) continue;
    const before = await state();
    const nErr = L.problems.length;
    try { await g.click("[data-qa-click]", { timeout: 1500 }); } catch { await g.evaluate(() => { const b = document.querySelector("[data-qa-click]"); if (b) b.removeAttribute("data-qa-click"); }); continue; }
    out.clicked++;
    await sleep(350);
    const after = await state();
    if (L.problems.length > nErr) out.errors.push(r + " › « " + info.t + " » {" + info.attrs + "} : " + L.problems.slice(nErr).join(" / ").slice(0, 300));
    const changed = after.r !== before.r || after.sheets > before.sheets || after.toast > before.toast || after.h !== before.h;
    const isToggle = /aria-pressed|aria-checked|data-manual|data-tab|data-f=|data-view|data-seg|data-focus/.test(info.attrs);
    if (!changed && !isToggle) out.noop.push(r + " › « " + info.t + " » {" + info.attrs + "}");
    await g.evaluate(() => { const b = document.querySelector("[data-qa-click]"); if (b) b.removeAttribute("data-qa-click"); P.closeAll && P.closeAll(); document.querySelectorAll(".toast").forEach((t) => t.remove()); });
    if (after.r !== r) { try { await g.evaluate((r) => P.go(r), r); await sleep(350); } catch {} }
  }
}
console.log(JSON.stringify(out, null, 1));
console.log("\nProblèmes :\n" + L.problems.join("\n"));
if (OUT) L.save(OUT, { ...out, problems: L.problems });
await browser.close();
