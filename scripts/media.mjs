// Turns the raw AI images and videos in media/raw/ into web files (see docs/PROMPTS.md).
//
//   photos → public/media/img/<name>-<width>.avif + .webp   (in git)
//   reels  → public/media/reels/<name>.webm (AV1) + .mp4 (H.264), 720×1280, ≤ 1.5 MB   (not in git)
//            public/media/reels/<name>.webp poster, frame 0 of the clip   (in git)
//   list   → src/content/media.json: what is done, read by <Photo> and the reels.
//            Anything not in it keeps its /placeholder file, so assets can arrive one at a time.
//
// Usage:   npm run media              do the new or changed files only
//          npm run media -- --force   redo everything
// Options: --raw <dir>   read from another folder (default media/raw)
//          --out <dir>   write somewhere else (the list goes in <dir>/media.json), for tests

import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import sharp from "sharp";

const run = promisify(execFile);

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};
const FORCE = args.includes("--force");
const RAW = path.resolve(flag("--raw") ?? "media/raw");
const OUT = flag("--out") ? path.resolve(flag("--out")) : null;
const IMG_DIR = path.join(OUT ?? "public", "media", "img");
const REEL_DIR = path.join(OUT ?? "public", "media", "reels");
const LIST = OUT ? path.join(OUT, "media.json") : path.resolve("src/content/media.json");

// Widths are the largest size each photo is shown at, ×2 for sharp screens.
// `crop` is where sharp keeps the picture when the raw file is a different shape:
// "attention" follows the face / detail, "centre" keeps the middle (try-on points depend on it).
const portrait = { ratio: 4 / 5, widths: [480, 800, 1200], crop: "attention" };
const step = { ratio: 1, widths: [240, 480], crop: "attention" };
const review = { ratio: 1, widths: [96, 192], crop: "attention" };

const PHOTOS = {
  "grid-atlas": portrait,
  "grid-midnight": portrait,
  "grid-agdal": portrait,
  "grid-aviator": portrait,
  "grid-square": portrait,
  "grid-clear": portrait,
  "tryon-face": { ratio: 3 / 4, widths: [400, 800], crop: "centre" },
  "step-1-eyetest": step,
  "step-2-frame": step,
  "step-3-lab": step,
  "step-4-ships": step,
  "review-1": review,
  "review-2": review,
  "review-3": review,
  "review-4": review,
  "cta-group": { ratio: 2, widths: [800, 1600, 2400], crop: "centre" },
  "shop-interior": { ratio: 4 / 3, widths: [400, 800], crop: "attention" },
};
const REELS = ["reel-1", "reel-2", "reel-3", "reel-4", "reel-5"];

const PHOTO_EXT = [".jpg", ".jpeg", ".png", ".webp"];
const VIDEO_EXT = [".mp4", ".mov", ".webm", ".mkv"];

// Video: 720×1280, max 8 s, max 30 fps, 8-bit 4:2:0 (Reels.tsx announces av01.0.05M.08).
const VIDEO = { width: 720, height: 1280, seconds: 8, fps: 30, maxBytes: 1.5 * 1024 * 1024 };
const AV1_CRF = [36, 40, 44, 48, 52];
const H264_CRF = [26, 29, 32, 35, 38];

const kb = (n) => `${Math.round(n / 1024)} KB`;

async function find(dir, name, exts) {
  const files = await readdir(dir);
  const hits = files.filter((f) => path.parse(f).name === name && exts.includes(path.extname(f).toLowerCase()));
  if (hits.length > 1) console.warn(`  ! ${name}: found ${hits.join(" and ")}, using ${hits[0]}. Delete the one you don't want.`);
  return hits.length ? path.join(dir, hits[0]) : null;
}

/**
 * A short fingerprint of the raw file and its settings. A file is redone when it changes,
 * even if it was swapped for an older one (copying keeps the old date, so dates can't be trusted).
 */
async function fingerprint(src, settings) {
  return createHash("sha1").update(await readFile(src)).update(JSON.stringify(settings)).digest("hex").slice(0, 12);
}

