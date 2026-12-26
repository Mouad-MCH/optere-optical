// Shape toolkit ported from "Midnight sunglasses.html".
// Shapes are signed distance functions (SDF): negative inside, positive outside. Units are centimetres.
import * as THREE from "three";

export type P2 = [number, number];
export type Sdf = (x: number, y: number, z: number) => number;

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

/** smooth minimum / maximum: blends two shapes with a fillet of size k */
export const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

/** distance to a polygon */
export function poly(P: P2[], x: number, y: number) {
  let d = 1e9;
  let s = 1;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, ay] = P[i];
    const [bx, by] = P[j];
    const ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
    const dx = wx - ex * t, dy = wy - ey * t;
    d = Math.min(d, dx * dx + dy * dy);
    const a = y >= ay, b = y < by, c = ex * wy > ey * wx;
    if ((a && b && c) || (!a && !b && !c)) s = -s;
  }
  return s * Math.sqrt(d);
}

export const box2 = (x: number, y: number, w: number, h: number, r: number) => {
  const a = Math.abs(x) - w + r, b = Math.abs(y) - h + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
};
export const box3 = (x: number, y: number, z: number, w: number, h: number, d: number, r: number) => {
  const a = Math.abs(x) - w + r, b = Math.abs(y) - h + r, c = Math.abs(z) - d + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r;
};
/** turn a 2D shape into a slab of half-thickness h along z, with rounded edges r */
export const slab = (d: number, z: number, h: number, r: number) => {
  const a = d + r, b = Math.abs(z) - h + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
};

/** A lens outline: a polygon rounded by `round`, or any smooth 2D distance function. */
export interface LensShape {
  poly?: P2[];
  round?: number;
  sdf?: (x: number, y: number) => number;
}
export const lensSdf = (L: LensShape, x: number, y: number) =>
  L.sdf ? L.sdf(x, y) : poly(L.poly!, x, y) - (L.round ?? 0);

/**
 * Smooth lens: a superellipse with half width a, and its own height and squareness above and below the middle.
 * Returns an estimated distance (value divided by its slope), accurate near the edge, which is where it matters.
 */
export function superLens(a: number, top: number, bottom: number, pTop: number, pBottom: number, lift = 0): LensShape {
  return {
    sdf: (x, y) => {
      if (y > 0) y -= lift * clamp(x / a, 0, 1) ** 2; // outer top corner sweeps up a little
      const up = y > 0, b = up ? top : bottom, p = up ? pTop : pBottom;
      const u = Math.abs(x / a) + 1e-9, v = Math.abs(y / b) + 1e-9;
      const g = (u ** p + v ** p) ** (1 / p);
      const k = g ** (1 - p);
      const gx = (k * u ** (p - 1)) / a, gy = (k * v ** (p - 1)) / b;
      return (g - 1) / Math.hypot(gx, gy);
    },
  };
}

