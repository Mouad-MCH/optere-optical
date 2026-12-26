// The 3 OPTÈRE frames and their colour combinations.
// The shapes themselves are built in models/*.ts.

export type FrameId = "atlas" | "midnight" | "agdal";

/** Material slots a frame can use. Each frame's builder decides which slots it needs. */
export type MatKey = "frame" | "accent" | "arm" | "steel" | "tip" | "lens" | "pad";

export type Finish =
  | { kind: "metal"; color: string; roughness?: number }
  | { kind: "acetate"; color: string; pattern?: "tortoise" }
  /** see-through at the centre, denser at the edges (from Midnight) */
  | { kind: "glass"; color: string; face: number; edge: number };

export interface Colour {
  id: string;
  name: string;
  /** CSS colour for the UI dot */
  swatch: string;
  /** second colour for the dot (lens or rim), optional */
  swatch2?: string;
  finish: Partial<Record<MatKey, Finish>>;
}

export interface FrameInfo {
  id: FrameId;
  name: string;
  shape: string;
  colours: Colour[];
}

const clearLens: Finish = { kind: "glass", color: "#ffffff", face: 0.06, edge: 0.55 };
const clearPad: Finish = { kind: "glass", color: "#f2f5f8", face: 0.2, edge: 0.8 };
const steel: Finish = { kind: "metal", color: "#d4d8dd", roughness: 0.2 };
const metal = (color: string, roughness = 0.16): Finish => ({ kind: "metal", color, roughness });
const tintLens = (color: string): Finish => ({ kind: "glass", color, face: 0.5, edge: 0.96 });

export const frames: Record<FrameId, FrameInfo> = {
  atlas: {
    id: "atlas",
    name: "Atlas",
    shape: "Round, thin metal",
    colours: [
      { id: "silver", name: "Silver", swatch: "#c8ccd2", finish: { frame: metal("#c8ccd2", 0.2), steel, tip: { kind: "acetate", color: "#1a1a1a" }, lens: clearLens, pad: clearPad } },
      { id: "gold", name: "Gold", swatch: "#d6b46a", finish: { frame: metal("#d6b46a", 0.22), steel, tip: { kind: "acetate", color: "#1a1a1a" }, lens: clearLens, pad: clearPad } },
      { id: "black", name: "Black", swatch: "#2a2b2e", finish: { frame: metal("#2a2b2e", 0.36), steel, tip: { kind: "acetate", color: "#1a1a1a" }, lens: clearLens, pad: clearPad } },
    ],
  },
  midnight: {
    id: "midnight",
    name: "Midnight",
    shape: "Metal sunglasses, side shields",
    colours: [
      {
        id: "steel",
        name: "Steel · Ocean",
        swatch: "#b4bac2",
        swatch2: "#1f6690",
        finish: { frame: metal("#b4bac2", 0.14), accent: metal("#b4bac2", 0.2), arm: metal("#b4bac2"), steel, tip: { kind: "acetate", color: "#0b0c0f" }, lens: tintLens("#1f6690"), pad: clearPad },
      },
      {
        id: "gold",
        name: "Gold · Amber",
        swatch: "#e6b45c",
        swatch2: "#d9821c",
        finish: { frame: metal("#e6b45c", 0.14), accent: metal("#e6b45c", 0.2), arm: metal("#e6b45c"), steel, tip: { kind: "acetate", color: "#5a2a12", pattern: "tortoise" }, lens: tintLens("#d9821c"), pad: clearPad },
      },
      {
        id: "black",
        name: "Black · Smoke",
        swatch: "#23262b",
        swatch2: "#3a3f46",
        finish: { frame: metal("#23262b", 0.3), accent: metal("#23262b", 0.32), arm: metal("#23262b", 0.3), steel, tip: { kind: "acetate", color: "#0b0c0f" }, lens: tintLens("#3a3f46"), pad: clearPad },
      },
    ],
  },
  agdal: {
    id: "agdal",
    name: "Agdal",
    shape: "Browline, acetate + metal",
    colours: [
      {
        id: "tortoise",
        name: "Tortoise · Gold",
        swatch: "#6b3a1a",
        swatch2: "#d6b46a",
        finish: { frame: { kind: "acetate", color: "#7a4520", pattern: "tortoise" }, arm: { kind: "acetate", color: "#7a4520", pattern: "tortoise" }, accent: metal("#d6b46a", 0.2), steel: metal("#d6b46a", 0.2), lens: clearLens, pad: clearPad },
      },
      {
        id: "black",
        name: "Black · Silver",
        swatch: "#141414",
        swatch2: "#c8ccd2",
        finish: { frame: { kind: "acetate", color: "#131313" }, arm: { kind: "acetate", color: "#131313" }, accent: metal("#c8ccd2", 0.18), steel, lens: clearLens, pad: clearPad },
      },
      {
        id: "olive",
        name: "Olive · Gunmetal",
        swatch: "#5a6146",
        swatch2: "#5d646d",
        finish: { frame: { kind: "acetate", color: "#4f5a3c" }, arm: { kind: "acetate", color: "#4f5a3c" }, accent: metal("#5d646d", 0.22), steel: metal("#5d646d", 0.22), lens: clearLens, pad: clearPad },
      },
    ],
  },
};

export const frameIds = Object.keys(frames) as FrameId[];

/** Every frame × colour, e.g. "atlas-silver". Used for the 9 hero images. */
export const allShots = frameIds.flatMap((f) =>
  frames[f].colours.map((c) => ({ frame: f, colour: c.id, id: `${f}-${c.id}` })),
);