/** true when this exact raw file was already made and every output is still there */
function fresh(done, hash, outs) {
  return !FORCE && done?.hash === hash && outs.every((o) => existsSync(o));
}

/** write to a .part file first, so a stopped run never leaves a half file that looks done */
async function commit(part, final) {
  await rm(final, { force: true });
  await rename(part, final);
}

// ---------- photos ----------

async function photo(name, spec, src, done) {
  const outs = spec.widths.flatMap((w) => ["avif", "webp"].map((f) => path.join(IMG_DIR, `${name}-${w}.${f}`)));
  const base = sharp(src, { failOn: "none" }).rotate(); // rotate = follow the camera's EXIF turn
  const meta = await base.metadata();
  const [w0, h0] = meta.orientation >= 5 ? [meta.height, meta.width] : [meta.width, meta.height];

  // biggest box of the right shape that fits in the raw file
  const boxW = Math.min(w0, Math.round(h0 * spec.ratio));
  const widths = spec.widths.filter((w, k) => k === 0 || w <= boxW);
  const height = (w) => Math.round(w / spec.ratio);

  const hash = await fingerprint(src, spec);
  const entry = { widths, ratio: spec.ratio, hash };
  if (fresh(done, hash, outs.filter((o) => widths.some((w) => o.includes(`-${w}.`))))) return { entry, skipped: true };

  if (widths.length < spec.widths.length) {
    console.warn(`  ! ${name}: raw file is only ${w0}×${h0}, skipping the ${spec.widths.filter((w) => !widths.includes(w)).join(", ")} px sizes`);
  }

  let bytes = 0;
  for (const w of widths) {
    const resized = base.clone().resize(w, height(w), { fit: "cover", position: spec.crop === "centre" ? "centre" : sharp.strategy.attention });
    for (const [fmt, opts] of [
      ["avif", { quality: 52, effort: 6 }],
      ["webp", { quality: 78, effort: 6 }],
    ]) {
      const final = path.join(IMG_DIR, `${name}-${w}.${fmt}`);
      const part = `${final}.part`;
      await resized.clone().toFormat(fmt, opts).toFile(part);
      bytes += (await stat(part)).size;
      await commit(part, final);
    }
  }
  console.log(`  ✓ ${name}  ${widths.join(" / ")} px  (${kb(bytes)} for all sizes)`);
  return { entry, skipped: false };
}

// ---------- reels ----------

async function probe(src) {
  const { stdout } = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate:format=duration", "-of", "json", src]);
  const info = JSON.parse(stdout);
  const [a, b] = (info.streams?.[0]?.r_frame_rate ?? "30/1").split("/").map(Number);
  return { fps: b ? a / b : 30, duration: Number(info.format?.duration ?? VIDEO.seconds) };
}

async function encode(src, final, codec, crfs, filter) {
  const part = final.replace(/(\.\w+)$/, ".part$1"); // ffmpeg picks the format from the extension
  for (const crf of crfs) {
    const common = ["-y", "-v", "error", "-i", src, "-t", String(VIDEO.seconds), "-vf", filter, "-an", "-pix_fmt", "yuv420p"];
    const opts =
      codec === "av1"
        ? ["-c:v", "libsvtav1", "-preset", "6", "-crf", String(crf), "-g", "60"]
        : ["-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-profile:v", "high", "-movflags", "+faststart"];
    await run("ffmpeg", [...common, ...opts, part], { maxBuffer: 1 << 24 });
    const size = (await stat(part)).size;
    if (size <= VIDEO.maxBytes || crf === crfs.at(-1)) {
      if (size > VIDEO.maxBytes) console.warn(`  ! ${path.basename(final)} is still ${kb(size)} at the lowest quality`);
      await commit(part, final);
      return { size, crf };
    }
  }
}

