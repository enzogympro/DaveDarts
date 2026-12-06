// Vérifie les GIFs avec un faux GIPHY (aucune requête réelle).
import { webkit, devices } from "/Users/enzosignes/Desktop/RushGym/node_modules/playwright/index.mjs";
import assert from "node:assert/strict";
import { createServer } from "node:http"; import { readFileSync } from "node:fs"; import { extname, join } from "node:path";
const T = {".html":"text/html",".m4a":"audio/mp4",".js":"text/javascript",".png":"image/png",".webmanifest":"application/manifest+json"};
const srv = createServer((q,r)=>{ const u=q.url.split("?")[0]; const f = join(process.cwd(), u==="/"?"/index.html":u); try{ r.writeHead(200,{"content-type":T[extname(f)]||"application/octet-stream"}); r.end(readFileSync(f)); }catch{ r.writeHead(404); r.end(); } }).listen(8788);
const PX = Buffer.from("R0lGODlhAQABAIAAAP///wAAACwAAAAAAQABAAACAkQBADs=","base64");
const b = await webkit.launch(); const ctx = await b.newContext({...devices["iPhone 15"], serviceWorkers:"block"}); const p = await ctx.newPage();
const queries = [];
await ctx.addInitScript(() => { window.DD_GIPHY_KEY = "TESTKEY"; });
await p.route("https://api.giphy.com/**", route => { const q = new URL(route.request().url()).searchParams.get("q"); queries.push(q);
  route.fulfill({ contentType:"application/json", body: JSON.stringify({ data: Array.from({length:5},(_,i)=>({ images:{ fixed_height:{ url:"http://localhost:8788/gif/"+encodeURIComponent(q)+i+".gif", mp4:"" } } })) }) }); });
await p.route("http://localhost:8788/gif/**", route => route.fulfill({ contentType:"image/gif", body: PX }));
const errs=[]; p.on("pageerror",e=>errs.push(e.message));
await p.goto("http://localhost:8788/"); await p.waitForTimeout(300);
for (const n of ["A","B"]) { await p.click('[data-a="newp"]'); await p.fill("#pname",n); await p.click('[data-a="savep"]'); }
await p.click('[data-a="mode"][data-v="501"]'); await p.click('[data-a="start"]'); await p.waitForTimeout(500);
console.log("requêtes au lancement :", queries.length, queries);
assert.equal(queries.length, 7);
await p.click('[data-a="quick"][data-v="180"]'); await p.waitForTimeout(400);
const src = await p.getAttribute(".pg img", "src"); console.log("180 ->", decodeURIComponent(src));
assert.ok(/messi|mbappe|ronaldo|neymar/.test(decodeURIComponent(src)));
await p.screenshot({ path: "shots/17-popup-gif.png" });
await p.click(".pop");
await p.click('[data-a="key"][data-v="0"]'); await p.click('[data-a="ok"]'); await p.waitForTimeout(300);
console.log("0 ->", decodeURIComponent(await p.getAttribute(".pg img","src")));
console.log("erreurs :", errs); assert.equal(errs.length, 0);
await b.close(); srv.close(); console.log("OK");
