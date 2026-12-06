// Un vrai tour avec GIPHY (quelques requêtes réelles) pour voir le rendu.
import { webkit, devices } from "/Users/enzosignes/Desktop/RushGym/node_modules/playwright/index.mjs";
import { createServer } from "node:http"; import { readFileSync } from "node:fs"; import { extname, join } from "node:path";
const T = {".html":"text/html",".m4a":"audio/mp4",".png":"image/png",".webmanifest":"application/manifest+json",".js":"text/javascript"};
const srv = createServer((q,r)=>{ const u=q.url.split("?")[0]; const f = join(process.cwd(), u==="/"?"/index.html":u); try{ r.writeHead(200,{"content-type":T[extname(f)]||"application/octet-stream"}); r.end(readFileSync(f)); }catch{ r.writeHead(404); r.end(); } }).listen(8789);
const b = await webkit.launch(); const ctx = await b.newContext({...devices["iPhone 15"], serviceWorkers:"block"}); const p = await ctx.newPage();
const errs=[]; p.on("pageerror",e=>errs.push(e.message));
await p.goto("http://localhost:8789/");
for (const n of ["Enzo","Max"]) { await p.click('[data-a="newp"]'); await p.fill("#pname",n); await p.click('[data-a="savep"]'); }
await p.click('[data-a="mode"][data-v="501"]'); await p.click('[data-a="start"]'); await p.waitForTimeout(3000);
await p.click('[data-a="quick"][data-v="180"]'); await p.waitForTimeout(3500);
await p.screenshot({ path: "shots/18-real-180.png" });
await p.click(".pop");
await p.click('[data-a="key"][data-v="0"]'); await p.click('[data-a="ok"]'); await p.waitForTimeout(3500);
await p.screenshot({ path: "shots/19-real-0.png" });
console.log("erreurs :", errs); await b.close(); srv.close();
