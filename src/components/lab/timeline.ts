// What happens in The Lab at each point of the scroll (p: 0 = section pinned, 1 = about to unpin).
// Pure numbers, no Three.js, so the page shell and the 3D scene share it.

const ramp = (a: number, b: number, p: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

/** the labels show one by one between these two points */
const LABELS: [number, number] = [0.25, 0.62];

export function labelIndex(p: number, count: number): number {
  if (p < LABELS[0] || p >= LABELS[1]) return -1;
  return Math.min(count - 1, Math.floor(((p - LABELS[0]) / (LABELS[1] - LABELS[0])) * count));
}

export function phase(p: number) {
  return {
    /** parts come apart, stay apart for the labels and the turn, then close */
    explode: ramp(0.05, 0.22, p) * (1 - ramp(0.8, 0.88, p)),
    /** one slow full turn once the labels are done (radians) */
    turn: ramp(0.64, 0.8, p) * Math.PI * 2,
    /** the arms fold once it is closed */
    fold: ramp(0.87, 0.94, p),
    /** 0 → 1: the camera rises a little at the end, so the folded arms show */
    rise: ramp(0.82, 0.94, p),
    /** the "See all frames" button, held until the section unpins */
    end: p >= 0.93,
  };
}

/** State the page shell and the 3D scene share without re-rendering React (kept in a ref). */
export interface LabShared {
  /** raw scroll progress, 0 → 1 */
  progress: number;
  /** horizontal drag; the shell eases `yaw` back to 0 on release */
  drag: { active: boolean; yaw: number; startX: number; startYaw: number };
  /** DOM the scene writes to every frame: the label line and its end dot */
  stage: HTMLDivElement | null;
  box: HTMLDivElement | null;
  lines: SVGSVGElement | null;
  line: SVGLineElement | null;
  dot: SVGCircleElement | null;
}
