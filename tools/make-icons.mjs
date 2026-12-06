import { webkit as chromium } from "/Users/enzosignes/Desktop/RushGym/node_modules/playwright/index.mjs";
import { readFileSync } from "node:fs";
const svg = readFileSync(new URL("./icon.svg", import.meta.url), "utf8");
const b = await chromium.launch();
for (const [name, s] of [["icon-1024.png",1024],["icon-512.png",512],["icon-192.png",192],["apple-touch-icon.png",180]]) {
  const p = await b.newPage({ viewport: { width: s, height: s } });
  await p.setContent(`<html><body style="margin:0">${svg.replace('width="1024" height="1024"', `width="${s}" height="${s}"`)}</body></html>`);
  await p.screenshot({ path: name, clip: { x: 0, y: 0, width: s, height: s } });
  await p.close();
}
await b.close();
