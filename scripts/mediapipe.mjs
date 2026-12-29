// Copies MediaPipe's face-tracking runtime (WASM) from node_modules into public/mediapipe/wasm,
// so /try-on loads it from this site and never from a Google CDN. Runs before `dev` and `build`.
// The face model itself (public/mediapipe/face_landmarker.task) is kept in git: it is not on npm.
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const to = join(root, "public", "mediapipe", "wasm");
const files = ["vision_wasm_internal.js", "vision_wasm_internal.wasm"];

if (!existsSync(from)) {
  console.error("[mediapipe] @mediapipe/tasks-vision is missing: run npm install");
  process.exit(1);
}
mkdirSync(to, { recursive: true });
for (const f of files) {
  const src = join(from, f), dest = join(to, f);
  if (existsSync(dest) && statSync(dest).size === statSync(src).size) continue;
  copyFileSync(src, dest);
  console.log(`[mediapipe] copied ${f}`);
}
