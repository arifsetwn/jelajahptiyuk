// Sample whole windows to ignore isolated asset loads. Recovery is deliberately
// slower than downscaling to avoid repeated drawing-buffer reallocations.
export class FrameBudget {
  private elapsed = 0;
  private frames = 0;
  private fast = 0;

  sample(dt: number, cap: number) {
    if (dt <= 0 || dt > 0.5) {
      this.elapsed = this.frames = this.fast = 0;
      return cap;
    }
    this.elapsed += dt;
    this.frames++;
    if (this.elapsed < 2) return cap;
    const fps = this.frames / this.elapsed;
    this.elapsed = this.frames = 0;
    this.fast = fps >= 55 ? this.fast + 1 : 0;
    if (fps < 38) return cap > 1.2 ? 1.2 : 1;
    if (this.fast >= 4) {
      this.fast = 0;
      return cap < 1.2 ? 1.2 : 1.5;
    }
    return cap;
  }
}
