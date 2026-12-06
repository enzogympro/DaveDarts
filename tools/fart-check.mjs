import { webkit } from "/Users/enzosignes/Desktop/RushGym/node_modules/playwright/index.mjs";
import { readFileSync } from "node:fs";
const src = readFileSync("index.html","utf8");
const fn = src.slice(src.indexOf("function actx(){"), src.indexOf("function tone("));
const b = await webkit.launch(); const p = await b.newPage();
const r = await p.evaluate(async (fn) => {
  var D = {settings:{sound:true}};
  var AC = new OfflineAudioContext(1, 44100*1.2, 44100);
  eval(fn.replace("AC = AC ||","AC = AC ||")); fart();
  const buf = await AC.startRendering(); const d = buf.getChannelData(0);
  let sum=0, peak=0; for (const x of d){ sum+=x*x; peak=Math.max(peak,Math.abs(x)); }
  return { rms: Math.sqrt(sum/d.length).toFixed(3), peak: peak.toFixed(3) };
}, fn);
console.log(r); await b.close();
