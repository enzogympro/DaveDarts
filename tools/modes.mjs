// Ouvert / fermé au cricket et nouveaux modes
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
await new Promise(ok => srv.listen(8766, ok));
const b = await webkit.launch();
const ctx = await b.newContext({ ...devices["iPhone 15"], locale: "fr-FR", colorScheme: "dark" });
await ctx.addInitScript(() => { window.DD_GIPHY_KEY = "x"; });
await ctx.route(/giphy/, r => r.fulfill({ json: { data: [] } }));
const p = await ctx.newPage();
const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type()==="error" && errs.push(m.text()));
p.on("dialog", d => d.accept());
await p.goto("http://localhost:8766/"); await p.waitForTimeout(600);
const A = (a, v) => p.click(v===undefined ? `[data-a="${a}"]` : `[data-a="${a}"][data-v="${v}"]`);
const st = () => p.evaluate(() => window.__DD.D());
const voice = () => p.evaluate(() => window.__DD.voice());
const spoken = async n => { await p.waitForFunction(n => window.__DD.voice().spoken === n, n, { timeout: 9000 }); console.log("annonce jouée :", n); };
for (const n of ["Enzo","Max"]) { await A("newp"); await p.fill("#pname", n); await A("savep"); }
await p.evaluate(() => { window.__DD.D().settings.popups = false; });
const cur = async () => (await st()).current;
const heard = async c => { await p.waitForFunction(c => window.__DD.voice().log.includes(c), c, { timeout: 12000 }); console.log("entendu :", c); };
const hit = async (n, m=1) => { if (m>1) await p.click(`[data-a="mult"][data-m="${m}"]`); await A("hit", n); };
const miss3 = async () => { await A("miss"); await A("miss"); await A("miss"); await A("next"); };
const start = async mode => { await A("mode", mode); await A("start"); };
const stop = async () => { await A("quit"); await A("abandon"); };
const home = async () => { await A("home"); };
// cricket : ouvert puis fermé (le tour passe tout seul après 1,5 s)
await start("cricket");
await hit(20,3); await A("miss"); await A("miss"); await heard("o20"); await heard("m3"); await p.waitForTimeout(1700);
assert.equal((await cur()).turn, 1);
await hit(20,3); await heard("f20");
await stop();
// cut-throat : les points vont à l'adversaire
await start("cut");
await hit(19,3); await hit(19,2); let g = await cur();
assert.equal(g.st[g.players[0]].points, 0); assert.equal(g.st[g.players[1]].points, 38);
await stop();
// count-up : 8 manches
await start("countup"); await hit(20,3); g = await cur(); assert.equal(g.st[g.players[0]].points, 60);
await A("miss"); await A("miss"); await A("next"); await miss3();
for (let r=2; r<=8; r++){ await miss3(); await miss3(); }
g = await cur(); assert.equal(g.winner, g.players[0]); assert.equal(g.round, 8); await home();
// shanghai : victoire immédiate
await start("shanghai");
await A("vhit","1"); await A("vhit","2"); await p.screenshot({ path: "shots/m1-shanghai.png" }); await A("vhit","3");
g = await cur(); assert.equal(g.winner, g.players[0]); await heard("shanghai"); await home();
// moitié
await start("halve");
await A("miss"); await A("miss"); await A("miss"); g = await cur(); assert.equal(g.st[g.players[0]].points, 20); await A("next");
await A("vhit","3"); await A("miss"); await A("miss"); g = await cur(); assert.equal(g.st[g.players[1]].points, 100);
await A("vhit","1"); g = await cur(); assert.equal(g.round, 2); assert.equal(g.darts[0].n, 19);
await p.screenshot({ path: "shots/m2-halve.png" });
await A("miss"); await A("next"); g = await cur(); assert.equal(g.turn, 1);
await stop();
// killer
await start("killer"); g = await cur(); const [a,z] = g.players, na = g.st[a].num, nz = g.st[z].num; assert.notEqual(na, nz);
await hit(na,3); await heard("killer"); await hit(nz,2); await heard("life");
g = await cur(); assert.equal(g.st[z].lives, 1);
await p.screenshot({ path: "shots/m3-killer.png" });
await hit(nz,1); g = await cur(); assert.equal(g.winner, a); await p.waitForTimeout(800);
await p.screenshot({ path: "shots/m4-killer-win.png" }); await home();
// accueil, règles, historique
await A("mode","killer"); await p.evaluate(() => scrollTo(0,0)); await p.waitForTimeout(500);
await p.screenshot({ path: "shots/m5-home.png", fullPage: true });
await A("go","hist"); await p.locator('[data-a="game"]').first().click(); await p.waitForTimeout(400);
await p.screenshot({ path: "shots/m6-detail.png" }); await p.click('.sheet [data-a="closesheet"]'); await A("go","stats"); await A("go","home");
console.log("errors:", errs); assert.equal(errs.filter(e => !e.includes("401")).length, 0); console.log("OK");
await b.close(); srv.close();
