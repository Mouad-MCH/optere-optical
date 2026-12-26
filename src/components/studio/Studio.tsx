"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Center, ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { Glasses } from "@/components/glasses/Glasses";
import { allShots, frameIds, frames, type FrameId } from "@/components/glasses/frames";
import type { Model } from "@/components/glasses/model";
import styles from "./studio.module.css";

declare global {
  interface Window {
    __shotReady?: boolean;
    __capture?: (quality: number) => string;
    __buildMs?: number;
  }
}

/**
 * Studio light from Midnight: a dark room with bright cards around the glasses.
 * Metal needs dark surroundings to read as metal; the cards give the long highlights.
 */
const cards: [w: number, h: number, pos: [number, number, number], color: string, intensity: number][] = [
  [15, 4, [0, 13, -2], "#ffffff", 9],
  [2.5, 14, [-13, 4, 5], "#eaf3ff", 12],
  [1.6, 12, [12, 3, 8], "#ffe6cc", 10],
  [9, 1.2, [3, 6, 13], "#ffffff", 7],
  [14, 3, [-2, 3, -14], "#cfe4ff", 5],
  [1, 9, [5, 1, 13], "#ffffff", 4],
  [16, 9, [-4, -3, 16], "#b9cbe0", 0.55],
  [3, 8, [-7, 2, 12], "#ffffff", 3.5],
  [8, 8, [0, -12, 4], "#8094b0", 0.35],
];

function StudioLight() {
  return (
    <Environment resolution={512} frames={1}>
      <color attach="background" args={[0.035, 0.04, 0.05]} />
      {cards.map(([w, h, pos, color, intensity], i) => (
        <Lightformer key={i} form="rect" scale={[w, h, 1]} position={pos} color={color} intensity={intensity} target={[0, 0, 0]} />
      ))}
    </Environment>
  );
}

/** In shot mode: tell the capture script when the picture is ready, and how to grab it. */
function ShotSignal({ ready }: { ready: boolean }) {
  const gl = useThree((s) => s.gl);
  const frameCount = useRef(0);
  useEffect(() => {
    // rendered at 2× and scaled down here, for clean edges
    window.__capture = (q) => {
      const out = document.createElement("canvas");
      out.width = gl.domElement.width / 2;
      out.height = gl.domElement.height / 2;
      const ctx = out.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(gl.domElement, 0, 0, out.width, out.height);
      return out.toDataURL("image/webp", q);
    };
  }, [gl]);
  useFrame(() => {
    if (!ready) return;
    frameCount.current += 1;
    if (frameCount.current === 30) window.__shotReady = true;
  });
  return null;
}

function parseShot(): { frame: FrameId; colour: string } | null {
  const id = new URLSearchParams(window.location.search).get("shot");
  return allShots.find((s) => s.id === id) ?? null;
}

export default function Studio() {
  const [shot] = useState(parseShot);
  const [frame, setFrame] = useState<FrameId>(shot?.frame ?? "midnight");
  const [colour, setColour] = useState(shot?.colour ?? frames.midnight.colours[0].id);
  const [explode, setExplode] = useState(0);
  const [spin, setSpin] = useState(true);
  const [ready, setReady] = useState<FrameId | null>(null);

  const onReady = useCallback(
    (model: Model) => {
      window.__buildMs = model.buildMs;
      setReady(frame);
    },
    [frame],
  );

  const pickFrame = (f: FrameId) => {
    setFrame(f);
    setColour(frames[f].colours[0].id);
  };
  const loading = ready !== frame;

  return (
    <div className={shot ? styles.shot : styles.studio}>
      <Canvas
        className={styles.canvas}
        dpr={shot ? 2 : [1, 2]}
        camera={{ position: shot ? [0, 0.3, 4] : [1.5, 0.75, 4.6], fov: shot ? 24 : 30 }}
        gl={{ alpha: true, antialias: true, preserveDrawingBuffer: !!shot, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
        shadows
      >
        <StudioLight />
        <directionalLight position={[-9, 13, -9]} intensity={2.2} />
        <directionalLight position={[3, 4, 6]} intensity={0.6} />

        {shot ? (
          // still image: a gentle three-quarter view, centred on the whole pair (arms included)
          <Center cacheKey={loading ? 0 : 1}>
            <Glasses frame={frame} colour={colour} instant quality="fine" rotation={[0.1, -0.42, 0]} onReady={onReady} />
          </Center>
        ) : (
          <Glasses frame={frame} colour={colour} explode={explode} position={[0, 0.05, 0.6]} onReady={onReady} />
        )}

        <ContactShadows position={[0, -0.42, 0]} opacity={0.32} scale={5} blur={2.6} far={1.2} />

        {shot ? (
          <ShotSignal ready={!loading} />
        ) : (
          <OrbitControls makeDefault autoRotate={spin} autoRotateSpeed={1.2} enablePan={false} minDistance={1.6} maxDistance={7} />
        )}
      </Canvas>

      {!shot && loading && <p className={styles.loading}>Building {frames[frame].name}…</p>}

      {!shot && (
        <aside className={styles.panel}>
          <p className={styles.kicker}>Studio · test page</p>
          <h1 className={styles.name}>{frames[frame].name}</h1>
          <p className={styles.shape}>{frames[frame].shape}</p>

          <div className={styles.row}>
            {frameIds.map((f) => (
              <button key={f} className={styles.pill} aria-pressed={f === frame} onClick={() => pickFrame(f)}>
                {frames[f].name}
              </button>
            ))}
          </div>

          <div className={styles.row}>
            {frames[frame].colours.map((c) => (
              <button
                key={c.id}
                className={styles.dot}
                style={{ background: c.swatch2 ? `linear-gradient(135deg, ${c.swatch} 50%, ${c.swatch2} 50%)` : c.swatch }}
                aria-pressed={c.id === colour}
                aria-label={c.name}
                title={c.name}
                onClick={() => setColour(c.id)}
              />
            ))}
          </div>

          <label className={styles.slider}>
            <span>Take apart</span>
            <input type="range" min={0} max={1} step={0.01} value={explode} onChange={(e) => setExplode(Number(e.target.value))} />
          </label>

          <label className={styles.check}>
            <input type="checkbox" checked={spin} onChange={(e) => setSpin(e.target.checked)} />
            Turn slowly
          </label>
        </aside>
      )}
    </div>
  );
}
