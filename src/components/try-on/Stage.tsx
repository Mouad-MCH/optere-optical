"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
import * as THREE from "three";
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import type { FrameId } from "@/components/glasses/frames";
import { StudioLight } from "@/components/glasses/StudioLight";
import { FaceGlasses } from "./FaceGlasses";
import { OneEuro } from "./oneEuro";
import { compose } from "./photo";
import { poseFromLandmarks, type Pose } from "./pose";
import { createTracker } from "./tracker";
import styles from "./tryon.module.css";

export type StageStatus = "tracker" | "live" | "noFace" | "failed" | "slow";

/** What the glasses go on: the live camera, or a photo the visitor picked (already on this device). */
export type Source = { kind: "camera"; stream: MediaStream } | { kind: "photo"; url: string; w: number; h: number };

/** Takes the picture: the face, the glasses and a small OPTÈRE label. */
export type Capture = (label: string) => Promise<Blob | null>;

interface Props {
  source: Source;
  frame: FrameId;
  colour: string;
  /** the size slider: 1 = the automatic fit */
  size: number;
  onStatus: (s: StageStatus) => void;
  /** filled with the picture taker once the stage is up */
  captureRef: { current: Capture | null };
}

/** frames in a row with no face before the glasses hide (a short blink or blur keeps them on) */
const LOST_AFTER = 8;
/** too slow for live: the average tracking time over the first frames (after a warm-up) */
const SLOW = { ms: 250, warmUp: 5, frames: 20 };

/**
 * The try-on: the camera picture (or a photo) with the 3D glasses drawn over it. Both sit in one box
 * with the picture's own size (in its pixels for the 3D). The camera fills the screen and is mirrored;
 * a photo is shown whole and as it was taken.
 */
