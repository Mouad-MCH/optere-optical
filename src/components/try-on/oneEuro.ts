/**
 * One Euro filter (Casiez et al. 2012): smooths a noisy value a lot while it is still, and little
 * while it moves fast. That keeps the glasses steady on a still face without lagging behind a turn.
 * minCutoff: smoothing when still (lower = steadier). beta: how fast it lets go when moving.
 */
export class OneEuro {
  private x: number[] | null = null;
  private dx: number[] = [];
  private t = 0;

  constructor(
    private minCutoff = 1,
    private beta = 0,
    private dCutoff = 1,
  ) {}

  reset() {
    this.x = null;
  }

  filter(value: number[], timeMs: number): number[] {
    if (!this.x || value.length !== this.x.length) {
      this.x = value.slice();
      this.dx = value.map(() => 0);
      this.t = timeMs;
      return value.slice();
    }
    const dt = Math.max((timeMs - this.t) / 1000, 1 / 240);
    this.t = timeMs;
    const alpha = (cutoff: number) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));
    const ad = alpha(this.dCutoff);
    // overall speed of the whole value (so x, y and z ease together)
    let speed = 0;
    for (let i = 0; i < value.length; i++) {
      this.dx[i] += ad * ((value[i] - this.x[i]) / dt - this.dx[i]);
      speed += this.dx[i] * this.dx[i];
    }
    const a = alpha(this.minCutoff + this.beta * Math.sqrt(speed));
    for (let i = 0; i < value.length; i++) this.x[i] += a * (value[i] - this.x[i]);
    return this.x.slice();
  }
}
