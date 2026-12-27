// Renders the 9 hero images (3 frames × 3 colours) from /studio as transparent WebP files.
// `npm run shots -- lab` renders the same 9 with all parts apart, for The Lab's still version.
// `npm run shots -- front` renders them straight on and trimmed to the frame, for the try-on teaser.
//
// Usage: start the site first (`npm run dev`), then in a second terminal: `npm run shots`
// Options (env): BASE_URL (default http://localhost:3000), BROWSER_PATH (Edge/Chrome exe),
//                ONLY=atlas-silver,midnight-gold  (render just these)

import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";
import sharp from "sharp";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const LAB = process.argv[2] === "lab";
const FRONT = process.argv[2] === "front";
const OUT_DIR = path.resolve(LAB ? "public/lab" : FRONT ? "public/front" : "public/hero");
const WIDTH = 1600;
const HEIGHT = 1000;
const QUALITY = 0.85;

const shots = [
  ["atlas", ["silver", "gold", "black"]],
  ["midnight", ["steel", "gold", "black"]],
  ["agdal", ["tortoise", "black", "olive"]],
].flatMap(([f, cs]) => cs.map((c) => `${f}-${c}`));

const only = process.env.ONLY?.split(",").map((s) => s.trim());
const list = only ? shots.filter((s) => only.includes(s)) : shots;

const browserCandidates = [
  process.env.BROWSER_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const executablePath = browserCandidates.find((p) => existsSync(p));
if (!executablePath) {
  console.error("No Edge or Chrome found. Set BROWSER_PATH to your browser's .exe.");
  process.exit(1);
}

try {
  await fetch(`${BASE_URL}/studio`);
} catch {
  console.error(`The site isn't running at ${BASE_URL}. Run \`npm run dev\` first.`);
  process.exit(1);
}

await mkdir(OUT_DIR, { recursive: true });
const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars"],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.error("  page error:", e.message));

  for (const id of list) {
    await page.goto(`${BASE_URL}/studio?shot=${id}${LAB ? "&explode=1" : ""}${FRONT ? "&front=1" : ""}`, { waitUntil: "networkidle0" });
    await page.waitForFunction(() => window.__shotReady === true, { timeout: 180_000 });
    const dataUrl = await page.evaluate((q) => window.__capture(q), QUALITY);
    let buf = Buffer.from(dataUrl.split(",")[1], "base64");
    // front shots are cut to the frame itself, so the page can line them up with a face
    if (FRONT) buf = await sharp(buf).trim().resize({ width: 640 }).webp({ quality: 82 }).toBuffer();
    const file = path.join(OUT_DIR, `${id}.webp`);
    await writeFile(file, buf);
    const ms = await page.evaluate(() => window.__buildMs);
    console.log(`${id}.webp  ${(buf.length / 1024).toFixed(0)} KB  (built in ${ms} ms)`);
  }
} finally {
  await browser.close();
}
