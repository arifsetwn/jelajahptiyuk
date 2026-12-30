import { groundY, shore } from "../lake";
import {
  BufferGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  SphereGeometry,
} from "three";
import type { Facade } from "./landmarkGeometry";
const white = "#faf7ec",
  sand = "#dbceb6",
  metal = "#9ca9b1",
  ink = "#273a4c",
  blue = "#305fa3",
  glass = "#416c85",
  wood = "#895334",
  lite = "#d8e8e8";
function windowBay(
  m: Facade,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  far: boolean,
) {
  m.box([x, y, z], w, h, 0.08, glass);
  if (!far) {
    for (const side of [-1, 1])
      m.box([x + (side * w) / 2, y, z + 0.055], 0.045, h, 0.1, metal);
    m.box([x, y + h / 2, z + 0.08], w + 0.12, 0.075, 0.17, lite);
    m.box([x, y, z + 0.05], 0.046, h, 0.04, lite);
    m.box([x, y + 0.23 * h, z + 0.05], w, 0.045, 0.04, lite);
    m.box([x, y - h / 2, z + 0.05], w + 0.06, 0.055, 0.12, white);
  }
}
function library(m: Facade, far: boolean) {
  m.box([0, 2.37, -0.27], 6.36, 4.74, 3.41, white);
  for (let j = 0; j < 3; j++) {
    const y = 0.86 + 1.52 * j;
    for (let i = -2; i <= 2; i++) {
      windowBay(m, i * 1.19, y, 1.46, 1.01, 1.04, far);
      m.box([i * 1.19, y, -2], 1, 1, 0.07, ink);
    }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++)
        m.box([s * 3.19, y, -1.46 + k * 1.12], 0.07, 1, 0.85, ink);
      m.box([s * 2.26, y + 0.61, 1.68], 1.96, 0.12, 0.67, metal);
    }
  }
  m.box([0, 4.76, 0], 6.83, 0.2, 4.17, ink);
  m.roof(0, 0, 4.85, 6.58, 4.23, 0.84, 3.7);
  m.box([0, 2.57, 1.73], 2.55, 4.48, 0.56, "#81786c");
  for (const x of [-1.18, 1.18]) m.box([x, 2.45, 2.06], 0.2, 4.88, 0.19, sand);
  windowBay(m, 0, 1.05, 2.04, 1.98, 2, far);
  windowBay(m, 0, 3.62, 2.04, 1.92, 1.65, far);
  m.box([0, 2.19, 1.96], 3.23, 0.13, 0.65, white);
  m.box([0, 2.48, 2.1], 4, 0.54, 0.18, ink);
  if (!far)
    for (let i = -5; i <= 5; i++)
      m.box([i * 0.16, 3.64, 2.17], 0.042, 1.72, 0.09, sand);
}
function mmc(m: Facade, far: boolean) {
  const green = "#91c94e";
  m.box([0, 1.74, -0.18], 4.8, 3.48, 2.96, green);
  m.box([-0.37, 3.68, -0.53], 3.6, 1.04, 2.13, white);
  m.roof(-0.37, -0.53, 4.2, 4.02, 2.4, 0.37, 2.17);
  m.roof(-0.37, -0.53, 4.55, 1.91, 1.62, 0.66, 0.23);
  for (let i = -1; i <= 1; i++)
    windowBay(m, -0.38 + i, 3.79, 0.55, 0.78, 0.56, far);
  m.box([0.78, 2.76, 1.39], 1.17, 2.55, 0.39, green);
  m.roof(0.78, 1.36, 4.02, 1.4, 0.96, 0.38, 0.36);
  for (const x of [-2.33, -0.73, 0.11, 1.41, 2.34])
    m.box([x, 1.74, 1.38], 0.064, 3.48, 0.14, blue);
  for (const x of [-1.78, -0.75, 1.9]) {
    windowBay(m, x, 0.85, 1.36, 0.78, 1.55, far);
    windowBay(m, x, 2.59, 1.36, 0.79, 1.12, far);
  }
  for (const s of [-1, 1]) {
    m.box([s * 2.41, 2.61, -0.3], 0.07, 1, 1.83, glass);
    m.beam([0.78, 3.61, 1.64], [0.78 + s * 0.37, 3.2, 1.64], 0.085, blue);
    m.beam([0.78 + s * 0.37, 3.2, 1.64], [0.78, 2.86, 1.64], 0.085, blue);
    m.beam([-0.72, 3.65, 1.69], [-0.72 + s * 0.67, 3.14, 1.69], 0.14, white);
  }
  m.box([0.78, 2.51, 1.62], 0.31, 1.31, 0.09, blue);
  m.box([-0.72, 3.06, 1.56], 1.65, 0.45, 0.19, blue);
  m.box([-0.42, 1.72, 1.54], 4.16, 0.16, 0.64, metal);
  for (const x of [-2.32, 0.11]) m.box([x, 0.85, 1.77], 0.09, 1.7, 0.09, blue);
  if (!far)
    for (let j = 0; j < 4; j++)
      m.box([-1.12, 2.01 + 0.103 * j, 1.58], 2.51, 0.038, 0.052, metal);
}
function sudalmiyah(m: Facade, far: boolean) {
  const honey = "#e4ad51",
    violet = "#664a90";
  m.box([0, 2.03, -0.22], 5.84, 4.06, 3.29, honey);
  m.box([0, 1.04, 1.43], 5.69, 2.08, 0.12, ink);
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.18;
    windowBay(m, x, 3.05, 1.47, 0.96, 1.13, far);
    for (const s of [-1, 1]) {
      m.box([x + s * 0.555, 0.63, 1.86], 0.105, 1.26, 0.18, white);
      m.beam(
        [x + s * 0.555, 1.23, 1.86],
        [x + s * 0.4, 1.62, 1.86],
        0.115,
        white,
      );
      m.beam([x + s * 0.4, 1.62, 1.86], [x, 1.99, 1.86], 0.115, white);
    }
  }
  for (const s of [-1, 1]) {
    m.box([s * 2.95, 2.92, -0.31], 0.12, 1.13, 2.63, ink);
    for (const z of [-1.77, -0.65, 0.57, 1.77])
      m.box([s * 3.02, 1.98, z], 0.2, 3.96, 0.19, white);
  }
  m.box([0, 2.09, 0], 6.29, 0.19, 4.12, white);
  m.box([0, 4.04, 0], 6.94, 0.23, 4.55, white);
  m.box([0, 3.71, 2.13], 4.19, 0.41, 0.17, "#614628");
  m.drum(4.31, 0.34, 1.54, white);
  m.add(
    new SphereGeometry(1.51, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2)
      .scale(1, 0.78, 1)
      .translate(0, 4.47, 0),
    violet,
  );
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    m.box(
      [1.54 * Math.sin(a), 4.32, 1.54 * Math.cos(a)],
      0.18,
      0.18,
      0.04,
      violet,
      a,
    );
    if (!far)
      for (let j = 0; j < 3; j++) {
        const b = a + (j * Math.PI) / 24,
          r = 1.51 * Math.cos(0.18 + j * 0.19);
        m.box(
          [
            r * Math.sin(b),
            4.47 + 1.18 * Math.sin(0.18 + j * 0.19),
            r * Math.cos(b),
          ],
          0.18,
          0.15,
          0.07,
          j === 1 ? white : "#d395a4",
          b,
        );
      }
  }
  m.drum(5.84, 0.43, 0.042, "#d7a14a");
  m.add(new IcosahedronGeometry(0.117, 1).translate(0, 6.04, 0), "#ffce65");
}
function hospital(m: Facade, far: boolean) {
  const silver = "#ced4d9";
  m.box([0, 3.34, -0.34], 8.99, 6.68, 4.71, silver);
  m.box([0, 3.91, 2.04], 8.52, 5.3, 0.12, "#426886");
  for (let i = -7; i <= 7; i++)
    m.box([i * 0.59, 3.91, 2.129], 0.039, 5.35, 0.045, lite);
  for (let i = 0; i < 8; i++)
    m.box([0, 1.44 + i * 0.71, 2.14], 8.57, 0.036, 0.05, lite);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const y = 0.81 + j * 1.24;
      m.box([side * 4.51, y, -0.58], 0.07, 0.7, 3.66, glass);
      m.box([side * 2.1, y, -2.72], 3.68, 0.68, 0.11, glass);
    }
    if (!far)
      for (let j = 0; j < 8; j++)
        m.box([side * 4.56, 3.32, -2.4 + j * 0.53], 0.14, 6.59, 0.094, metal);
  }
  // Folded metal planes over the blue curtain wall.
  const facet = (coords: number[][], color: string, z: number) => {
    const p = (i: number): [number, number, number] => [
      coords[i][0],
      coords[i][1],
      z,
    ];
    m.quad(p(0), p(1), p(2), p(3), color);
  };
  facet(
    [
      [-4.54, 6.66],
      [4.54, 6.66],
      [1.86, 5.34],
      [-3.16, 5.95],
    ],
    silver,
    2.24,
  );
  facet(
    [
      [-4.54, 6.66],
      [-3.07, 5.95],
      [-4.06, 3.6],
      [-4.54, 2.39],
    ],
    "#adb9c1",
    2.25,
  );
  facet(
    [
      [-4.54, 4.55],
      [1.89, 5.38],
      [0.61, 4.33],
      [-4.54, 3.36],
    ],
    silver,
    2.27,
  );
  facet(
    [
      [-4.54, 3.49],
      [-3.39, 3.67],
      [-2.55, 1.04],
      [-4.54, 1.53],
    ],
    "#b3bbc6",
    2.28,
  );
  facet(
    [
      [-3.28, 1.07],
      [2.09, 5.67],
      [4.54, 6.66],
      [-1.24, 1.07],
    ],
    "#e3e5e6",
    2.29,
  );
  facet(
    [
      [0.8, 4.45],
      [4.54, 6.66],
      [4.54, 1.15],
      [4.27, 1.15],
    ],
    "#adb7c6",
    2.31,
  );
  m.box([0, 6.79, -0.26], 8.27, 0.32, 4.71, white);
  m.box([0, 6.96, -0.28], 7.86, 0.09, 4.44, metal);
  m.box([0, 0.66, 2.09], 8.9, 1.32, 0.65, white);
  windowBay(m, -1.41, 0.66, 2.48, 3.5, 1.32, far);
  m.box([-0.88, 1.39, 2.49], 6.75, 0.17, 0.96, silver);
  m.box([1.84, 0.69, 2.53], 2.21, 1.35, 0.58, white);
  m.box([0, 6.41, 2.36], 5.21, 0.42, 0.12, ink);
}
function kantin(m: Facade, far: boolean) {
  m.box([0, 0.075, 0], 7.12, 0.15, 5.11, sand);
  for (const s of [-1, 1]) {
    m.quad(
      [-3.58, 3.46, 0],
      [3.58, 3.46, 0],
      [3.58, 2.91, s * 2.59],
      [-3.58, 2.91, s * 2.59],
      white,
    );
    for (let j = 0; j < 4; j++) {
      const x = -3.36 + 2.24 * j;
      m.box([x, 1.53, s * 2.26], 0.091, 3, 0.091, metal);
      m.beam([x, 2.94, s * 2.5], [x, 3.43, 0], 0.081, metal);
      m.beam([x, 2.18, s * 2.26], [x, 3.17, s * 1.17], 0.068, metal);
    }
    if (!far)
      for (let j = 1; j <= 6; j++)
        m.box([0, 3.4 - 0.08 * j, s * 0.37 * j], 7.14, 0.049, 0.048, metal);
  }
  for (const [i, tint] of ["#bd5336", "#398671", "#dfa046"].entries()) {
    const x = (i - 1) * 2.22;
    m.box([x, 1.29, -2.23], 2.18, 2.35, 0.15, white);
    m.box([x, 0.61, -1.09], 2.11, 0.95, 0.55, tint);
    m.box([x, 1.08, -1.09], 2.18, 0.09, 0.62, wood);
    m.box([x + .69, 1.31, -1.09], .64, .36, .42, "#90b9ba");
    m.box([x, 2.25, -1.37], 2.12, 0.49, 0.13, tint);
    if (!far)
      for (let k = -2; k <= 2; k++)
        m.box([x + k * 0.32, 2.24, -1.27], 0.21, 0.27, 0.05, white);
  }
  m.box([0, 2.72, 2.37], 4.03, 0.39, 0.11, "#165a56");
}
function danau(m: Facade, _far: boolean) {
  // Short radial spans keep the water above the curved terrain.
  const ring = (scale: number, height: number) =>
    shore.map((point) => {
      const p = point.clone().multiplyScalar(scale);
      p.y = groundY(p.x, p.z) + height;
      return p;
    });
  let inner = ring(0, 0.09);
  function band(scale: number, height: number, color: string) {
    const outer = ring(scale, height);
    const faces: number[] = [];
    for (let i = 0; i < shore.length; i++) {
      const j = (i + 1) % shore.length,
        k = i + shore.length;
      faces.push(i, k, j + shore.length);
      if (inner[0].z !== 0) faces.push(i, j + shore.length, j);
    }
    m.add(
      new BufferGeometry().setFromPoints([...inner, ...outer]).setIndex(faces),
      color,
    );
    inner = outer;
  }
  for (let i = 1; i <= 7; i++) band(i * 0.11, 0.09, "#32777b");
  band(0.87, 0.09, "#398688");
  band(0.96, 0.09, "#529d94");
  band(1, 0.14, "#b6ab80");
  band(1.07, -0.025, "#849855");

  for (let i = 0; i < shore.length; i++) {
    const { x, z } = shore[i];
    if ((z > 5 && Math.abs(x) < 3) || i % 7 < 3) continue;
    const y = groundY(x, z);
    m.add(
      new IcosahedronGeometry(0.36).scale(1, 0.47, 1).translate(x, y + 0.15, z),
      i % 2 ? "#83ae50" : "#609450",
    );
  }
}
export const campusTwo = { library, mmc, sudalmiyah, hospital, danau, kantin };
