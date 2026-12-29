import { CylinderGeometry, Euler, Quaternion } from "three";
import { nodes } from "../data/roadNetwork";
import {
  HALF_CIRCLE,
  WORLD_RADIUS,
  worldPoint,
  worldSurfaceTilt,
} from "../worldGeometry";
import { Facade } from "./landmarkGeometry";

// The Solo junctions branch east. Stay west and continue past the map seam.
export const railX = -6.15;
export const start = nodes.gate[1] + 5.5;
export const end = 2 * HALF_CIRCLE + nodes.nw[1] - 5.5;
const scale = Math.cos(railX / WORLD_RADIUS);
const spacing = 5.95;
const travel = (end - start) / 2 - (spacing + 3.75) / scale;
const peakSpeed = 5; // metres per second
export const tripPeriod = (2 * Math.PI * travel * scale) / peakSpeed;

export function carriagePose(index: number, seconds: number) {
  const z =
    (start + end) / 2 +
    travel * Math.sin((seconds * 2 * Math.PI) / tripPeriod) +
    (index * spacing) / scale;
  return {
    position: worldPoint(railX, z),
    rotation: new Quaternion().setFromEuler(
      new Euler(...worldSurfaceTilt(railX, z)),
    ),
  };
}

export function trackGeometry() {
  const m = new Facade();
  const count = Math.ceil(((end - start) * scale) / 0.6);
  const step = ((end - start) * scale) / count;
  for (let i = 0; i < count; i++) {
    const z = (i + 0.5) * step;
    m.box([0, 0.01, z], 2.45, 0.11, step + 0.005, "#797774");
    m.box([0, 0.095, z], 1.94, 0.08, 0.19, "#695046");
    for (const side of [-1, 1]) {
      m.box([side * 0.55, 0.158, z], 0.105, 0.07, step + 0.002, "#414c56");
      m.box([side * 0.55, 0.206, z], 0.09, 0.03, step + 0.002, "#c1cbd2");
    }
  }
  for (const z of [0.26, count * step - 0.26]) {
    for (const side of [-1, 1])
      m.box([side * 0.55, 0.44, z], 0.13, 0.55, 0.14, "#343d47");
    m.box([0, 0.72, z], 1.65, 0.21, 0.16, "#c42329");
    for (const x of [-0.55, 0, 0.55])
      m.box([x, 0.72, z], 0.24, 0.22, 0.17, "#fff4d9");
  }
  // Warp the ballast, sleepers and rail heads together along the globe.
  for (let i = 0; i < m.positions.length; i += 3) {
    const [x, y, z] = m.positions.slice(i, i + 3);
    worldPoint(railX + x, start + z / scale, y).toArray(m.positions, i);
  }
  return m.finish();
}

const blue = "#1549a6",
  white = "#f5f6ed",
  glass = "#163447",
  red = "#df303b",
  steel = "#414b59",
  gold = "#ffa529";
