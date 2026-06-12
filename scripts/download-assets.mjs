// Download curated assets from raycast.com to public/images.
import { mkdirSync, createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";

const BASE = "https://www.raycast.com/_next/static/media/";
const EXT = "https://misc-assets.raycast.com/extension-cards/";
const YT = "https://i.ytimg.com/vi/";

mkdirSync("public/images", { recursive: true });
mkdirSync("public/images/extensions", { recursive: true });
mkdirSync("public/images/avatars", { recursive: true });
mkdirSync("public/images/youtube", { recursive: true });

// [url, localPath]
const media = [
  "featureBackground.7492bde9.png",
  "isolatedCube.0cfa31f6.png",
  "quick-ai-mobile.a1c4047f.png",
  "snippets-blue-glass.3f8eb367.png",
  "quicklinks-showcase.4179f21c.png",
  "raycast-notes.d46cb687.png",
  "flight-tracker.41d98c94.png",
  "calculator.d0b6fc01.png",
  "file-search.cc18c68b.png",
  "window-management.42db743b.png",
  "translator.5ac0ae60.png",
  "focus.4af7b56f.png",
  "emoji-picker.fd3ad392.png",
  "schedule.ff46670c.png",
  "reminders.68fbffbc.png",
  "screenshot-search.bf4d4d93.png",
  "script-commands.9e5497a7.png",
  "community-background.31147d7b.png",
  "more-extensions.8dc6c008.png",
  "notion.13382e38.png",
  "guillermo.1ede87e2.png",
  "mkbhd.3978890d.jpg",
  "adamwathan.7d406127.png",
  "wesbos.9d09a8a6.png",
  "mxstbr.500c6710.png",
  "steventey.cf42b43e.jpeg",
  "AdamWhitcroft.8b7c60bb.jpeg",
];

const extensions = ["linear", "google-translate", "spotify", "arc", "tiny-png", "1password", "jira", "slack", "zoom", "timers", "pomodoro", "notion", "todoist", "google-search", "obsidian", "google-chrome", "cleanshotx"];
const ytIds = ["NZwqx_dS-k0", "W9FPWzorLyI", "6knS3y39f7k", "oy8jtxl7c2I", "qobDloop1bg", "HDQIvbLCF7Y", "yR2hnn7Ghko", "NuIpZoQwuVY"];

const jobs = [];
for (const f of media) {
  const clean = f.replace(/\.[0-9a-f]{8}\./, "."); // strip content hash
  jobs.push([BASE + f, `public/images/${clean}`]);
}
for (const e of extensions) {
  jobs.push([`${EXT}${e}-icon.png`, `public/images/extensions/${e}-icon.png`]);
  jobs.push([`${EXT}${e}-web.png`, `public/images/extensions/${e}-web.png`]);
}
for (const id of ytIds) {
  jobs.push([`${YT}${id}/hqdefault.jpg`, `public/images/youtube/${id}.jpg`]);
}

async function dl([url, out]) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) { console.log("FAIL", res.status, url); return; }
    await pipeline(Readable.fromWeb(res.body), createWriteStream(out));
    console.log("ok", out);
  } catch (e) { console.log("ERR", url, e.message.slice(0, 60)); }
}

async function run() {
  for (let i = 0; i < jobs.length; i += 5) {
    await Promise.all(jobs.slice(i, i + 5).map(dl));
  }
  console.log("download complete:", jobs.length, "files attempted");
}
run();
