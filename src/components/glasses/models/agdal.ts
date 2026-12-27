// Agdal: a browline frame. Thick acetate brows on top, a thin metal rim around each lens,
// metal bridge and nose pads, rivets on the brows. Built with the Midnight toolkit. Units: centimetres.
import * as THREE from "three";
import { ModelBuilder, type Model } from "../model";
import { box3, clamp, knurl, lensGeo, lensSdf, mesh, planarUV, radial, slab, smax, smin, superLens, sweep, type LensShape } from "../sdf";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const CX = 3.05; // lens centre
const WRAP = 0.012; // face curve
/** The classic browline lens: a wide, nearly flat top and a smooth U-shaped bottom. */
const LENS: LensShape = superLens(2.3, 1.62, 1.8, 5, 2.4, 0.1);
const BROW_HALF = 0.2; // brow half thickness, front to back
const HX = CX + 2.62, HY = 0.72; // hinge block, x and y

/** the brow seen from the front (2D), x = distance from the middle */
function brow2(x: number, y: number) {
  const lx = x - CX;
  const l = lensSdf(LENS, lx, y);
  const u = clamp((lx + 2.3) / 4.7, 0, 1); // 0 = nose side, 1 = outer side
  let d = l - (0.32 + 0.16 * u); // the lens outline grown outwards, thicker towards the outside
  d = smax(d, 0.6 - 0.55 * u - y, 0.25); // keep only the top: the cut line dips towards the outside
  return smax(d, -l, 0.05); // hole for the lens
}

function browSdf(X: number, y: number, z: number) {
  const x = Math.abs(X);
  z += WRAP * x * x;
  let d = slab(brow2(x, y), z, BROW_HALF, 0.1);
  d = smin(d, box3(x - HX, y - HY, z + 0.42, 0.16, 0.26, 0.5, 0.07), 0.14); // block running back to the hinge
  return d;
}

/** middle of the brow band at a given x, for placing rivets */
function browMid(x: number): number {
  let top = NaN, bottom = NaN;
  for (let y = 2.6; y > -0.5; y -= 0.01) {
    const inside = brow2(x, y) < 0;
    if (inside && Number.isNaN(top)) top = y;
    if (!inside && !Number.isNaN(top)) {
      bottom = y;
      break;
    }
  }
  return (top + bottom) / 2;
}

export function buildAgdal(step = 0.028): Model {
  const start = performance.now();
  const b = new ModelBuilder();

  // ---------- acetate brows ----------
  const brow = b.anchor(b.part("Brows", [0, 2.0, 1.0]), CX + 0.8, 1.9, BROW_HALF - WRAP * (CX + 0.8) ** 2);
  b.put(brow, planarUV(mesh(browSdf, [-6.15, -0.5, -1.5], [6.15, 2.45, 0.4], step), "xy"), "frame");

  // rivets on the brow fronts, two each side
  const rivets = b.part("Rivets", [0, 0, 1.1], brow);
  const rx = CX + 1.55;
  b.anchor(rivets, rx, browMid(rx), BROW_HALF - WRAP * rx * rx);
  for (const s of [1, -1]) {
    for (const lx of [1.55, 2.15]) {
      const x = CX + lx, y = browMid(x), z = BROW_HALF - WRAP * x * x;
      b.put(rivets, new THREE.SphereGeometry(1, 24, 14).scale(0.11, 0.11, 0.05), "accent", [s * x, y, z]);
    }
  }

  // ---------- metal rims + bridge ----------
  const rims = b.anchor(b.part("Rims + bridge", [0, 0.4, 1.6]), CX + 0.3, -1.8, -WRAP * CX * CX);
  const ring = radial(LENS, 0.05);
  /** world x of the rim wire on the nose side, at height y */
  const innerX = (y: number) => {
    let best = ring[0];
    for (const p of ring) if (p[0] < 0 && Math.abs(p[1] - y) < Math.abs(best[1] - y)) best = p;
    return CX + best[0];
  };
  for (const s of [1, -1]) {
    const pts = ring.map(([x, y]) => {
      const X = s * (CX + x);
      return V(X, y, -WRAP * X * X);
    });
    b.put(rims, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, "centripetal"), 320, 0.065, 12, true), "accent");
  }
  b.put(
    rims,
    // the bridge ends exactly on the rim wire on each side
    sweep(new THREE.QuadraticBezierCurve3(V(-innerX(0.66), 0.66, 0), V(0, 1.2, 0.2), V(innerX(0.66), 0.66, 0)).getPoints(16), () => [0.08, 0.11], { n: 4, seg: 60, ring: 24, round: 0.06 }),
    "accent",
  );

  // ---------- lenses ----------
  for (const s of [1, -1]) {
    const gl = b.anchor(b.part("Lenses", [s * 0.45, 0.6, 3.9]), s * (CX + 0.5), -0.4, -WRAP * CX * CX);
    b.put(gl, lensGeo(LENS, s, CX, WRAP, 0.1), "lens");
  }

  // ---------- nose pads on wire arms coming off the rims ----------
  const gp = b.anchor(b.part("Nose pads", [0, -1.1, 0.4]), 0.72, -0.5, -0.62);
  for (const s of [1, -1]) {
    const x0 = innerX(-0.1); // the wire starts on the rim
    b.put(gp, sweep([V(s * x0, -0.1, -WRAP * x0 * x0), V(s * 0.68, -0.15, -0.45), V(s * 0.64, -0.36, -0.72), V(s * 0.76, -0.46, -0.66)], () => [0.03, 0.03], { n: 2, ring: 12, seg: 40, round: 0.03 }), "accent");
    b.put(gp, new THREE.SphereGeometry(1, 40, 28).scale(0.09, 0.46, 0.24), "pad", [s * 0.72, -0.5, -0.62], [0.12, s * -0.5, s * 0.24]);
  }

  // ---------- acetate arms with a metal hinge ----------
  const HZ = -0.42 - WRAP * HX * HX - 0.5; // back face of the hinge block
  for (const s of [1, -1]) {
    const A = b.fold(b.at(b.part("Arms", [s * 1.6, 1, -2.4]), s * HX, HY, HZ), s as 1 | -1);
    b.anchor(A, 0, 0, -6);
    const p = [V(0, 0, 0), V(0, 0, -4), V(0, -0.02, -7.0), V(-s * 0.05, -0.38, -9.2), V(-s * 0.16, -1.45, -10.8), V(-s * 0.3, -2.98, -12.1)];
    b.put(A, planarUV(sweep(p, (t) => [0.15 - 0.05 * t, 0.25 - 0.13 * t], { n: 4, seg: 120, ring: 40, round: 0.1 }), "zy"), "arm");
    // hinge barrel and a metal plate on the outside of the arm
    b.put(A, new THREE.CylinderGeometry(0.1, 0.1, 0.46, 32), "steel", [0, 0, 0.06]);
    b.put(A, new THREE.BoxGeometry(0.03, 0.16, 0.9), "accent", [s * 0.15, 0, -0.7]);
    const sc = b.anchor(b.part("Screws", [0, 1.1, 0], A), 0, 0.31, 0.06);
    b.put(sc, knurl(0.15, 0.16), "steel", [0, 0.31, 0.06]);
    b.put(sc, new THREE.CylinderGeometry(0.045, 0.045, 0.5, 16), "steel", [0, 0.06, 0.06]);
  }

  return b.done(0.1, 0.4, start);
}
