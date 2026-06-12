// Map the real rendered content sections and capture readable section screenshots.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const url = "https://www.raycast.com";
const outDir = "docs/research/raycast.com";
const refDir = "docs/design-references";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(2000);

// Lazy-load everything
await page.evaluate(async () => {
  await new Promise((r) => {
    let y = 0;
    const s = () => { window.scrollBy(0, 700); y += 700; if (y < document.body.scrollHeight) setTimeout(s, 100); else { window.scrollTo(0, 0); r(); } };
    s();
  });
});
await page.waitForTimeout(1500);

// Find the deepest single content wrapper, then list its section-level children recursively
const sections = await page.evaluate(() => {
  const root = document.getElementById("root");
  // descend through single-child wrappers to the real content container
  let container = root;
  while (container && container.children.length === 1 && container.children[0].tagName === "DIV") {
    container = container.children[0];
  }
  const clean = (s) => (s || "").toString().split(" ").filter(Boolean).slice(0, 4).join(" ");
  const out = [];
  const walk = (el, depth) => {
    for (const child of el.children) {
      if (!(child instanceof HTMLElement)) continue;
      const r = child.getBoundingClientRect();
      const tag = child.tagName.toLowerCase();
      if (r.height < 40 && tag !== "header" && tag !== "footer") continue;
      const cls = clean(child.className);
      const isSection = /section|hero|footer|header|container|Section|Hero|Footer|Banner|community|Community/i.test(cls) || tag === "section" || tag === "header" || tag === "footer";
      if (isSection && r.height > 80) {
        out.push({
          tag,
          classes: child.className?.toString().slice(0, 100),
          top: Math.round(r.top + window.scrollY),
          height: Math.round(r.height),
          text: child.textContent?.trim().replace(/\s+/g, " ").slice(0, 120),
        });
      } else if (depth < 3) {
        walk(child, depth + 1);
      }
    }
  };
  walk(container, 0);
  return { containerClass: container.className?.toString(), sections: out };
});

writeFileSync(`${outDir}/sections.json`, JSON.stringify(sections, null, 2));
console.log("container:", sections.containerClass);
console.log("section count:", sections.sections.length);
sections.sections.forEach((s) => console.log(`  ${s.top}px h${s.height} [${s.classes}] ${s.text?.slice(0, 60)}`));

await browser.close();
