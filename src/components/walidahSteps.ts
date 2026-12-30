import { groundY } from "../lake";
import type { Facade } from "./landmarkGeometry";

// Shift each ring slightly towards the parade ground for a wider front flight.
export const steps = 13;
export const radius = 7.0;
export const offset = 1.22;
const landing = 5.2;
const segments = 40;
export const halfArc = 0.83;
type Point = [number, number, number];

export function ring(index: number, angle: number): Point {
  const t = index / steps;
  const r = landing + (radius - landing) * t;
  const x = r * Math.sin(angle);
  const z = r * Math.cos(angle) + offset * t;
  return [x, 0.47 * (1 - t) + groundY(x, z) * t, z];
}

export function addSteps(m: Facade) {
  for (let i = 0; i < steps; i++) {
    const profile = (j: number): Point[] => {
      const angle = halfArc * ((2 * j) / segments - 1);
      const inner = ring(i, angle);
      const [x, y, z] = ring(i + 1, angle);
      const top = inner[1];
      return [
        inner,
        [x, top, z],
        [x, top - 0.025, z],
        [x, i === steps - 1 ? y - 0.06 : y, z],
      ];
    };
    let a = profile(0);
    for (let j = 1; j <= segments; j++) {
      const b = profile(j);
      m.quad(a[0], a[1], b[1], b[0], "#78828b");
      m.quad(a[1], a[2], b[2], b[1], "#d1d5d3");
      m.quad(a[2], a[3], b[3], b[2], "#465460");
      a = b;
    }
  }

  // Close the exposed cheeks down to the curved lawn.
  for (const side of [-1, 1]) {
    const foot = ([x, , z]: Point): Point => [x, groundY(x, z) - 0.06, z];
    for (let i = 0; i < steps; i++) {
      const a = ring(i, side * halfArc),
        b = ring(i + 1, side * halfArc);
      m.quad(a, [b[0], a[1], b[2]], foot(b), foot(a), "#d9dad7");
    }
    const start = ramp(side, 0, 6.22);
    const corner = ramp(side, 0, 5.2);
    m.quad(corner, start, foot(start), foot(corner), "#d9dad7");
    for (let j = 0; j < 20; j++) {
      const a = j / 20,
        b = (j + 1) / 20;
      const at = (t: number, r: number, h = 0) => ramp(side, t, r, h);
      m.quad(at(a, 5.2), at(a, 6.22), at(b, 6.22), at(b, 5.2), "#adb3b5");
      for (const r of [5.2, 6.22]) {
        m.quad(at(a, r), at(b, r), at(b, r, -0.16), at(a, r, -0.16), "#f4f4ee");
        if (r === 5.2 && j < 2) continue;
        if (j % 2 === 0) m.beam(at(a, r), at(a, r, 0.46), 0.037, "#68737c");
        for (const h of [0.16, 0.31, 0.46])
          m.beam(at(a, r, h), at(b, r, h), 0.027, "#bac6d1");
        if (j === 19) m.beam(at(b, r), at(b, r, 0.46), 0.037, "#68737c");
      }
      if (j % 4 === 0) {
        const p = at(a, 5.8);
        m.beam(p, foot(p), 0.22, "#d2d5d5");
      }
    }
  }
  for (const angle of [-0.65, 0, 0.65]) {
    const tip = ring(steps, angle);
    const a = ring(0, angle - 0.08),
      b = ring(0, angle + 0.08);
    const apex: Point = [tip[0], 0.54, tip[2] - 0.65];
    for (const p of [a, b]) {
      p[1] = 0.54;
      m.quad(p, apex, tip, [p[0], -0.6, p[2]], "#fafaf4");
    }
    m.quad(a, b, apex, [apex[0], apex[1], apex[2] + 0.01], "#618146");
  }
}

export function ramp(side: number, t: number, r: number, h = 0): Point {
  const angle = side * (halfArc + 1.32 * t);
  const x = r * Math.sin(angle),
    z = r * Math.cos(angle);
  // Leave a level landing beside the opening in the inner rail.
  const slope = Math.max(0, (t - 0.1) / 0.9);
  return [x, 0.47 * (1 - slope) + groundY(x, z) * slope + h, z];
}

const hull: number[] = [];
for (const side of [-1, 1]) {
  for (let i = 0; i <= 12; i++) {
    for (const [x, , z] of [
      ring(steps, (side * i * halfArc) / 12),
      ramp(side, i / 12, 6.22),
      ring(0, side * (2.15 + (i * (Math.PI - 2.15)) / 12)),
    ]) {
      hull.push(x, -1.6, z, x, 1, z);
    }
  }
}
export const podiumHull = new Float32Array(hull);
