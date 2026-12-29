"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import dynamic from "next/dynamic";
import { frameIds, frames, type FrameId } from "@/components/glasses/frames";
import { site } from "@/content/site";
import { loadPhoto } from "./photo";
import type { Capture, Source, StageStatus } from "./Stage";
import styles from "./tryon.module.css";

// Three.js and MediaPipe load only once the camera is on or a photo is picked
const Stage = dynamic(() => import("./Stage"), { ssr: false });

/** the size slider, in % of the automatic fit */
const SIZE = { min: 85, max: 115 };

type Problem = keyof typeof site.tryOnPage.errors;
type Phase = { at: "start" } | { at: "camera" } | { at: "on"; source: Source } | { at: "error"; problem: Problem };

/** ?frame=agdal&colour=olive picks the first frame; otherwise Atlas · Silver. */
function fromUrl(): { frame: FrameId; colour: string } {
  const q = new URLSearchParams(window.location.search);
  const frame = frameIds.find((f) => f === q.get("frame")) ?? frameIds[0];
  const colour = frames[frame].colours.find((c) => c.id === q.get("colour"))?.id ?? frames[frame].colours[0].id;
  return { frame, colour };
}

function cameraProblem(err: unknown): Problem {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "missing";
  if (name === "NotReadableError" || name === "AbortError") return "busy";
  return "failed";
}

