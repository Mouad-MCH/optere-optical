"use client";

import { useCallback, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Glasses, type Drive } from "@/components/glasses/Glasses";
import { StudioLight } from "@/components/glasses/StudioLight";
import type { FrameId } from "@/components/glasses/frames";
import type { Model } from "@/components/glasses/model";
import { labelIndex, phase, type LabShared } from "./timeline";

interface Props {
  frame: FrameId;
  colour: string;
  /** part names of the labels, in order */
  parts: string[];
  shared: RefObject<LabShared>;
  /** false when the section is off screen: the scene stops rendering */
  active: boolean;
  onReady: () => void;
}

/** The 3D half of The Lab. Loaded on demand, so Three.js stays out of the first screen. */
export default function LabScene({ frame, colour, parts, shared, active, onReady }: Props) {
  const phone = useMemo(() => matchMedia("(max-width: 720px)").matches, []);
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={phone ? 1 : [1, 1.75]}
      camera={{ fov: 30, position: [0, 0.1, 4], near: 0.1, far: 40 }}
      gl={{ alpha: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
    >
      <StudioLight />
      <directionalLight position={[-9, 13, -9]} intensity={2.2} />
      <directionalLight position={[3, 4, 6]} intensity={0.6} />
      <Rig frame={frame} colour={colour} parts={parts} shared={shared} onReady={onReady} />
    </Canvas>
  );
}

const TAN = Math.tan(THREE.MathUtils.degToRad(15)); // half of the 30° field of view
const BASE_YAW = -0.42; // the same three-quarter view as the hero pictures
const PIVOT_Z = 0.55; // the arms reach about 1.2 back from the front

function Rig({ frame, colour, parts, shared, onReady }: Omit<Props, "active">) {
  const pose = useRef<THREE.Group>(null);
  const drive = useRef<Drive>({ explode: 0, fold: 0 });
  const partRefs = useRef<(THREE.Group | null)[]>([]);
  const model = useRef<Model | null>(null);
  const smoothP = useRef(0);
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);

  const handleReady = useCallback(
    (m: Model) => {
      model.current = m;
      onReady();
    },
    [onReady],
  );

  useFrame((_, dt) => {
    const s = shared.current;
    const g = pose.current;
    if (!g) return;

    // the only smoothing of the scroll: the scene eases towards it
    smoothP.current = THREE.MathUtils.damp(smoothP.current, s.progress, 6, dt);
    const ph = phase(smoothP.current);
    drive.current.explode = ph.explode;
    drive.current.fold = ph.fold;

    const wide = size.width / size.height > 1;
    g.rotation.set(0.12 + 0.38 * ph.rise, BASE_YAW + ph.turn + s.drag.yaw, 0);
    // desktop: glasses a little left, labels on the right; phone: glasses up, label below
    // at the end it comes back to the middle and rises above the button
    g.position.set((wide ? -0.28 : 0) * (1 - ph.rise), (wide ? 0 : 0.22) + 0.12 * ph.rise, 0);

    // fit the camera so the parts, apart, stay inside the screen
    const aspect = size.width / size.height;
    const fitW = wide ? 2.7 : 2.3;
    const fit = Math.max(fitW / (2 * TAN * aspect), 1.6 / (2 * TAN), 2.9);
    // step back a little while it turns, so the arms never swing too close
    const away = 1 + 0.18 * Math.sin(ph.turn / 2);
    camera.position.set(0, 0.1, (fit + PIVOT_Z) * away);
    camera.lookAt(0, 0, 0);

    if (model.current) drawLabelLine(s, parts, model.current, partRefs.current, camera, size, v);
  });

  return (
    <group ref={pose}>
      {/* turn around the middle of the pair, not its front, so the arms don't swing at the camera */}
      <Glasses frame={frame} colour={colour} drive={drive} partRefs={partRefs} onReady={handleReady} position={[0, 0, PIVOT_Z]} />
    </group>
  );
}

/** line from the labelled part to the label box, written straight to the SVG (no React render) */
function drawLabelLine(
  s: LabShared,
  parts: string[],
  m: Model,
  refs: (THREE.Group | null)[],
  camera: THREE.Camera,
  size: { width: number; height: number },
  v: THREE.Vector3,
) {
  if (!s.line || !s.dot || !s.box || !s.stage || !s.lines) return;
  const idx = labelIndex(s.progress, parts.length);
  // a name can match several parts (both lenses): point at the one furthest right
  let bx = -Infinity, by = 0;
  if (idx >= 0) {
    for (let i = 0; i < m.parts.length; i++) {
      const p = m.parts[i], grp = refs[i];
      if (p.name !== parts[idx] || !grp) continue;
      v.fromArray(p.anchor ?? [0, 0, 0]);
      grp.localToWorld(v).project(camera);
      const x = ((v.x + 1) / 2) * size.width;
      if (x > bx) [bx, by] = [x, ((1 - v.y) / 2) * size.height];
    }
  }
  if (bx === -Infinity) {
    s.lines.style.opacity = "0";
    return;
  }
  const st = s.stage.getBoundingClientRect();
  const box = s.box.getBoundingClientRect();
  const wide = size.width / size.height > 1;
  const ex = wide ? box.left - st.left - 14 : box.left - st.left + box.width / 2;
  const ey = wide ? box.top - st.top + 22 : box.top - st.top - 10;
  s.line.setAttribute("x1", String(bx));
  s.line.setAttribute("y1", String(by));
  s.line.setAttribute("x2", String(ex));
  s.line.setAttribute("y2", String(ey));
  s.dot.setAttribute("cx", String(bx));
  s.dot.setAttribute("cy", String(by));
  s.lines.style.opacity = "1";
}
