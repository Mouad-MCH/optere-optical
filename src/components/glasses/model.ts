// A glasses model is a list of parts. Each part can move away from its home when the glasses come apart.
// Parts can sit inside other parts (a screw inside an arm), so they move together.
import * as THREE from "three";
import type { MatKey } from "./frames";

export type V3 = [number, number, number];

export interface ModelMesh {
  geometry: THREE.BufferGeometry;
  material: MatKey;
  position?: V3;
  rotation?: V3;
}

export interface ModelPart {
  /** label shown in The Lab */
  name: string;
  parent: number | null;
  home: V3;
  /** where it moves when fully apart */
  offset: V3;
  /** an arm that folds inwards at its hinge (= its home point): 1 = right side, -1 = left side */
  fold?: 1 | -1;
  /** the point The Lab draws its label line to, in the part's own coordinates */
  anchor?: V3;
  meshes: ModelMesh[];
}

export interface Model {
  parts: ModelPart[];
  /** model units → scene units (Midnight and Agdal are in cm, Atlas is already in scene units) */
  scale: number;
  /** how far the whole pair rises when it comes apart, in model units */
  lift: number;
  buildMs: number;
}

/** Small helper used by the builders: part(), at(), put(). */
export class ModelBuilder {
  parts: ModelPart[] = [];

  part(name: string, offset: V3, parent: number | null = null): number {
    this.parts.push({ name, parent, home: [0, 0, 0], offset, meshes: [] });
    return this.parts.length - 1;
  }

  at(id: number, x: number, y: number, z: number): number {
    this.parts[id].home = [x, y, z];
    return id;
  }

  fold(id: number, side: 1 | -1): number {
    this.parts[id].fold = side;
    return id;
  }

  anchor(id: number, x: number, y: number, z: number): number {
    this.parts[id].anchor = [x, y, z];
    return id;
  }

  put(id: number, geometry: THREE.BufferGeometry, material: MatKey, position?: V3, rotation?: V3) {
    this.parts[id].meshes.push({ geometry, material, position, rotation });
  }

  done(scale: number, lift: number, start: number): Model {
    return { parts: this.parts, scale, lift, buildMs: Math.round(performance.now() - start) };
  }
}

// ---------- sending a model from the worker to the page ----------

interface PackedGeometry {
  position: Float32Array;
  normal: Float32Array;
  uv?: Float32Array;
  index?: Uint32Array;
}
export interface PackedModel extends Omit<Model, "parts"> {
  parts: (Omit<ModelPart, "meshes"> & { meshes: (Omit<ModelMesh, "geometry"> & { geometry: PackedGeometry })[] })[];
}

export function pack(model: Model): { packed: PackedModel; transfer: ArrayBuffer[] } {
  const transfer: ArrayBuffer[] = [];
  const arr = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined) => {
    if (!a) return undefined;
    const out = new Float32Array(a.array as ArrayLike<number>);
    transfer.push(out.buffer as ArrayBuffer);
    return out;
  };
  const parts = model.parts.map((p) => ({
    ...p,
    meshes: p.meshes.map((m) => {
      const g = m.geometry;
      if (!g.attributes.normal) g.computeVertexNormals();
      let index: Uint32Array | undefined;
      if (g.index) {
        index = new Uint32Array(g.index.array as ArrayLike<number>);
        transfer.push(index.buffer as ArrayBuffer);
      }
      return {
        ...m,
        geometry: {
          position: arr(g.attributes.position)!,
          normal: arr(g.attributes.normal)!,
          uv: arr(g.attributes.uv),
          index,
        },
      };
    }),
  }));
  return { packed: { ...model, parts }, transfer };
}

export function unpack(packed: PackedModel): Model {
  return {
    ...packed,
    parts: packed.parts.map((p) => ({
      ...p,
      meshes: p.meshes.map((m) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(m.geometry.position, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(m.geometry.normal, 3));
        if (m.geometry.uv) g.setAttribute("uv", new THREE.BufferAttribute(m.geometry.uv, 2));
        if (m.geometry.index) g.setIndex(new THREE.BufferAttribute(m.geometry.index, 1));
        g.computeBoundingSphere();
        return { ...m, geometry: g };
      }),
    })),
  };
}
