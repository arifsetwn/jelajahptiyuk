// A single monotonic clock for the overlay, game rules and Three.js.
let frozen: number | undefined;
let offset = 0;
export const gameNow = () => (frozen ?? performance.now()) - offset;
export function freeze() {
  frozen ??= performance.now();
}
export function resume() {
  if (frozen !== undefined) offset += performance.now() - frozen;
  frozen = undefined;
}
export function resetTime() {
  frozen = undefined;
  offset = 0;
}
