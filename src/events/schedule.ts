import { Vector3 } from "three";

export const cartObstacles = [new Vector3(), new Vector3(), new Vector3()];
export const cartX = -3.39;
export const stage = [-27, -51] as const;
const from = 16.4,
  to = 4.8,
  speed = 0.85;
const travel = (from - to) / speed;
const stop = 3,
  turn = 2.4;
export const legDuration = travel + stop + turn;

export function cartPose(time: number) {
  const leg = Math.floor(time / legDuration);
  const t = time - leg * legDuration,
    reverse = leg % 2 === 1;
  const run = Math.min(travel, t);
  const u = Math.max(0, (t - travel - stop) / turn);
  const angle = Math.PI * u * u * (3 - 2 * u);
  return {
    z: reverse ? to + run * speed : from - run * speed,
    yaw: (reverse ? -1 : 1) * (Math.PI / 2 - angle),
    distance: leg * (from - to) + run * speed,
    serving: t >= travel && t < travel + stop,
  };
}

export function photoPose(index: number, light: boolean, time: number) {
  const columns = light ? 6 : 8;
  const row = Math.floor(index / columns),
    col = index % columns;
  const x = (col - (columns - 1) / 2) * 0.85 + (row % 2 ? 0.13 : -0.13);
  // Each row gathers, holds the photo pose, then turns back to chat.
  const t = time % 42;
  const ready = Math.max(
    0,
    Math.min(
      1,
      (t - row * 1.3 - col * 0.25) / 9,
      (40 - t - row * 0.9 - col * 0.23) / 8,
    ),
  );
  const mingle = 1 - ready * ready * (3 - 2 * ready);
  const phase = time * 5 + index;
  return {
    x: x * (1 + mingle * 0.085),
    z: 0.48 + row * 0.96 + mingle * (0.31 + row * 0.37),
    y: (row === 0 ? 0.2 : 0) + mingle * 0.018 * Math.abs(Math.sin(phase)),
    yaw: -x * 0.08 + mingle * (col % 2 ? -1 : 1) * 0.94,
    lean: 0.018 * Math.sin(time * 2 + index),
  };
}
