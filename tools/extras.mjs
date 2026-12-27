// Robots, équipes, tournoi, entraînement, trophées, musiques, sauvegarde, grand écran
import { webkit, devices } from "/Users/enzosignes/Desktop/RushGym/node_modules/playwright/index.mjs";
import assert from "node:assert/strict";
import http from "node:http";
import { readFile } from "node:fs/promises";
const types = {".html":"text/html",".js":"text/javascript",".mp3":"audio/mpeg",".m4a":"audio/mp4",".png":"image/png",".webmanifest":"application/manifest+json"};
const srv = http.createServer(async (q, r) => {
  let f = decodeURIComponent(new URL(q.url, "http://x").pathname); if (f === "/") f = "/index.html";
  try { const b = await readFile("." + f); r.writeHead(200, {"content-type": types[f.slice(f.lastIndexOf("."))] || "text/plain"}); r.end(b); }
  catch { r.writeHead(404); r.end(); }
});
await new Promise(ok => srv.listen(8767, ok));
const b = await webkit.launch();
const ctx = await b.newContext({ ...devices["iPhone 15"], locale: "fr-FR", colorScheme: "dark", serviceWorkers: "block" });
await ctx.addInitScript(() => { window.DD_GIPHY_KEY = "x"; window.DD_BOT_MS = 5; });
await ctx.route(/giphy/, r => r.fulfill({ json: { data: [] } }));
const p = await ctx.newPage();
const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type()==="error" && errs.push(m.text()));
p.on("dialog", d => d.accept());
await p.goto("http://localhost:8767/"); await p.waitForTimeout(500);
const A = (a, v) => p.click(v===undefined ? `[data-a="${a}"] >> nth=0` : `[data-a="${a}"][data-v="${v}"] >> nth=0`);
const st = () => p.evaluate(() => window.__DD.D());
const cur = async () => (await st()).current;

console.log("moyennes robots :", await p.evaluate(() => [1,2,3].map(l => Math.round(window.__DD.botAvg(l)))));

for (const n of ["Enzo","Max","Léa","Tom"]) { await A("newp"); await p.fill("#pname", n); await A("savep"); }
await p.evaluate(() => { const D = window.__DD.D(); D.settings.popups = false; D.settings.voice = false; });
const ids = (await st()).players.map(x => x.id);
const select = async list => { await p.evaluate(l => { window.__DD.D().last.sel = l; }, list); await A("mode", (await st()).last.mode); };
const finished = async () => { await p.waitForFunction(() => { const g = window.__DD.D().current; return g && g.winner; }, null, { timeout: 240000 }); };

// 1. deux robots jouent chaque mode jusqu'au bout
for (const mode of ["cricket","501","301","atc","cut","countup","shanghai","halve","killer","t_dbl","t_tri","t_bull"]) {
  await A("mode", mode); await select(["bot:3","bot:2"]); await A("start");
  // le passage de tour prend 1,5 s : on appuie sur "Suivant" à la place du délai
  await p.evaluate(() => { window.__skip = setInterval(() => { const g = window.__DD.D().current; if (g && g.locked && !g.winner) document.querySelector('[data-a="next"]')?.dispatchEvent(new MouseEvent("click", {bubbles:true})); }, 20); });
  await finished();
  await p.evaluate(() => clearInterval(window.__skip));
  const g = await cur(); console.log(mode, "→ fini en", g.round, "manches");
  await A("home");
}

// 2. équipes
await A("mode","301"); await select(ids.slice()); await A("teams"); await A("start");
let g = await cur(); assert.equal(g.players.length, 2); assert.ok(g.players[0].startsWith("T:"));
assert.match(await p.textContent(".disp-in span"), /Enzo/);
for (const v of ["1","0","0"]) await A("key", v); await A("ok"); await p.waitForTimeout(100);
for (const v of ["6","0"]) await A("key", v); await A("ok"); await p.waitForTimeout(100);
assert.match(await p.textContent(".disp-in span"), /Léa/, "2e manche : le coéquipier lance");
await p.waitForTimeout(700); await p.screenshot({ path: "shots/x-equipes.png" });
await A("quit"); await A("abandon");

// 3. robot + humain : annuler revient au tour du joueur
await A("mode","countup"); await p.evaluate(() => { window.__DD.D().last.teams = false; }); await select([ids[0],"bot:1"]); await A("start");
await A("hit","20"); await A("hit","20"); await A("hit","20"); await A("next");
await p.waitForFunction(() => window.__DD.D().current.locked && window.__DD.D().current.turn===1);
await A("undo"); g = await cur(); assert.equal(g.turn, 0, "annuler saute les fléchettes du robot");
await A("quit"); await A("abandon");