/** Surface nets: turns an SDF into a smooth mesh. Each vertex is snapped to the exact surface. */
export function mesh(f: Sdf, min: number[], max: number[], s: number): THREE.BufferGeometry {
  const n = min.map((m, i) => Math.ceil((max[i] - m) / s / 4) * 4 + 1);
  const [nx, ny, nz] = n;
  const nxy = nx * ny;
  const g = new Float32Array(nxy * nz);
  const B = 4, rad = s * B * 0.9;
  // sample coarsely first and skip blocks far from the surface
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const c = f(min[0] + (i + 1.5) * s, min[1] + (j + 1.5) * s, min[2] + (k + 1.5) * s);
        const far = Math.abs(c) > rad * 1.5;
        for (let c3 = k; c3 < Math.min(k + B, nz); c3++)
          for (let b = j; b < Math.min(j + B, ny); b++)
            for (let a = i; a < Math.min(i + B, nx); a++)
              g[a + b * nx + c3 * nxy] = far ? c : f(min[0] + a * s, min[1] + b * s, min[2] + c3 * s);
      }
  const id = new Int32Array(nxy * nz).fill(-1);
  const P: number[] = [], N: number[] = [], I: number[] = [];
  const e = s * 0.12;
  const grad = (x: number, y: number, z: number): [number, number, number] => {
    const a = f(x + e, y, z) - f(x - e, y, z);
    const b = f(x, y + e, z) - f(x, y - e, z);
    const c = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(a, b, c) || 1;
    return [a / l, b / l, c / l];
  };
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const o = i + j * nx + k * nxy;
        let m = 0;
        for (let q = 0; q < 8; q++) if (g[o + (q & 1) + ((q >> 1) & 1) * nx + (q >> 2) * nxy] < 0) m++;
        if (!m || m === 8) continue;
        let x = 0, y = 0, z = 0, c = 0;
        for (let q = 0; q < 8; q++)
          for (const b of [1, 2, 4])
            if (!(q & b)) {
              const r = q | b;
              const u = g[o + (q & 1) + ((q >> 1) & 1) * nx + (q >> 2) * nxy];
              const v = g[o + (r & 1) + ((r >> 1) & 1) * nx + (r >> 2) * nxy];
              if (u < 0 === v < 0) continue;
              const t = u / (u - v);
              x += (q & 1) + (b === 1 ? t : 0);
              y += ((q >> 1) & 1) + (b === 2 ? t : 0);
              z += (q >> 2) + (b === 4 ? t : 0);
              c++;
            }
        x = min[0] + (i + x / c) * s;
        y = min[1] + (j + y / c) * s;
        z = min[2] + (k + z / c) * s;
        let nn: [number, number, number];
        for (let q = 0; q < 3; q++) {
          nn = grad(x, y, z);
          const d = clamp(f(x, y, z), -s * 0.5, s * 0.5);
          x -= nn[0] * d;
          y -= nn[1] * d;
          z -= nn[2] * d;
        }
        nn = grad(x, y, z);
        id[o] = P.length / 3;
        P.push(x, y, z);
        N.push(...nn);
      }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) I.push(a, c, b, a, d, c);
    else I.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = i + j * nx + k * nxy, s0 = g[o] < 0;
        if (s0 !== g[o + 1] < 0) quad(id[o - nx - nxy], id[o - nxy], id[o], id[o - nx], !s0);
        if (s0 !== g[o + nx] < 0) quad(id[o - 1 - nxy], id[o - 1], id[o], id[o - nxy], !s0);
        if (s0 !== g[o + nxy] < 0) quad(id[o - 1 - nx], id[o - nx], id[o], id[o - 1], !s0);
      }
  const G = new THREE.BufferGeometry();
  G.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  G.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  G.setIndex(I);
  return G;
}

/** Points of the lens outline, `off` outside the lens edge (negative = inside). */
export function radial(L: LensShape, off: number, n = 160): P2[] {
  const p: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
    let t = 1.5;
    for (let k = 0; k < 24; k++) t -= (lensSdf(L, c * t, s * t) - off) * 0.9;
    p.push([c * t, s * t]);
  }
  return p;
}

/**
 * A lens with real thickness: domed front and back, curved to follow the face (wrap).
 * side = 1 for the right lens, -1 for the left. cx = lens centre.
 */
export function lensGeo(L: LensShape, side: number, cx: number, wrap: number, dome = 0.14): THREE.BufferGeometry {
  const o = radial(L, -0.03), n = o.length, rings = 18;
  const P: number[] = [], I: number[] = [];
  for (const f of [1, -1])
    for (let r = 0; r <= rings; r++)
      for (const [x, y] of o) {
        const t = r / rings, X = side * (cx + x * t), e = t > 0.96 ? 0 : 1;
        P.push(X, y * t, -wrap * X * X + dome * (1 - t * t) + f * 0.045 * (r === rings ? 0.6 : 1) * (e || 0.8));
      }
  const row = (a: number, b: number, fl: boolean) => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (fl) I.push(a + i, b + j, b + i, a + i, a + j, b + j);
      else I.push(a + i, b + i, b + j, a + i, b + j, a + j);
    }
  };
  const S = side < 0;
  for (let r = 0; r < rings; r++) {
    row(r * n, (r + 1) * n, S);
    row((rings + 1 + r) * n, (rings + 2 + r) * n, !S);
  }
  row(rings * n, (2 * rings + 1) * n, S);
  const G = new THREE.BufferGeometry();
  G.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  G.setIndex(I);
  G.computeVertexNormals();
  return G;
}

