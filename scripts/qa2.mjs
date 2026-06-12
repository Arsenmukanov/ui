import { chromium } from "playwright";
const refDir = "docs/design-references";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.goto("http://localhost:3000", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1500);
await page.evaluate(async () => { await new Promise((r) => { let y = 0; const s = () => { window.scrollBy(0, 700); y += 700; if (y < document.body.scrollHeight) setTimeout(s, 70); else { window.scrollTo(0, 0); r(); } }; s(); }); });
await page.waitForTimeout(800);

const shots = [
  ["clone-hero", 0],
  ["clone-extensions", 2700],
  ["clone-ai", 3900],
  ["clone-automate", 5500],
  ["clone-footer", 9100],
];
for (const [name, y] of shots) {
  await page.evaluate((yy) => window.scrollTo(0, yy), y);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${refDir}/${name}.png` });
}
console.log("done");
await browser.close();
