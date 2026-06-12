// Capture per-section screenshots by element class.
import { chromium } from "playwright";

const url = "https://www.raycast.com";
const refDir = "docs/design-references";

const targets = [
  ["navbar", ".Navbar_container__x_wnu"],
  ["hero", ".page_hero__Dwaih"],
  ["shortcuts", ".page_sectionContainer__86OJv >> nth=0"],
  ["timeback", ".GetYourTimeBack_container__J6oE_"],
  ["extensions", ".ExtensionHighlight_container__aojC1"],
  ["ai", ".page_sectionContainer__86OJv >> nth=1"],
  ["professionals", ".page_sectionContainer__86OJv >> nth=2"],
  ["automate", ".page_sectionContainer__86OJv >> nth=3"],
  ["whatelse", ".page_sectionContainer__86OJv >> nth=4"],
  ["community", ".CommunitySection_container__8ZibF"],
  ["api", ".page_sectionContainer__86OJv >> nth=5"],
  ["commandtime", ".CommandYourTime_container__S_HJo"],
  ["footer", ".Footer_container__6pNfo"],
];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(2000);
await page.evaluate(async () => {
  await new Promise((r) => { let y = 0; const s = () => { window.scrollBy(0, 700); y += 700; if (y < document.body.scrollHeight) setTimeout(s, 90); else { window.scrollTo(0, 0); r(); } }; s(); });
});
await page.waitForTimeout(1500);

for (const [name, sel] of targets) {
  try {
    const loc = page.locator(sel).first();
    await loc.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await loc.screenshot({ path: `${refDir}/sec-${name}.png` });
    console.log("captured", name);
  } catch (e) {
    console.log("FAILED", name, e.message.slice(0, 80));
  }
}
await browser.close();
console.log("capture done");
