import { chromium } from "playwright";

const refDir = "docs/design-references";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.goto("http://localhost:3000", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1500);
await page.evaluate(async () => {
  await new Promise((r) => { let y = 0; const s = () => { window.scrollBy(0, 700); y += 700; if (y < document.body.scrollHeight) setTimeout(s, 80); else { window.scrollTo(0, 0); r(); } }; s(); });
});
await page.waitForTimeout(1000);
await page.screenshot({ path: `${refDir}/clone-desktop-full.png`, fullPage: true });
console.log("qa screenshot done", "height", await page.evaluate(() => document.body.scrollHeight));
await browser.close();