/** Can this browser draw 3D at all? (very old phones and some locked-down browsers can't) */
function canDraw3d(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/* Links back to the home page are plain <a> on purpose: a full load runs its head script and
   loader, and turns the camera off for sure. */
/* eslint-disable @next/next/no-html-link-for-pages */
export function TryOn() {
  const t = site.tryOnPage;
  const [pick, setPick] = useState<{ frame: FrameId; colour: string }>({ frame: frameIds[0], colour: frames[frameIds[0]].colours[0].id });
  const [phase, setPhase] = useState<Phase>({ at: "start" });
  const [stage, setStage] = useState<StageStatus>("tracker");
  /** glasses size in %, on top of the automatic fit */
  const [size, setSize] = useState(100);
  /** the picture just taken, shown over the try-on */
  const [shot, setShot] = useState<{ url: string; file: File } | null>(null);
  const [busy, setBusy] = useState(false);
  const capture = useRef<Capture | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // the link's frame and whether 3D works, read after the first render so the server and browser HTML match
  useEffect(() => {
    const p = fromUrl();
    /* eslint-disable react-hooks/set-state-in-effect -- reading the URL and the browser once, on load */
    setPick((cur) => (cur.frame === p.frame && cur.colour === p.colour ? cur : p));
    if (!canDraw3d()) setPhase({ at: "error", problem: "no3d" });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // turn the camera off, or let go of the photo, when it is no longer shown
  const source = phase.at === "on" ? phase.source : null;
  useEffect(
    () => () => {
      if (source?.kind === "camera") source.stream.getTracks().forEach((track) => track.stop());
      if (source?.kind === "photo") URL.revokeObjectURL(source.url);
    },
    [source],
  );
  useEffect(() => () => void (shot && URL.revokeObjectURL(shot.url)), [shot]);

  const openCamera = async () => {
    setPhase({ at: "camera" });
    setStage("tracker");
    if (!navigator.mediaDevices?.getUserMedia) return setPhase({ at: "error", problem: "failed" });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setPhase({ at: "on", source: { kind: "camera", stream } });
    } catch (err) {
      console.warn("[try-on] camera:", err);
      setPhase({ at: "error", problem: cameraProblem(err) });
    }
  };

  const pickPhoto = () => fileInput.current?.click();
  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // the same file can be picked again
    if (!file) return;
    const photo = await loadPhoto(file);
    if (!photo) return setPhase({ at: "error", problem: "badPhoto" });
    setStage("tracker");
    setPhase({ at: "on", source: { kind: "photo", ...photo } });
  };

  // the tracker could not start, or is too slow: show the problem, which also turns the camera off
  const onStage = (s: StageStatus) => {
    if (s === "failed" || s === "slow") setPhase({ at: "error", problem: s });
    else setStage(s);
  };

  const frame = frames[pick.frame];
  const colour = frame.colours.find((c) => c.id === pick.colour) ?? frame.colours[0];
  const label = `${frame.name} · ${colour.name}`;
  const live = phase.at === "on" && stage === "live";
  const onPhotoSource = phase.at === "on" && phase.source.kind === "photo";
  const note =
    phase.at === "camera" ? t.status.camera
    : phase.at === "on" && stage === "tracker" ? (onPhotoSource ? t.status.photo : t.status.tracker)
    : phase.at === "on" && stage === "noFace" && !onPhotoSource ? t.status.noFace
    : null;

  const takePhoto = async () => {
    if (!capture.current || busy) return;
    setBusy(true);
    try {
      const blob = await capture.current(label);
      if (blob) {
        const file = new File([blob], `${t.photo.file}-${pick.frame}-${colour.id}.png`, { type: "image/png" });
        setShot({ url: URL.createObjectURL(blob), file });
      }
    } finally {
      setBusy(false);
    }
  };
  const canShare = (file: File) => typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] });
  const share = async (file: File) => {
    try {
      await navigator.share({ files: [file], title: site.name, text: label });
    } catch {
      // closed the share sheet: nothing to do
    }
  };

  const problem = phase.at === "error" ? phase.problem : null;
  const canRetry = problem === "denied" || problem === "missing" || problem === "busy" || problem === "failed";
  const canUpload = problem !== "no3d";

  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <a href="/" className={styles.logo} aria-label={`${site.name}, home`}>
          {t.back}
        </a>
        <span className={styles.topTitle}>{t.title}</span>
        <a href={t.bookLink} className={styles.topLink}>
          {t.book}
        </a>
      </header>

      <input ref={fileInput} type="file" accept="image/*" hidden onChange={onPhoto} />

      <section className={styles.screen} aria-label={t.title}>
        {phase.at === "on" && (
          <Stage source={phase.source} frame={pick.frame} colour={colour.id} size={size / 100} onStatus={onStage} captureRef={capture} />
        )}

        {phase.at === "start" && (
          <div className={styles.intro}>
            <h1 className={styles.heading}>
              {t.heading.before}
              <em className="accent">{t.heading.accent}</em>
              {t.heading.after}
            </h1>
            <p>{t.intro}</p>
            <div className={styles.actions}>
              <button type="button" className={styles.primary} onClick={openCamera}>
                {t.openCamera}
              </button>
              <button type="button" className={styles.secondary} onClick={pickPhoto}>
                {t.upload}
              </button>
            </div>
            <p className={styles.privacy}>{t.privacy}</p>
          </div>
        )}

        {problem && (
          <div className={styles.intro} role="alert">
            <p>{t.errors[problem]}</p>
            <div className={styles.actions}>
              {canRetry && (
                <button type="button" className={styles.primary} onClick={openCamera}>
                  {t.retry}
                </button>
              )}
              {canUpload && (
                <button type="button" className={canRetry ? styles.secondary : styles.primary} onClick={pickPhoto}>
                  {t.upload}
                </button>
              )}
              <a href={t.bookLink} className={styles.textLink}>
                {t.book} →
              </a>
            </div>
          </div>
        )}

        {onPhotoSource && stage === "noFace" && (
          <div className={styles.overlay} role="alert">
            <p>{t.noFacePhoto}</p>
            <button type="button" className={styles.primary} onClick={pickPhoto}>
              {t.otherPhoto}
            </button>
          </div>
        )}

        {note && (
          <p className={styles.note} role="status">
            {note}
          </p>
        )}

        {live && (
          <div className={styles.shutterRow}>
            {onPhotoSource && (
              <button type="button" className={styles.chip} onClick={pickPhoto}>
                {t.otherPhoto}
              </button>
            )}
            <button type="button" className={styles.shutter} onClick={takePhoto} disabled={busy} aria-label={t.photo.take} title={t.photo.take}>
              <span />
            </button>
          </div>
        )}

        {shot && (
          <div className={styles.shot} role="dialog" aria-modal="true" aria-label={t.photo.alt}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a local blob URL */}
            <img src={shot.url} alt={t.photo.alt} />
            <div className={styles.actions}>
              <a href={shot.url} download={shot.file.name} className={styles.primary}>
                {t.photo.download}
              </a>
              {canShare(shot.file) && (
                <button type="button" className={styles.secondary} onClick={() => share(shot.file)}>
                  {t.photo.share}
                </button>
              )}
              <button type="button" className={styles.textLink} onClick={() => setShot(null)} autoFocus>
                {t.photo.again}
              </button>
            </div>
          </div>
        )}
      </section>

      <aside className={styles.panel}>
        <div className={styles.cards} role="group" aria-label={t.frameLabel}>
          {frameIds.map((id) => {
            // the picked frame shows its picked colour, the others their first one
            const shown = id === pick.frame ? colour.id : frames[id].colours[0].id;
            return (
              <button
                key={id}
                type="button"
                className={styles.card}
                aria-pressed={id === pick.frame}
                onClick={() => setPick({ frame: id, colour: frames[id].colours[0].id })}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- small cut-outs, already sized */}
                <img src={`/front/${id}-${shown}.webp`} alt="" width={640} height={221} />
                <span>{frames[id].name}</span>
              </button>
            );
          })}
        </div>
        <p className={styles.info}>
          <strong>{frame.name}</strong> · {frame.shape} · <span className={styles.price}>{site.frames[pick.frame].price}</span>
        </p>
        <div className={styles.row} role="group" aria-label={t.colourLabel}>
          {frame.colours.map((c) => (
            <button
              key={c.id}
              type="button"
              className={styles.dot}
              style={{ "--a": c.swatch, "--b": c.swatch2 ?? c.swatch } as React.CSSProperties}
              aria-pressed={c.id === colour.id}
              aria-label={c.name}
              title={c.name}
              onClick={() => setPick({ frame: pick.frame, colour: c.id })}
            />
          ))}
          <span className={styles.colourName}>{colour.name}</span>
        </div>
        <label className={styles.size}>
          <span>{t.sizeLabel}</span>
          <input
            type="range"
            min={SIZE.min}
            max={SIZE.max}
            step={1}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            aria-valuetext={`${size}%`}
          />
          <output>{size}%</output>
        </label>
        {live && (
          <p className={styles.like}>
            {t.like}{" "}
            <a href={t.bookLink} className={styles.textLink}>
              {t.book} →
            </a>
          </p>
        )}
      </aside>
    </main>
  );
}