export default function Stage({ source, frame, colour, size: fitSize, onStatus, captureRef }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const gl = useRef<HTMLCanvasElement>(null);
  const pose = useRef<Pose | null>(null);
  const camera = source.kind === "camera";
  const [size, setSize] = useState<{ w: number; h: number } | null>(camera ? null : { w: source.w, h: source.h });
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const status = useRef(onStatus);
  useEffect(() => {
    status.current = onStatus;
  });

  // the camera picture
  const stream = camera ? source.stream : null;
  useEffect(() => {
    const v = video.current;
    if (!v || !stream) return;
    v.srcObject = stream;
    // same size = same object, so the tracker below doesn't restart for nothing
    const ready = () => setSize((cur) => (cur?.w === v.videoWidth && cur.h === v.videoHeight ? cur : { w: v.videoWidth, h: v.videoHeight }));
    v.addEventListener("loadedmetadata", ready);
    v.addEventListener("resize", ready);
    v.play().catch(() => {});
    return () => {
      v.removeEventListener("loadedmetadata", ready);
      v.removeEventListener("resize", ready);
      v.srcObject = null;
    };
  }, [stream]);

  // the camera fills the screen (cover); a photo is shown whole (contain)
  useEffect(() => {
    const el = wrap.current;
    if (!el || !size) return;
    const fit = () => {
      const sx = el.clientWidth / size.w, sy = el.clientHeight / size.h;
      const s = camera ? Math.max(sx, sy) : Math.min(sx, sy);
      setBox({ width: size.w * s, height: size.h * s });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [size, camera]);

  // the picture taker
  useEffect(() => {
    if (!size) return;
    captureRef.current = async (label) => {
      const src = camera ? video.current : image.current;
      if (!src || !gl.current) return null;
      return compose({ src, gl: gl.current, w: size.w, h: size.h, mirror: camera, label });
    };
    return () => {
      captureRef.current = null;
    };
  }, [size, camera, captureRef]);

  // face tracking on a photo: once
  const photoUrl = camera ? null : source.url;
  useEffect(() => {
    if (!photoUrl || !size) return;
    let stopped = false;
    let tracker: FaceLandmarker | null = null;
    status.current("tracker");
    (async () => {
      try {
        const img = image.current!;
        await img.decode();
        tracker = await createTracker("IMAGE");
        if (stopped) return;
        const face = tracker.detect(img).faceLandmarks[0];
        if (!face) return status.current("noFace");
        pose.current = poseFromLandmarks(face, size.w, size.h, { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), scale: 1 });
        status.current("live");
      } catch (err) {
        console.error("[try-on] face tracking on the photo failed:", err);
        if (!stopped) status.current("failed");
      }
    })();
    return () => {
      stopped = true;
      tracker?.close();
      pose.current = null;
    };
  }, [photoUrl, size]);

  // face tracking on the camera: once per new video frame
  useEffect(() => {
    if (!stream || !size) return;
    let tracker: FaceLandmarker | null = null;
    let stopped = false;
    let handle = 0;
    let missed = LOST_AFTER;
    let last = 0;
    let timed = 0, spent = 0;
    const v = video.current!;
    const position = new OneEuro(1.2, 0.01);
    const turn = new OneEuro(1.5, 0.6);
    const scale = new OneEuro(1, 0.004);
    const raw: Pose = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), scale: 1 };
    const prevQ = new THREE.Quaternion();

    const step = () => {
      if (stopped || !tracker) return;
      if (v.readyState >= 2) {
        const now = Math.max(performance.now(), last + 1);
        last = now;
        let face;
        try {
          face = tracker.detectForVideo(v, now).faceLandmarks[0];
        } catch (err) {
          // a lost GPU or similar: say so instead of freezing on the last pose
          console.error("[try-on] face tracking stopped:", err);
          stopped = true;
          pose.current = null;
          status.current("failed");
          return;
        }
        // too slow to feel live? (measured once, after a short warm-up)
        if (++timed > SLOW.warmUp && timed <= SLOW.warmUp + SLOW.frames) {
          spent += performance.now() - now;
          if (timed === SLOW.warmUp + SLOW.frames && spent / SLOW.frames > SLOW.ms) {
            console.warn(`[try-on] tracking takes ${Math.round(spent / SLOW.frames)} ms a frame: too slow for live`);
            stopped = true;
            pose.current = null;
            status.current("slow");
            return;
          }
        }
        if (face) {
          poseFromLandmarks(face, size.w, size.h, raw);
          // keep the quaternion on the same side as last time, so the filter never swings round
          const lost = missed >= LOST_AFTER;
          if (!lost && raw.quaternion.dot(prevQ) < 0) raw.quaternion.set(-raw.quaternion.x, -raw.quaternion.y, -raw.quaternion.z, -raw.quaternion.w);
          if (lost) [position, turn, scale].forEach((f) => f.reset());
          const p = position.filter(raw.position.toArray(), now);
          const q = turn.filter(raw.quaternion.toArray(), now);
          const s = scale.filter([raw.scale], now);
          prevQ.copy(raw.quaternion);
          pose.current = {
            position: new THREE.Vector3(...p),
            quaternion: new THREE.Quaternion(q[0], q[1], q[2], q[3]).normalize(),
            scale: s[0],
          };
          if (lost) status.current("live");
          missed = 0;
        } else if (++missed === LOST_AFTER) {
          pose.current = null;
          status.current("noFace");
        }
      }
      handle = "requestVideoFrameCallback" in v ? v.requestVideoFrameCallback(step) : requestAnimationFrame(step);
    };

    status.current("tracker");
    createTracker("VIDEO").then(
      (t) => {
        if (stopped) return t.close();
        tracker = t;
        status.current("noFace");
        step();
      },
      (err) => {
        console.error("[try-on] face tracking could not start:", err);
        status.current("failed");
      },
    );
    return () => {
      stopped = true;
      if ("cancelVideoFrameCallback" in v) v.cancelVideoFrameCallback(handle);
      cancelAnimationFrame(handle);
      tracker?.close();
      pose.current = null;
    };
  }, [stream, size]);

  return (
    <div ref={wrap} className={styles.stage}>
      <div className={camera ? styles.mirror : styles.still} style={box ?? { visibility: "hidden" }}>
        {camera ? (
          <video ref={video} className={styles.video} muted playsInline autoPlay />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- a local photo (blob URL), never optimised
          <img ref={image} className={styles.video} src={source.url} alt="" />
        )}
        {size && (
          <Canvas
            ref={gl}
            className={styles.canvas}
            dpr={[1, 2]}
            gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
          >
            {/* one unit = one picture pixel; y up, so the top edge is 0 and the bottom is -height.
                Far back (not at 0): the lens shader reads the view direction from the camera's
                position, and from close by it would see every lens edge-on, all milky. */}
            <OrthographicCamera
              makeDefault
              manual
              left={-size.w / 2}
              right={size.w / 2}
              top={size.h / 2}
              bottom={-size.h / 2}
              near={1}
              far={2e4}
              position={[size.w / 2, -size.h / 2, 1e4]}
            />
            <StudioLight />
            <ambientLight intensity={0.4} />
            <FaceGlasses frame={frame} colour={colour} size={fitSize} pose={pose} />
          </Canvas>
        )}
      </div>
    </div>
  );
}