// 4. entraînement : record puis trophée
await A("mode","t_dbl"); await select([ids[0]]); await A("start");
for (let r=0; r<10; r++) { await A("vhit","2"); await A("miss"); await A("miss"); await A("next"); }
let end = await p.textContent(".win + .card"); assert.match(end, /Nouveau record pour Enzo : 10/);
await p.waitForTimeout(700); await p.screenshot({ path: "shots/x-record.png" });
await A("home"); assert.match(await p.textContent("#app"), /Record : 10/);

// 5. tournoi à 5
await A("mode","301"); await select([ids[0],ids[1],ids[2],ids[3],"bot:3"]); await A("newtour");
await p.waitForTimeout(700); await p.screenshot({ path: "shots/x-tournoi.png", fullPage: true });
let n = 0;
while (!(await st()).tour.champion) {
  await p.evaluate(() => { window.DD_BOT_MS = 1e7; window.__DD.D().settings.input = "dart"; });
  await A("tplay");
  await p.evaluate(() => { const g = window.__DD.D().current; const h = g.players.find(x => !x.startsWith("bot:")); g.turn = g.players.indexOf(h); g.st[h].score = 2; });
  await A("sound"); await A("sound");
  await p.click('[data-a="mult"][data-m="2"]'); await A("hit","1");
  await finished(); await A("tour"); n++; assert.ok(n < 8);
}
console.log("tournoi terminé en", n, "matchs ; champion enregistré :", (await st()).cups.length);
await p.waitForTimeout(700); await p.screenshot({ path: "shots/x-champion.png", fullPage: true });
await A("tquit");

// 6. musique d'entrée
await A("editp", ids[0]); await A("music","stade"); await p.waitForTimeout(700); await p.screenshot({ path: "shots/x-fiche.png" }); await A("savep");
await A("mode","cricket"); await select([ids[0],ids[1]]); await A("start");
await p.waitForSelector(".walk"); await p.waitForTimeout(700); await p.waitForTimeout(700); await p.screenshot({ path: "shots/x-entree.png" });
await A("walkskip"); assert.equal(await p.$(".walk"), null);
await A("quit"); await A("abandon");

// 7. stats : trophées, puis sauvegarde et restauration
await A("go","stats"); await A("sp", ids[0]); await p.screenshot({ path: "shots/x-stats.png", fullPage: true });
const [dl] = await Promise.all([p.waitForEvent("download"), (async () => { await p.evaluate(() => { navigator.canShare = () => false; }); await A("backup"); })()]);
const file = "shots/x-sauvegarde.json"; await dl.saveAs(file);
const before = (await st()).games.length;
await p.evaluate(() => { const D = window.__DD.D(); D.players = []; D.games = []; });
await p.setInputFiles("#restore", file); await p.waitForTimeout(500);
assert.equal((await st()).players.length, 4); assert.equal((await st()).games.length, before);
console.log("sauvegarde restaurée :", before, "parties");

// 9. robot avec les pop-ups activés, et pause juste après son tour
await A("go","home"); await p.evaluate(() => { window.__DD.D().settings.popups = true; window.DD_BOT_MS = 30; });
await A("mode","countup"); await select(["bot:2",ids[1]]); await A("start"); if (await p.$(".walk")) await A("walkskip");
await p.waitForSelector(".pop"); await A("popnext");
assert.equal((await cur()).turn, 1, "après le pop-up, c'est au joueur");
for (let i=0;i<3;i++) await A("miss");
await A("popnext");                       // au tour du robot
await p.waitForSelector(".pop"); await p.evaluate(() => document.querySelector('[data-a="quit"]').click()); await A("closesheet");
await p.waitForFunction(() => window.__DD.D().current.turn===1, null, { timeout: 15000 });
console.log("pause après le robot : la partie repart");
await p.evaluate(() => { window.__DD.D().settings.popups = false; });
await A("quit"); await A("abandon");

// 8. iPad à l'horizontale
await A("go","home"); await p.setViewportSize({ width: 1180, height: 820 });
await select([ids[0],ids[1]]); await p.waitForTimeout(700); await p.screenshot({ path: "shots/x-ipad-accueil.png" });
await A("mode","cricket"); await A("start"); if (await p.$(".walk")) await A("walkskip");
await A("hit","20"); await p.waitForTimeout(700); await p.screenshot({ path: "shots/x-ipad-cricket.png" });
await A("quit"); await A("abandon"); await A("mode","501"); await A("start"); if (await p.$(".walk")) await A("walkskip");
await p.screenshot({ path: "shots/x-ipad-501.png" });
console.log("erreurs :", errs); assert.equal(errs.length, 0); console.log("OK");
await b.close(); srv.close();