async function reel(name, src, done) {
  const webm = path.join(REEL_DIR, `${name}.webm`);
  const mp4 = path.join(REEL_DIR, `${name}.mp4`);
  const poster = path.join(REEL_DIR, `${name}.webp`);
  const hash = await fingerprint(src, VIDEO);
  const entry = { hash };
  if (fresh(done, hash, [webm, mp4, poster])) return { entry, skipped: true };

  const { fps, duration } = await probe(src);
  const rate = Math.min(fps, VIDEO.fps);
  const { width: W, height: H } = VIDEO;
  const filter = `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,fps=${rate.toFixed(3)}`;

  const av1 = await encode(src, webm, "av1", AV1_CRF, filter);
  const h264 = await encode(src, mp4, "h264", H264_CRF, filter);

  // poster = frame 0 of the finished clip, so the switch from poster to video doesn't jump
  const { stdout } = await run("ffmpeg", ["-v", "error", "-i", mp4, "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"], {
    encoding: "buffer",
    maxBuffer: 1 << 26,
  });
  const part = `${poster}.part`;
  await sharp(stdout).webp({ quality: 72, effort: 6 }).toFile(part);
  const posterSize = (await stat(part)).size;
  await commit(part, poster);

  const secs = Math.min(duration, VIDEO.seconds).toFixed(1);
  console.log(`  ✓ ${name}  ${secs} s @ ${Math.round(rate)} fps  webm ${kb(av1.size)} (crf ${av1.crf}) · mp4 ${kb(h264.size)} (crf ${h264.crf}) · poster ${kb(posterSize)}`);
  return { entry, skipped: false };
}

// ---------- main ----------

async function main() {
  try {
    await run("ffmpeg", ["-version"]);
    await run("ffprobe", ["-version"]);
  } catch {
    console.error("ffmpeg / ffprobe not found. Install it (Windows: winget install Gyan.FFmpeg) and open a new terminal.");
    process.exit(1);
  }
  if (!existsSync(RAW)) {
    console.error(`No raw folder at ${RAW}. Put the files from docs/PROMPTS.md there first.`);
    process.exit(1);
  }
  await mkdir(IMG_DIR, { recursive: true });
  await mkdir(REEL_DIR, { recursive: true });

  const list = existsSync(LIST) ? JSON.parse(await readFile(LIST, "utf8")) : {};
  list.photos ??= {};
  list.reels ??= {};
  const missing = [];
  let done = 0;
  let skipped = 0;

  console.log(`Raw: ${path.relative(process.cwd(), RAW) || "."}`);
  console.log("\nPhotos");
  for (const [name, spec] of Object.entries(PHOTOS)) {
    const src = await find(RAW, name, PHOTO_EXT);
    if (!src) {
      missing.push(name);
      continue;
    }
    const r = await photo(name, spec, src, list.photos[name]);
    list.photos[name] = r.entry;
    if (r.skipped) skipped++;
    else done++;
  }

  console.log("\nReels");
  for (const name of REELS) {
    const src = await find(RAW, name, VIDEO_EXT);
    if (!src) {
      missing.push(name);
      continue;
    }
    const r = await reel(name, src, list.reels[name]);
    list.reels[name] = r.entry;
    if (r.skipped) skipped++;
    else done++;
  }

  // files in raw/ that match no name in PROMPTS.md (likely a typo)
  const known = new Set([...Object.keys(PHOTOS), ...REELS]);
  const stray = (await readdir(RAW, { withFileTypes: true }))
    .filter((e) => e.isFile() && !known.has(path.parse(e.name).name) && !e.name.startsWith("."))
    .map((e) => e.name);

  // keep the list in a fixed order so git diffs stay small
  const sorted = {
    photos: Object.fromEntries(Object.keys(PHOTOS).filter((k) => list.photos[k]).map((k) => [k, list.photos[k]])),
    reels: Object.fromEntries(REELS.filter((k) => list.reels[k]).map((k) => [k, list.reels[k]])),
  };
  await writeFile(LIST, JSON.stringify(sorted, null, 2) + "\n");

  console.log(`\n${done} made, ${skipped} already up to date, ${missing.length} of ${known.size} not in ${path.basename(RAW)}/ yet.`);
  if (missing.length) console.log(`Missing: ${missing.join(", ")}`);
  if (stray.length) console.log(`Unknown names (check the spelling in docs/PROMPTS.md): ${stray.join(", ")}`);
  if (done) console.log(`Updated ${path.relative(process.cwd(), LIST)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
