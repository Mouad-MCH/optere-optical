// Pictures for /try-on, all made on the device: nothing here is ever sent anywhere.

/** Uploaded photos are scaled down to this on their long side (plenty for a face, quick to track). */
const MAX_SIDE = 1600;

/**
 * Opens a photo the visitor picked, upright (phones store the turn separately) and no bigger than
 * MAX_SIDE, and gives back a local blob URL for it. null if the browser can't read the file.
 */
export async function loadPhoto(file: File): Promise<{ url: string; w: number; h: number } | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * k), h = Math.round(bitmap.height * k);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.92));
    return blob ? { url: URL.createObjectURL(blob), w, h } : null;
  } catch (err) {
    console.warn("[try-on] could not open the photo:", err);
    return null;
  }
}

interface Compose {
  /** the camera video or the photo */
  src: CanvasImageSource;
  /** the 3D canvas, drawn at the same size as src */
  gl: HTMLCanvasElement;
  w: number;
  h: number;
  /** the camera is shown mirrored, so the picture is too (it matches what the visitor saw) */
  mirror: boolean;
  /** e.g. "Atlas · Silver" */
  label: string;
}

/** The face with the glasses on, and a thin strip at the bottom: OPTÈRE on the left, the frame on the right. */
export async function compose({ src, gl, w, h, mirror, label }: Compose): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.save();
  if (mirror) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(src, 0, 0, w, h);
  ctx.drawImage(gl, 0, 0, w, h);
  ctx.restore();

  // the strip: a soft dark fade, then the text in the site's own fonts
  await document.fonts.ready;
  const font = getComputedStyle(document.body).fontFamily;
  const unit = Math.min(w, h);
  const pad = unit * 0.05;
  const text = Math.max(14, unit * 0.034);
  const fade = ctx.createLinearGradient(0, h - text * 4.5, 0, h);
  fade.addColorStop(0, "rgb(28 31 26 / 0)");
  fade.addColorStop(1, "rgb(28 31 26 / 0.6)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, h - text * 4.5, w, text * 4.5);

  ctx.fillStyle = "#ece7df";
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 ${text}px ${font}`;
  ctx.letterSpacing = `${text * 0.22}px`;
  ctx.textAlign = "left";
  ctx.fillText("OPTÈRE", pad, h - pad);
  ctx.font = `400 ${text * 0.9}px ${font}`;
  ctx.letterSpacing = "0px";
  ctx.textAlign = "right";
  ctx.fillText(label, w - pad, h - pad);

  return new Promise((r) => canvas.toBlob(r, "image/png"));
}
