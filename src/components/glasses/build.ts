import type { FrameId } from "./frames";
import type { Model } from "./model";
import { buildAgdal } from "./models/agdal";
import { buildAtlas } from "./models/atlas";
import { buildMidnight } from "./models/midnight";

/** step: mesh resolution in cm for the SDF frames (smaller = finer and slower) */
export function buildModel(id: FrameId, step: number): Model {
  switch (id) {
    case "atlas":
      return buildAtlas();
    case "midnight":
      return buildMidnight(step);
    case "agdal":
      return buildAgdal(step);
  }
}
