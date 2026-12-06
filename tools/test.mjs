import { webkit, devices } from "/Users/enzosignes/Desktop/RushGym/node_modules/playwright/index.mjs";
import assert from "node:assert/strict";
const url = "file://" + process.cwd() + "/index.html";
const b = await webkit.launch();
const ctx = await b.newContext({ ...devices["iPhone 15"], locale: "fr-FR", colorScheme: "dark" });
const p = await ctx.newPage();
const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type()==="error" && !/font|Origin null/i.test(m.text()) && errs.push(m.text()));
await p.goto(url); await p.waitForTimeout(800);
p.on("dialog", d => d.accept());
await p.evaluate(() => { window.__DD.D().settings.popups = false; });
const A = (a, v) => p.click(v===undefined ? `[data-a="${a}"]` : `[data-a="${a}"][data-v="${v}"]`);
const st = () => p.evaluate(() => window.__DD.D());
async function addPlayer(n){ await A("newp"); await p.fill("#pname", n); await A("savep"); }
await addPlayer("Enzo"); await addPlayer("Max");
await A("mode","cricket");
await p.screenshot({ path: "shots/1-home.png" });
await A("start");
const hit = async (n, m=1) => { if (m>1) await p.click(`[data-a="mult"][data-m="${m}"]`); await A("hit", n); };
// Enzo: T20, T20, S20 -> closes 20 + 3 extra? T20 = 3 marks close, T20 = 60 pts, S20 = 20 pts
await hit(20,3); await hit(20,3); await hit(20,1);
let s = await st(); let g = s.current;
assert.equal(g.st[g.players[0]].marks[20], 3); assert.equal(g.st[g.players[0]].points, 80);
await p.screenshot({ path: "shots/2-cricket-banner.png" });
await A("next");
// Max: D19, miss, undo, S19
await hit(19,2); await A("miss"); await A("undo");
g = (await st()).current; assert.equal(g.darts.length, 1);
await hit(25,2); await A("hit", -1);
g = (await st()).current; const max = g.players[1];
assert.equal(g.st[max].marks[19], 2); assert.equal(g.st[max].marks[25], 2);
await A("next");
await p.screenshot({ path: "shots/3-cricket.png" });
// Enzo closes 19..15 over turns, Max misses (taps during pause go to next player)
for (const n of [19,18,17]) await hit(n,3);
await A("miss"); await A("miss"); await A("miss");
for (const n of [16,15]) await hit(n,3);
await hit(25,2);
await A("miss"); await A("miss"); await A("miss");
await hit(25,1);
s = await st();
console.log("view winner", s.current.winner, s.games.length);
assert.ok(s.current.winner);
await p.waitForTimeout(400);
await p.screenshot({ path: "shots/4-win.png" });
// x01
await A("home"); await A("mode","501"); await A("start");
await p.screenshot({ path: "shots/5b-x01-turn.png" });
// saisie par tour
const key = async (str) => { for (const c of str) await A("key", c); await A("ok"); };
await key("100"); g=(await st()).current; assert.equal(g.st[g.players[0]].score, 401); assert.equal(g.turn, 1);
await key("179"); g=(await st()).current; assert.equal(g.st[g.players[1]].score, 501); assert.equal(g.turn, 1); // impossible -> refusé
await A("quick","140"); g=(await st()).current; assert.equal(g.st[g.players[1]].score, 361);
await A("undo"); g=(await st()).current; assert.equal(g.turn, 1); assert.equal(g.st[g.players[1]].score, 501);
await A("undo"); g=(await st()).current; assert.equal(g.turn, 0); assert.equal(g.st[g.players[0]].score, 501);
// checkout par tour
await p.evaluate(() => { const g=window.__DD.D().current; g.st[g.players[0]].score=50; g.st[g.players[0]].turnStart=50; });
await key("60"); g=(await st()).current; assert.equal(g.st[g.players[0]].score, 50); assert.equal(g.turn, 1); // bust
await key("0"); await key("50");
await p.screenshot({ path: "shots/5c-checkout-sheet.png" });
await A("fin","2"); s=await st(); assert.equal(s.current.winner, s.current.players[0]); assert.equal(s.current.stats[s.current.players[0]].darts, 5);
await A("home"); await A("start");
await A("inmode","dart");
for (const _ of [1,2,3]) await hit(20,3);
await p.waitForTimeout(200);
await p.screenshot({ path: "shots/5-x01-180.png" });
g=(await st()).current; assert.equal(g.st[g.players[0]].score, 321);
await A("next");
await hit(20,1);
await p.screenshot({ path: "shots/6-x01.png" });
// bust test: set score near end
await p.evaluate(() => { const D=window.__DD.D(); const g=D.current; g.darts=[]; g.locked=false; g.turn=0; g.st[g.players[0]].score=40; g.st[g.players[0]].turnStart=40; });
await A("sound"); await A("sound");
await p.screenshot({ path: "shots/7-checkout.png" });
await hit(20,1); await hit(20,1);  // ends on single -> bust with double out
g=(await st()).current; assert.equal(g.bust, true); assert.equal(g.st[g.players[0]].score, 40);
await A("undo"); await A("undo");
await hit(20,2);
s=await st(); assert.equal(s.current.winner, s.current.players[0]);
// atc
await A("home"); await A("mode","atc"); await A("start");
await A("ahit","3"); await A("ahit","1");
g=(await st()).current; assert.equal(g.st[g.players[0]].target, 5);
await p.screenshot({ path: "shots/8-atc.png" });
await A("quit"); await A("home");
// ---- pop-ups ----
await p.evaluate(() => { window.__DD.D().settings.popups = true; });
await A("mode","cricket"); await A("start");
await A("miss"); await A("miss"); await A("miss");
assert.equal(await p.locator(".pop").count(), 1);
await p.waitForTimeout(500);
await p.screenshot({ path: "shots/11-popup-zero.png" });
await p.click(".pop");
g=(await st()).current; assert.equal(g.turn, 1); assert.equal(await p.locator(".pop").count(), 0);
await A("quit"); await A("home"); await A("mode","501"); await A("start");
await A("inmode","turn");
await A("quick","180");
assert.equal(await p.locator(".pop").count(), 1);
await p.waitForTimeout(500);
await p.screenshot({ path: "shots/12-popup-180.png" });
await p.click(".pop");
await A("quit"); await A("home");
await p.evaluate(() => { window.__DD.D().settings.popups = false; });
// ---- solo ----
await A("solo","1");
s = await st(); assert.equal(s.last.sel.length, 1);
await p.screenshot({ path: "shots/13-home-solo.png" });
await A("mode","cricket"); await A("start");
g=(await st()).current; assert.equal(g.players.length, 1);
for (const n of [20,19,18,17,16,15]) await hit(n,3);
await hit(25,2); await hit(25,1);
s=await st(); assert.ok(s.current.winner, "solo cricket gagné");
await A("home"); await A("solo","0");
// ---- suppression joueur ----
await addPlayer("Temp");
let before = (await st()).players.length;
const tid = (await st()).players.find(x=>x.name==="Temp").id;
await A("editp", tid); await A("delp");
assert.equal((await st()).players.length, before-1);
// ---- onglets stats / historique ----
await A("go","stats"); await p.waitForTimeout(200);
await p.screenshot({ path: "shots/14-stats.png", fullPage: true });
assert.equal(await p.locator(".board").count(), 1);
await A("go","hist");
await p.screenshot({ path: "shots/15-hist.png", fullPage: true });
await p.locator('[data-a="game"]').first().click();
await p.waitForTimeout(300);
await p.screenshot({ path: "shots/16-game-detail.png" });
await p.click(".sheet [data-a=\"closesheet\"]");
await A("go","home"); await A("start");
// reload persistence
await p.reload(); await p.waitForTimeout(500);
s = await st(); assert.equal(s.players.length, 2); assert.ok(s.current);
assert.equal(await p.locator(".game").count(), 1); await A("quit"); await A("home"); await p.screenshot({ path: "shots/0-home-resume.png" }); await A("newp"); await p.waitForTimeout(400); await p.screenshot({ path: "shots/10-newplayer.png" });
console.log("errors:", errs);
assert.equal(errs.length, 0);
console.log("OK");
await b.close();
