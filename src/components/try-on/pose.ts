import * as THREE from "three";

/** One face point from MediaPipe: x and y from 0 to 1 across the image, z about the same scale as x. */
export interface Point {
  x: number;
  y: number;
  z: number;
}

/**
 * Where the head is, in the scene: one unit = one video pixel, x right, y up, z towards the camera.
 * The head's own space has its origin between the eyes and one unit = the face's width.
 */
export interface Pose {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  /** face width in pixels */
  scale: number;
}

// MediaPipe face mesh points (https://github.com/google-ai-edge/mediapipe, canonical face model)
const SIDE_A = 234; // edge of the face by one ear (the left of an unmirrored image)
const SIDE_B = 454; // edge of the face by the other ear
const TOP = 10; // top of the forehead
const CHIN = 152;
const IRIS = [468, 473]; // centres of the pupils (the 478-point model)
const EYE_CORNERS = [33, 133, 362, 263]; // used if the pupils are missing

const v = new THREE.Vector3();
const xAxis = new THREE.Vector3();
const yAxis = new THREE.Vector3();
const zAxis = new THREE.Vector3();
const basis = new THREE.Matrix4();

/** The head's position, turn and size, from MediaPipe's face points on a w × h pixel image. */
export function poseFromLandmarks(points: Point[], w: number, h: number, out: Pose): Pose {
  // scene coordinates: y flipped (image y goes down), z flipped (MediaPipe z grows away from the camera)
  const at = (i: number, target: THREE.Vector3) => target.set(points[i].x * w, -points[i].y * h, -points[i].z * w);

  const a = at(SIDE_A, new THREE.Vector3());
  const b = at(SIDE_B, new THREE.Vector3());
  xAxis.subVectors(b, a);
  out.scale = xAxis.length();
  xAxis.normalize();

  yAxis.subVectors(at(TOP, v), at(CHIN, new THREE.Vector3()));
  zAxis.crossVectors(xAxis, yAxis).normalize();
  yAxis.crossVectors(zAxis, xAxis).normalize();
  basis.makeBasis(xAxis, yAxis, zAxis);
  out.quaternion.setFromRotationMatrix(basis);

  // between the pupils
  const eyes = points.length > IRIS[1] ? IRIS : EYE_CORNERS;
  out.position.set(0, 0, 0);
  for (const i of eyes) out.position.add(at(i, v));
  out.position.divideScalar(eyes.length);
  return out;
}