export function carriageGeometry(cab: boolean, far = false) {
  const m = new Facade();
  m.box([0, 0.55, 0], 1.6, 0.3, 5.52, steel);
  m.box([0, 1.59, 0], 2.02, 1.86, 5.68, white);
  m.box([0, 0.86, 0], 2.045, 0.065, 5.69, "#3184c6");
  m.box([0, 2.39, 0], 2.05, 0.095, 5.69, gold);
  m.box([0, 2.55, 0], 2.08, 0.24, 5.7, blue);
  m.add(
    new CylinderGeometry(1, 1, 5.68, 12)
      .rotateX(Math.PI / 2)
      .scale(1.03, 0.32, 1)
      .translate(0, 2.57, 0),
    blue,
  );
  if (far) {
    for (const s of [-1, 1]) m.box([s * 1.02, 1.87, 0], 0.04, 0.7, 4.7, glass);
    if (cab) {
      m.box([0, 1.62, 2.57], 2.07, 2.03, 0.63, blue);
      m.box([0, 2, 2.91], 1.84, 0.75, 0.06, glass);
      m.box([0, 0.44, 2.82], 1.52, 0.25, 0.16, red);
    }
    return m.finish();
  }
  for (const z of [-1.55, 1.55]) {
    m.box([0, 2.89, z], 0.88, 0.13, 0.9, "#8798ad");
    for (let i = -2; i <= 2; i++)
      m.box([0, 2.966, z + i * 0.14], 0.72, 0.03, 0.07, steel);
  }
  for (const s of [-1, 1]) {
    for (const z of [-1.96, 1.96]) {
      m.add(
        new CylinderGeometry(0.235, 0.235, 0.19, 12)
          .rotateZ(Math.PI / 2)
          .translate(s * 0.55, 0.4, z),
        "#202b35",
      );
      m.add(
        new CylinderGeometry(0.113, 0.113, 0.04, 10)
          .rotateZ(Math.PI / 2)
          .translate(s * 0.81, 0.4, z),
        "#85929b",
      );
      m.box([s * 1.085, 1.29, z + 0.175], 0.035, 0.22, 0.038, steel);
      m.box([s * 1.025, 0.65, z], 0.14, 0.068, 0.73, steel);
      m.box([s * 0.75, 0.49, z], 0.13, 0.24, 0.67, steel);
      m.box([s * 1.025, 1.53, z], 0.06, 1.72, 0.65, blue);
      m.box([s * 1.06, 1.53, z], 0.025, 1.61, 0.51, white);
      m.box([s * 1.08, 1.89, z], 0.025, 0.64, 0.34, glass);
    }
    for (let i = -2; i <= 2; i++) {
      const z = i * 0.61;
      m.box([s * 1.02, 1.87, z], 0.055, 0.78, 0.49, "#8998a1");
      m.box([s * 1.05, 1.87, z], 0.03, 0.7, 0.425, glass);
      m.box([s * 1.07, 2.1, z], 0.012, 0.13, 0.4, "#547589");
    }
    m.box([0, 1.51, s * 2.85], 1.18, 1.86, 0.09, steel);
  }
  if (cab) {
    m.box([0, 1.62, 2.57], 2.07, 2.03, 0.63, blue);
    m.box([0, 1.59, 2.9], 0.55, 1.83, 0.08, white);
    m.box([0, 1.98, 2.95], 0.38, 0.71, 0.04, glass);
    m.box([0, 0.33, 2.82], 1.52, 0.15, 0.16, red);
    for (const s of [-1, 1]) {
      m.box([s * 0.65, 2, 2.892], 0.66, 0.87, 0.05, steel);
      m.beam([s * 0.45, 1.64, 2.948], [s * 0.77, 2.08, 2.948], 0.024, steel);
      m.box([s * 0.65, 2, 2.9], 0.59, 0.78, 0.06, glass);
      m.box([s * 0.65, 2.25, 2.94], 0.54, 0.16, 0.025, "#527693");
      m.beam([s * 0.78, 1.62, 2.95], [s * 0.49, 2.03, 2.95], 0.03, steel);
      m.box([s * 0.75, 1.03, 2.91], 0.25, 0.22, 0.08, steel);
      m.box([s * 0.75, 1.03, 2.96], 0.19, 0.15, 0.04, "#fff3ae");
      m.beam([s * 0.14, 2.75, 2.91], [s * 0.47, 3.1, 2.91], 0.19, red);
      m.add(
        new CylinderGeometry(0.105, 0.105, 0.12, 12)
          .rotateX(Math.PI / 2)
          .translate(s * 0.135, 2.98, 2.9),
        "#ffefac",
      );
    }
    m.box([0, 2.76, 2.9], 0.48, 0.18, 0.19, red);
    for (let i = -4; i <= 4; i++)
      m.box([i * 0.16, 0.49, 2.82], 0.06, 0.32, 0.08, red);
    m.box([0, 0.63, 2.91], 0.39, 0.22, 0.3, steel);
  }
  return m.finish();
}
