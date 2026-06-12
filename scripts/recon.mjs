// Phase 1 reconnaissance harness for cloning a website with Playwright.
// Usage: node scripts/recon.mjs <url>
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const url = process.argv[2] || "https://www.raycast.com";
const outDir = "docs/research/raycast.com";
const refDir = "docs/design-references";
mkdirSync(outDir, { recursive: true });
mkdirSync(refDir, { recursive: true });

const GLOBAL_EXTRACT = () => {
  const sample = [...document.querySelectorAll("*")].slice(0, 400);
  const fontFamilies = [...new Set(sample.map((el) => getComputedStyle(el).fontFamily))];
  const colorSet = new Set();
  const bgSet = new Set();
  sample.forEach((el) => {
    const cs = getComputedStyle(el);
    if (cs.color) colorSet.add(cs.color);
    if (cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)") bgSet.add(cs.backgroundColor);
  });
  const bodyCs = getComputedStyle(document.body);
  const htmlCs = getComputedStyle(document.documentElement);
  return {
    title: document.title,
    lang: document.documentElement.lang,
    bodyBg: bodyCs.backgroundColor,
    bodyColor: bodyCs.color,
    bodyFont: bodyCs.fontFamily,
    bodyFontSize: bodyCs.fontSize,
    htmlBg: htmlCs.backgroundColor,
    fontFamilies,
    colors: [...colorSet],
    backgrounds: [...bgSet],
    fontLinks: [...document.querySelectorAll('link[rel="stylesheet"], link[rel="preconnect"], link[href*="font"]')].map((l) => l.href),
    favicons: [...document.querySelectorAll('link[rel*="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')].map((l) => ({ rel: l.rel, href: l.href, sizes: l.sizes?.toString() })),
    meta: {
      description: document.querySelector('meta[name="description"]')?.content,
      ogTitle: document.querySelector('meta[property="og:title"]')?.content,
      ogDescription: document.querySelector('meta[property="og:description"]')?.content,
      ogImage: document.querySelector('meta[property="og:image"]')?.content,
      themeColor: document.querySelector('meta[name="theme-color"]')?.content,
    },
  };
};

const ASSET_EXTRACT = () => {
  const abs = (s) => { try { return new URL(s, location.href).href; } catch { return s; } };
  return {
    images: [...document.querySelectorAll("img")].map((img) => ({
      src: img.currentSrc || img.src,
      srcset: img.srcset,
      alt: img.alt,
      width: img.naturalWidth,
      height: img.naturalHeight,
      parentClasses: img.parentElement?.className?.toString().slice(0, 80),
      position: getComputedStyle(img).position,
      zIndex: getComputedStyle(img).zIndex,
    })).filter((i) => i.src),
    videos: [...document.querySelectorAll("video")].map((v) => ({
      src: abs(v.src || v.querySelector("source")?.src || ""),
      poster: v.poster,
      autoplay: v.autoplay, loop: v.loop, muted: v.muted,
    })),
    backgroundImages: [...new Set([...document.querySelectorAll("*")].map((el) => getComputedStyle(el).backgroundImage).filter((bg) => bg && bg !== "none" && bg.includes("url(")))],
    svgCount: document.querySelectorAll("svg").length,
  };
};

const TOPOLOGY_EXTRACT = () => {
  const main = document.querySelector("main") || document.body;
  const sections = [...main.children].map((el, i) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      index: i,
      tag: el.tagName.toLowerCase(),
      id: el.id,
      classes: el.className?.toString().slice(0, 120),
      top: Math.round(r.top + window.scrollY),
      height: Math.round(r.height),
      position: cs.position,
      bg: cs.backgroundColor,
      textPreview: el.textContent?.trim().replace(/\s+/g, " ").slice(0, 160),
    };
  });
  const nav = document.querySelector("header, nav");
  return {
    pageHeight: document.body.scrollHeight,
    sections,
    nav: nav ? { tag: nav.tagName.toLowerCase(), classes: nav.className?.toString().slice(0, 120), position: getComputedStyle(nav).position } : null,
  };
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
console.log("navigating", url);
await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(2500);

// scroll through to trigger lazy content
await page.evaluate(async () => {
  await new Promise((resolve) => {
    let y = 0;
    const step = () => {
      window.scrollBy(0, 600);
      y += 600;
      if (y < document.body.scrollHeight) setTimeout(step, 120);
      else { window.scrollTo(0, 0); resolve(); }
    };
    step();
  });
});
await page.waitForTimeout(2000);

const global = await page.evaluate(GLOBAL_EXTRACT);
const assets = await page.evaluate(ASSET_EXTRACT);
const topology = await page.evaluate(TOPOLOGY_EXTRACT);

writeFileSync(`${outDir}/global.json`, JSON.stringify(global, null, 2));
writeFileSync(`${outDir}/assets.json`, JSON.stringify(assets, null, 2));
writeFileSync(`${outDir}/topology.json`, JSON.stringify(topology, null, 2));

await page.screenshot({ path: `${refDir}/raycast-desktop-full.png`, fullPage: true });
await page.screenshot({ path: `${refDir}/raycast-desktop-hero.png`, fullPage: false });

// mobile
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(1500);
await page.screenshot({ path: `${refDir}/raycast-mobile-full.png`, fullPage: true });

await browser.close();
console.log("recon done");
console.log("sections:", topology.sections.length, "images:", assets.images.length, "videos:", assets.videos.length, "svgs:", assets.svgCount);
