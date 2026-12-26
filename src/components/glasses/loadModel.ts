import type { FrameId } from "./frames";
import { unpack, type Model, type PackedModel } from "./model";

/** Mesh resolution in cm. "fine" is for still images, "live" for the page. */
export const STEP = { fine: 0.028, live: 0.028 } as const;

const cache = new Map<string, Promise<Model>>();

/** Build (once) and return a frame's model. Runs in a Web Worker when possible. */
export function loadModel(id: FrameId, quality: keyof typeof STEP = "live"): Promise<Model> {
  const key = `${id}:${STEP[quality]}`;
  let p = cache.get(key);
  if (p) return p;

  const fallback = () => {
    console.warn(`[glasses] Web Worker unavailable, building ${id} on the main thread`);
    return import("./build").then((m) => m.buildModel(id, STEP[quality]));
  };
  p = new Promise<Model>((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./glasses.worker.ts", import.meta.url), { type: "module" });
    } catch {
      fallback().then(resolve, reject);
      return;
    }
    worker.onmessage = (e: MessageEvent<PackedModel>) => {
      resolve(unpack(e.data));
      worker.terminate();
    };
    worker.onerror = () => {
      worker.terminate();
      fallback().then(resolve, reject);
    };
    worker.postMessage({ id, step: STEP[quality] });
  });
  cache.set(key, p);
  return p;
}