interface SweepOpts {
  n?: number; // section squareness (2 = ellipse)
  seg?: number;
  ring?: number;
  t0?: number;
  t1?: number;
  round?: number; // rounded end caps
}
/** Sweep a rounded section along a path; size(t) gives [half width, half height]. */
export function sweep(
  path: THREE.Vector3[],
  size: (t: number) => [number, number],
  { n = 4, seg = 80, ring = 40, t0 = 0, t1 = 1, round = 0.12 }: SweepOpts = {},
): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(path);
  const P: number[] = [], I: number[] = [];
  const len = c.getLength() * (t1 - t0), up = V(0, 1, 0);
  const ts: [number, number][] = [];
  const cap = 10;
  for (let i = 0; i <= cap; i++) ts.push([(i / cap) * round, Math.sin(Math.acos(1 - i / cap))]);
  const mid: [number, number][] = [];
  for (let i = 1; i < seg; i++) mid.push([round + ((len - 2 * round) * i) / seg, 1]);
  const all = [...ts, ...mid, ...ts.slice().reverse().map(([d, k]) => [len - d, k] as [number, number])];
  for (const [d, k] of all) {
    const t = t0 + ((t1 - t0) * d) / len;
    const p = c.getPointAt(clamp(t, 0, 1)), T = c.getTangentAt(clamp(t, 0, 1));
    const S = up.clone().cross(T).normalize(), U = T.clone().cross(S);
    const [w, h] = size((t - t0) / (t1 - t0));
    const ww = Math.max(w - round * (1 - k), 0.0005), hh = Math.max(h - round * (1 - k), 0.0005);
    for (let i = 0; i < ring; i++) {
      const a = (i / ring) * 2 * Math.PI, C = Math.cos(a), Q = Math.sin(a);
      const q = Math.pow(Math.pow(Math.abs(C), n) + Math.pow(Math.abs(Q), n), -1 / n);
      const v = p.clone().addScaledVector(S, C * q * ww).addScaledVector(U, Q * q * hh);
      P.push(v.x, v.y, v.z);
    }
  }
  for (let r = 0; r < all.length - 1; r++)
    for (let i = 0; i < ring; i++) {
      const j = (i + 1) % ring, a = r * ring + i, b = r * ring + j, d = a + ring, e = b + ring;
      I.push(a, b, e, a, e, d);
    }
  for (const [o, f] of [[0, 1], [(all.length - 1) * ring, 0]] as const)
    for (let i = 1; i < ring - 1; i++) {
      if (f) I.push(o, o + i + 1, o + i);
      else I.push(o, o + i, o + i + 1);
    }
  const G = new THREE.BufferGeometry();
  G.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  G.setIndex(I);
  G.computeVertexNormals();
  return G;
}

/** A small straight bar with rounded edges, along z. */
export const bar = (w: number, h: number, d: number, r = 0.05) =>
  sweep([V(0, 0, -d / 2), V(0, 0, 0), V(0, 0, d / 2)], () => [w / 2, h / 2], {
    n: 6,
    seg: 2,
    round: Math.min(r, w / 2.1, h / 2.1),
    ring: 48,
  });

/** Grooved screw cap. */
export function knurl(r: number, h: number, n = 36): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r, r, h, n * 4, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z);
    if (l < 0.001) continue;
    const a = Math.atan2(z, x), y = Math.abs(p.getY(i)) / (h / 2);
    const k = (1 - 0.07 * (0.5 + 0.5 * Math.cos(a * n))) * (y > 0.9 ? 0.88 : 1);
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/** A spring lying along z. */
export function coil(r: number, wire: number, a: number, b: number, turns: number): THREE.BufferGeometry {
  class Helix extends THREE.Curve<THREE.Vector3> {
    getPoint(t: number, target = new THREE.Vector3()) {
      const q = t * turns * 2 * Math.PI;
      return target.set(Math.cos(q) * r, Math.sin(q) * r, a + (b - a) * t);
    }
  }
  return new THREE.TubeGeometry(new Helix(), turns * 18, wire, 8);
}

/** Planar UVs so patterned materials (tortoise) work on SDF and swept meshes. */
export function planarUV(g: THREE.BufferGeometry, axes: "xy" | "zy", scale = 0.25) {
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = (axes === "xy" ? p.getX(i) : p.getZ(i)) * scale;
    uv[i * 2 + 1] = p.getY(i) * scale;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
