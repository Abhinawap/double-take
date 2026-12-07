// Records docs/img/demo.gif's source video from saved runs only. Needs `pnpm build && pnpm start -p 3111` in web/,
// `npm i playwright`, then: node make_demo.mjs && ffmpeg -ss 1.4 -t 21 -i vid/*.webm -vf "fps=20,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=sierra2_4a" demo.gif
import { chromium } from "playwright";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 1100, height: 700 }, recordVideo: { dir: "vid", size: { width: 1100, height: 700 } } });
await c.addInitScript(() => addEventListener("DOMContentLoaded", () => {
  const d = document.createElement("div");
  d.style.cssText = "position:fixed;z-index:99999;width:16px;height:16px;border-radius:50%;background:rgba(217,79,30,.55);border:2px solid #d94f1e;pointer-events:none;left:-50px;top:-50px;transform:translate(-50%,-50%)";
  document.body.appendChild(d);
  addEventListener("mousemove", (e) => { d.style.left = e.clientX + "px"; d.style.top = e.clientY + "px"; }, true);
}));
const p = await c.newPage();
let cx = 550, cy = 350;
// playwright's `steps` fires instantly, so step by hand with easing and a real delay
const glide = async (tx, ty, ms = 900) => {
  const n = Math.round(ms / 20), x0 = cx, y0 = cy;
  for (let i = 1; i <= n; i++) { const t = i / n, e = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2; await p.mouse.move(x0 + (tx - x0) * e, y0 + (ty - y0) * e); await p.waitForTimeout(20); }
  cx = tx; cy = ty; await p.waitForTimeout(150);
};
const go = async (loc) => { const r = await loc.boundingBox(); await glide(r.x + r.width / 2, r.y + r.height / 2); };
await p.goto("http://localhost:3111/"); await p.mouse.move(cx, cy); await p.waitForTimeout(1500);
let l = p.getByRole("link", { name: /Try a saved run/ }).first(); await go(l); await l.click();
await p.waitForURL(/check/); await p.getByText("Compare the two claims").waitFor(); await p.waitForTimeout(2200);
l = p.getByText("Full answer 1"); await go(l); await l.click(); await p.waitForTimeout(1500);
l = p.getByRole("button", { name: "Index" }); await go(l); await l.click(); await p.waitForTimeout(800);
// turn the drum two rows down, smoothly
const lb = await p.getByRole("listbox").boundingBox();
await glide(lb.x + lb.width / 2, lb.y + lb.height / 2, 700);
for (let i = 0; i < 2; i++) { await p.keyboard.press("ArrowDown"); await p.waitForTimeout(900); } // the drum's own key: one smooth row per press (wheel ticks fight its scroll-snap and jitter)
await p.waitForTimeout(600);
// click the Breznitz row nearest the drum's centre
const rows = p.getByRole("option").filter({ hasText: "Breznitz" });
let best = null;
for (const r of await rows.all()) { const bb = await r.boundingBox(); if (bb && (!best || Math.abs(bb.y - lb.y - lb.height / 2) < Math.abs(best.bb.y - lb.y - lb.height / 2))) best = { r, bb }; }
await go(best.r); await p.waitForTimeout(300); await best.r.click();
await p.waitForTimeout(1000); await p.getByRole("status").waitFor({ state: "detached" }); await p.waitForTimeout(3500);
await c.close(); await b.close();
