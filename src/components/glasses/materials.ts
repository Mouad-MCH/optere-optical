import * as THREE from "three";
import type { Colour, Finish, MatKey } from "./frames";

// Small seeded random, so the tortoise pattern is the same on every render (stable hero images).
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

let tortoiseTexture: THREE.CanvasTexture | null = null;

/** Tortoise-shell pattern painted on a canvas: amber base with dark and light blotches. Tiles with no seams. */
function tortoise(): THREE.CanvasTexture {
  if (tortoiseTexture) return tortoiseTexture;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rand = seeded(7);

  ctx.fillStyle = "#7a4520";
  ctx.fillRect(0, 0, size, size);
  ctx.filter = "blur(7px)";
  const tones = ["#2a1208", "#3b1a0b", "#4a230e", "#a5662b", "#c48a3f", "#d9a24f"];
  for (let i = 0; i < 170; i++) {
    const x = rand() * size, y = rand() * size, r = 10 + rand() * 46;
    ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
    ctx.globalAlpha = 0.45 + rand() * 0.5;
    const ry = r * (0.5 + rand() * 0.6), rot = rand() * Math.PI;
    for (const dx of [-size, 0, size])
      for (const dy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy, r, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  ctx.globalAlpha = 1;
  ctx.filter = "none";

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 2.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tortoiseTexture = tex;
  return tex;
}

/**
 * Glass from Midnight: see-through at the centre, denser at the edges, with bright reflections.
 * Returns two materials (back faces first, then front faces) so the lens reads as a solid piece.
 */
function glass(color: string, face: number, edge: number, pow = 1.5, rough = 0.03, glow = 0.1): THREE.Material[] {
  const make = (side: THREE.Side) => {
    const m = new THREE.MeshPhysicalMaterial({
      color, roughness: rough, metalness: 0, ior: 1.5, transparent: true, depthWrite: false, side, envMapIntensity: 1.1,
    });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),${pow.toFixed(2)});
      float a0=mix(${face.toFixed(3)},${edge.toFixed(3)},fr);
      vec3 sp=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
      vec3 df=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+diffuse*${glow.toFixed(3)};
      float al=clamp(a0+dot(sp,vec3(.33))*.8,0.,1.);
      outgoingLight=(df*a0+sp*.9)/max(al,.001);diffuseColor.a=al;
      #include <opaque_fragment>`,
      );
    };
    m.customProgramCacheKey = () => [face, edge, pow, glow].join();
    return m;
  };
  return [make(THREE.BackSide), make(THREE.FrontSide)];
}

function fromFinish(f: Finish, key: MatKey): THREE.Material | THREE.Material[] {
  switch (f.kind) {
    case "metal":
      return new THREE.MeshPhysicalMaterial({ color: f.color, roughness: f.roughness ?? 0.16, metalness: 1 });
    case "acetate":
      return new THREE.MeshPhysicalMaterial({
        color: f.pattern ? "#ffffff" : f.color,
        map: f.pattern ? tortoise() : null,
        roughness: 0.22,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
      });
    case "glass":
      if (key === "pad") return glass(f.color, f.face, f.edge, 1.6, 0.15, 0.1);
      // clear optical lenses get no glow, so they stay crisp instead of milky
      return glass(f.color, f.face, f.edge, 1.5, 0.03, f.face < 0.2 ? 0 : 0.1);
  }
}

export type MaterialSet = Partial<Record<MatKey, THREE.Material | THREE.Material[]>>;

export function createMaterials(colour: Colour): MaterialSet {
  const set: MaterialSet = {};
  for (const [key, finish] of Object.entries(colour.finish) as [MatKey, Finish][]) {
    set[key] = fromFinish(finish, key);
  }
  return set;
}

export function disposeMaterials(set: MaterialSet) {
  for (const m of Object.values(set)) {
    for (const one of Array.isArray(m) ? m : [m]) one?.dispose();
  }
}
