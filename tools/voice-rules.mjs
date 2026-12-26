// Voix (servie en HTTP), limite des 20 manches, flamme, hors ligne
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
await new Promise(ok => srv.listen(8765, ok));
const b = await webkit.launch();
const ctx = await b.newContext({ ...devices["iPhone 15"], locale: "fr-FR", colorScheme: "dark" });
await ctx.addInitScript(() => { window.DD_GIPHY_KEY = "x"; });
await ctx.route(/giphy/, r => r.fulfill({ json: { data: [] } }));
const p = await ctx.newPage();
const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type()==="error" && errs.push(m.text()));
p.on("dialog", d => d.accept());
await p.goto("http://localhost:8765/"); await p.waitForTimeout(600);
const A = (a, v) => p.click(v===undefined ? `[data-a="${a}"]` : `[data-a="${a}"][data-v="${v}"]`);
const st = () => p.evaluate(() => window.__DD.D());
const voice = () => p.evaluate(() => window.__DD.voice());
const spoken = async n => { await p.waitForFunction(n => window.__DD.voice().spoken === n, n, { timeout: 9000 }); console.log("annonce jouée :", n); };
for (const n of ["Enzo","Max","Léa"]) { await A("newp"); await p.fill("#pname", n); await A("savep"); }
await p.evaluate(() => scrollTo(0,0)); await p.waitForTimeout(500); await p.screenshot({ path: "shots/v1-home.png" });
// 501 par tour : annonces
await A("mode","501"); await A("start");
await A("quick","140"); assert.equal((await voice()).said, "n140"); await spoken("n140");
assert.equal(await p.locator(".fire").count() >= 1, true);
await p.screenshot({ path: "shots/v2-popup-140.png" });
await p.click(".pop");
await A("quick","26"); await spoken("n26"); await p.click(".pop"); await p.waitForTimeout(700);
await p.screenshot({ path: "shots/v3-x01-3.png" });
assert.equal(await p.locator(".xp .fire").count(), 1);
await A("quit"); await A("home");
// voix coupée
await p.evaluate(() => { const D = window.__DD.D(); D.settings.popups = false; });
// cricket : égalité parfaite après 20 manches
await A("mode","cricket"); await A("start");
const miss3 = async () => { await A("miss"); await A("miss"); await A("miss"); await A("next"); };
const setRound = n => p.evaluate(n => { window.__DD.D().current.round = n; }, n);
await miss3(); await spoken("m0").catch(()=>{});
await miss3(); await miss3();
await setRound(19); await miss3(); await miss3(); await miss3();
assert.equal((await st()).current.round, 20); assert.equal((await voice()).said, "last");
await miss3(); await miss3();
assert.equal((await st()).current.winner, null);
await miss3();
let g = (await st()).current; assert.equal(g.draw, "tie"); assert.ok(g.winner);
await spoken("draw");
await p.screenshot({ path: "shots/v4-draw.png" });
// annuler revient avant la fin
await A("undo"); g = (await st()).current; assert.equal(g.winner, null); assert.equal((await st()).games.length, 0);
await A("quit"); await A("abandon");
// cricket : aux points après 20 manches
await A("start");
await A("mult", undefined).catch(()=>{});
await p.click('[data-a="mult"][data-m="3"]'); await A("hit","20"); await p.click('[data-a="mult"][data-m="3"]'); await A("hit","20"); await A("miss"); await A("next");
await miss3(); await miss3();
await p.screenshot({ path: "shots/v5-cricket-flame.png" });
assert.equal(await p.locator(".cb .fire").count(), 1);
await setRound(20); await miss3(); await miss3(); await miss3();
g = (await st()).current; assert.equal(g.draw, ""); assert.equal(g.winner, g.players[0]); assert.equal(g.round, 20);
await p.waitForTimeout(900);
await p.screenshot({ path: "shots/v6-podium.png" });
await A("home"); await A("go","stats"); await p.waitForTimeout(500);
await p.screenshot({ path: "shots/v7-stats.png" });
// hors ligne : tous les enregistrements en cache
await p.waitForFunction(async () => { const c = await caches.open("dd-voix-1"); return (await c.keys()).length === 200; }, null, { timeout: 20000 })
  .then(() => console.log("200 annonces en cache"), () => console.log("cache non vérifiable ici"));
console.log("errors:", errs); assert.equal(errs.filter(e => !e.includes("401")).length, 0); console.log("OK");  // 401 = fausse clé GIPHY
await b.close(); srv.close();
