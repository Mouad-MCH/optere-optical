// Builds a glasses model off the main thread, so the page never freezes while the shapes are meshed.
import { buildModel } from "./build";
import type { FrameId } from "./frames";
import { pack } from "./model";

self.onmessage = (e: MessageEvent<{ id: FrameId; step: number }>) => {
  const { packed, transfer } = pack(buildModel(e.data.id, e.data.step));
  (self as unknown as Worker).postMessage(packed, transfer);
};
