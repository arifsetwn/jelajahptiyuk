import { CylinderGeometry, IcosahedronGeometry, TorusGeometry } from "three";
import type { Facade } from "./landmarkGeometry";

const white = "#fff7e3",
  gold = "#edb441",
  teal = "#218e91",
  timber = "#643c29",
  slate = "#49464b",
  glass = "#233e4c",
  jade = "#408065",
  cream = "#edd5a1";
function hip(
  m: Facade,
  y: number,
  w: number,
  d: number,
  h: number,
  c = slate,
  z = 0,
  r = 0.24,
) {
  m.box([0, y, z], w, 0.12, d, timber);
  m.add(
    new CylinderGeometry(r, 1, h, 4, 1, false, Math.PI / 4)
      .scale(w / Math.SQRT2, 1, d / Math.SQRT2)
      .translate(0, y + h / 2, z),
    c,
  );
}
function arch(
  m: Facade,
  x: number,
  z: number,
  y: number,
  r: number,
  c: string,
) {
  m.box([x, y / 2, z], r * 2, y, 0.1, glass);
  m.add(
    new CylinderGeometry(r, r, 0.1, 20).rotateX(Math.PI / 2).translate(x, y, z),
    glass,
  );
  m.add(
    new TorusGeometry(r, 0.085, 5, 16, Math.PI).translate(x, y, z + 0.06),
    c,
  );
  for (const s of [-1, 1])
    m.box([x + s * r, y / 2, z + 0.06], 0.16, y, 0.16, c);
}
function columns(m: Facade, xs: number[], z: number, h: number, c: string) {
  for (const x of xs) {
    m.box([x, h / 2, z], 0.19, h, 0.19, c);
    for (const y of [0.27, h - 0.18]) m.box([x, y, z], 0.32, 0.26, 0.32, gold);
  }
}
function pasar(m: Facade, far: boolean) {
  if (!far) {
    for (const side of [-1, 1]) {
      m.box([side * 1.84, 0.21, 3.54], 0.46, 0.42, 0.34, cream);
      m.box([side * 1.84, 3.88, 3.54], 0.48, 0.18, 0.33, cream);
    }
    m.box([0, 0.06, 3.64], 2.82, 0.12, 0.33, "#b9ad91");
  }
  m.box([0, 1.44, -0.55], 11.4, 2.88, 5.65, cream);
  hip(m, 2.88, 11.9, 6.35, 1.55, "#755042", -0.55, 0.52);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = s * (2.62 + i * 1.14);
      arch(m, x, 2.29, 1.8, 0.42, white);
      m.box([x, 1.36, 2.38], 0.06, 1.74, 0.08, timber);
      m.box([x, 0.45, 2.98], 1, 0.82, 0.72, timber);
      for (let j = -1; j <= 1; j++)
        m.add(
          new IcosahedronGeometry(0.19, 0).translate(x + j * 0.31, 0.97, 3),
          j === 0 ? jade : gold,
        );
    }
    for (let i = 0; i < 10; i++)
      m.box(
        [s * (2.23 + i * 0.365), 1.69, 2.96],
        0.366,
        0.13,
        1.42,
        i % 2 ? white : "#e17532",
      );
  }
  m.box([0, 2.14, 1.8], 4.18, 4.28, 3.4, white);
  hip(m, 4.29, 4.66, 3.98, 1.7, "#67463d", 1.8, 0.13);
  arch(m, 0, 3.53, 1.66, 1.34, timber);
  for (let i = -3; i <= 3; i++)
    m.box([i * 0.32, 2.23, 3.61], 0.06, 1.37 - Math.abs(i) * 0.16, 0.07, cream);
  m.box([0, 1.83, 3.64], 2.72, 0.13, 0.12, cream);
  for (const x of [-1.84, 1.84]) m.box([x, 2, 3.53], 0.26, 4, 0.18, cream);
}
function keraton(m: Facade) {
  m.box([0, 1.5, -1.42], 10.9, 3, 4.5, white);
  hip(m, 3, 11.6, 5.2, 1.35, "#585668", -1.42, 0.53);
  for (const x of [-4.6, -3.3, 3.3, 4.6]) arch(m, x, 0.86, 1.76, 0.48, teal);
  m.box([0, 1.89, 1], 4.5, 3.78, 1.7, teal);
  m.box([0, 1.65, 1.9], 2.7, 3.3, 0.16, timber);
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++)
      m.box([s * (0.32 + j * 0.37), 1.7, 2], 0.08, 2.88, 0.07, gold);
  columns(m, [-2.76, -2.3, 2.3, 2.76], 3.32, 3.65, teal);
  m.box([0, 3.68, 3.29], 6.32, 0.57, 0.42, white);
  hip(m, 4, 6.92, 4.74, 1.6, "#53616b", 1.94, 0.42);
  for (let i = -10; i <= 10; i++)
    m.add(
      new IcosahedronGeometry(0.14).translate(i * 0.3, 3.39, 3.51),
      i % 2 ? gold : white,
    );
  for (const x of [-1.84, 1.84]) {
    m.box([x, 0.26, 3.8], 0.75, 0.52, 0.72, slate);
    m.add(
      new IcosahedronGeometry(0.39, 1)
        .scale(1, 1.43, 1)
        .translate(x, 0.97, 3.8),
      "#343339",
    );
    m.add(new IcosahedronGeometry(0.28, 1).translate(x, 1.57, 3.8), slate);
  }
}
function pura(m: Facade) {
  m.box([0, 0.17, 0], 11, 0.34, 7.6, white);
  for (const z of [-3.18, 0, 3.18])
    columns(m, [-4.92, -3.28, -1.64, 0, 1.64, 3.28, 4.92], z, 2.97, "#64b698");
  m.box([0, 2.85, 0], 10.64, 0.35, 6.93, jade);
  for (const z of [-3.51, 3.51]) m.box([0, 2.98, z], 10.72, 0.1, 0.09, gold);
  hip(m, 3.1, 11.8, 8.18, 1.06, "#695449", 0, 0.52);
  hip(m, 4.17, 6.3, 4.45, 2.1, slate, 0, 0.22);
  for (const x of [-3, 0, 3]) {
    m.box([x, 2.57, 1.4], 0.05, 0.86, 0.05, gold);
    m.add(new IcosahedronGeometry(0.25, 1).translate(x, 2.13, 1.4), "#ffdb71");
  }
  m.box([0, 0.1, 4], 3.6, 0.2, 0.76, cream);
}
function agung(m: Facade) {
  m.box([0, 1.22, -0.86], 7.8, 2.44, 6.2, white);
  for (const x of [-3, -1.5, 0, 1.5, 3]) arch(m, x, 2.27, 1.23, 0.52, jade);
  for (let i = 0; i < 3; i++) {
    const w = 8.38 - i * 2.52;
    hip(m, 2.49 + 1.24 * i, w, w * 0.84, 1.21, slate, -0.86, 0.42);
  }
  m.add(
    new CylinderGeometry(0.04, 0.21, 0.63, 8).translate(0, 6.48, -0.86),
    gold,
  );
  m.box([0, 1.58, 3.96], 5.1, 3.16, 0.62, white);
  for (const x of [-1.17, 1.17]) arch(m, x, 4.29, 1.27, 0.93, "#487794");
  for (const x of [-2.56, 2.56]) {
    m.box([x, 1.88, 3.97], 0.62, 3.76, 0.83, white);
    m.add(
      new CylinderGeometry(0.04, 0.47, 0.63, 8).translate(x, 4.03, 3.97),
      jade,
    );
  }
  m.add(
    new CylinderGeometry(0.38, 0.38, 0.15, 16)
      .rotateX(Math.PI / 2)
      .translate(0, 3.29, 4.2),
    gold,
  );
  for (const [y, r, h] of [
    [2.55, 0.5, 5.1],
    [5.2, 0.74, 0.24],
    [5.8, 0.42, 1],
    [6.36, 0.6, 0.15],
  ])
    m.add(new CylinderGeometry(r, r, h, 8).translate(4.59, y, -2), white);
  m.add(new CylinderGeometry(0.05, 0.67, 1.22, 8).translate(4.59, 7, -2), jade);
}
function loji(m: Facade) {
  m.box([0, 1.4, -0.55], 9.7, 2.8, 4.55, white);
  hip(m, 2.85, 10.72, 5.64, 1.84, "#62514a", -0.55, 0.34);
  m.box([0, 4.95, -0.55], 1.9, 0.76, 1.5, cream);
  for (let i = -2; i <= 2; i++)
    m.box([i * 0.33, 4.98, 0.22], 0.24, 0.53, 0.07, i % 2 ? teal : gold);
  hip(m, 5.36, 2.46, 2, 0.74, slate, -0.55);
  for (const x of [-4, -2.9, -1.43, 0, 1.43, 2.9, 4]) {
    m.box([x, 1.24, 1.77], 0.85, 2.34, 0.15, timber);
    m.box([x, 1.55, 1.87], 0.68, 1.32, 0.08, glass);
    m.box([x, 1.55, 1.93], 0.055, 1.32, 0.07, white);
  }
  columns(m, [-2.47, -2.08, 2.08, 2.47], 3, 2.73, white);
  m.box([0, 2.65, 2.55], 5.73, 0.39, 1.74, cream);
  hip(m, 2.9, 5.92, 2.2, 0.61, slate, 2.3);
}
function manahan(m: Facade, far: boolean) {
  m.drum(0.12, 0.24, 6.2, "#36965c", 4.55);
  for (const x of [-2.2, 2.2]) m.box([x, 0.255, 0], 0.07, 0.03, 3.5, white);
  for (const s of [-1, 1]) m.box([0, 0.255, s * 1.75], 4.46, 0.03, 0.07, white);
  m.add(
    new TorusGeometry(0.62, 0.036, 5, 22)
      .rotateX(Math.PI / 2)
      .translate(0, 0.265, 0),
    white,
  );
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24,
      x = Math.sin(a),
      z = Math.cos(a);
    const yaw = Math.atan2(x * 4.3, z * 5.8);
    m.box([x * 5.68, 1.38, z * 4.14], 0.81, 2.7, 0.58, glass, yaw);
    if (far) {
      m.box([x * 4.33, 1, z * 3.28], 0.78, 1.42, 1.46, "#c6602d", yaw);
      m.box([x * 5.35, 2.8, z * 4], 0.91, 0.22, 1.68, white, yaw);
      continue;
    }
    for (let j = 0; j < 4; j++)
      m.box(
        [x * (3.52 + j * 0.42), 0.46 + j * 0.34, z * (2.49 + j * 0.31)],
        0.69,
        0.38,
        0.56,
        j % 2 ? "#bc4134" : "#ed8e2f",
        yaw,
      );
    m.box(
      [x * 6, 1.91, z * 4.47],
      0.37,
      1.59,
      0.18,
      i % 2 ? "#b74531" : "#d78828",
      yaw,
    );
    const p = (n: number, y: number): [number, number, number] => [
      6.13 * Math.sin(n),
      y,
      4.59 * Math.cos(n),
    ];
    m.beam(p(a, 1.15), p(a + 0.125, 2.68), 0.104, gold);
    m.beam(p(a, 2.68), p(a + 0.125, 1.15), 0.104, cream);
    m.box([x * 5.35, 2.8, z * 4], 0.91, 0.22, 1.68, white, yaw);
  }
  m.box([0, 1.09, 4.53], 4.8, 0.49, 0.67, "#8f3026");
  for (const x of [-2, -1, 0, 1, 2])
    m.box([x, 0.45, 4.7], 0.12, 0.9, 0.14, white);
}
function slamet(m: Facade) {
  const bronze = "#49534b";
  m.drum(0.14, 0.28, 1.86, "#989289");
  m.drum(0.36, 0.2, 1.48, slate);
  m.box([0, 1.19, 0], 1.63, 1.58, 1.43, "#766554");
  m.box([0, 1.32, 0.74], 1.48, 0.62, 0.08, "#272c29");
  m.box([0, 2, 0], 1.95, 0.2, 1.72, slate);
  for (const s of [-1, 1]) {
    m.box([s * 0.24, 2.2, s * 0.25], 0.29, 0.2, 0.48, bronze);
    m.beam([s * 0.24, 2.27, s * 0.22], [s * 0.16, 3.21, 0], 0.26, bronze);
  }
  m.add(
    new CylinderGeometry(0.45, 0.34, 1.05, 8)
      .scale(1, 0.98, 0.59)
      .translate(0, 3.68, 0),
    bronze,
  );
  m.box([0, 3.44, 0], 0.8, 0.1, 0.49, "#282f2a");
  m.add(
    new IcosahedronGeometry(0.3, 1)
      .scale(0.91, 1.22, 0.91)
      .translate(0, 4.52, 0.04),
    bronze,
  );
  m.box([0, 4.54, 0.31], 0.1, 0.12, 0.09, bronze);
  m.add(
    new CylinderGeometry(0.31, 0.33, 0.17, 10).translate(0, 4.81, 0.05),
    bronze,
  );
  m.box([0, 4.76, 0.31], 0.46, 0.06, 0.26, bronze);
  m.beam([-0.34, 4, 0], [-0.76, 4.35, 0.19], 0.22, bronze);
  m.beam([-0.76, 4.35, 0.19], [-1.17, 4.88, 0.55], 0.19, bronze);
  m.add(new IcosahedronGeometry(0.16, 1).translate(-1.2, 4.95, 0.6), bronze);
  m.beam([0.35, 4, 0], [0.59, 3.56, 0.12], 0.22, bronze);
  m.beam([0.59, 3.56, 0.12], [0.34, 3.39, 0.34], 0.19, bronze);
}
export const soloDesigns = {
  pasar,
  keraton,
  pura,
  agung,
  loji,
  manahan,
  slamet,
};
