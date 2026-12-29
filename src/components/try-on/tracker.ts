import type { FaceLandmarker } from "@mediapipe/tasks-vision";

/**
 * MediaPipe Face Landmarker, loaded from this site (public/mediapipe, see scripts/mediapipe.mjs):
 * no request goes to Google, and the camera picture never leaves the device.
 * Tries the GPU first and falls back to the CPU.
 */
export async function createTracker(mode: "VIDEO" | "IMAGE"): Promise<FaceLandmarker> {
  const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
  const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
  const make = (delegate: "GPU" | "CPU") =>
    FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: "/mediapipe/face_landmarker.task", delegate },
      runningMode: mode,
      numFaces: 1,
    });
  try {
    return await make("GPU");
  } catch (err) {
    console.warn("[try-on] GPU face tracking unavailable, using the CPU:", err);
    return make("CPU");
  }
}
