import { CylinderGeometry } from "three";
import type { Facade } from "./landmarkGeometry";

const plaster = "#f3eee2",
  concrete = "#d0cbbe",
  beam = "#504740",
  tile = "#ac5844",
  pane = "#344c5a",
  white = "#fffcf5",
  brass = "#d4af60";
function glazing(
  m: Facade,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  far: boolean,
) {
  m.box([x, y, z], w, h, 0.075, pane);
  if (!far) {
    for (const side of [-1, 1])
      m.box(
        [x + (side * w) / 2, y, z + 0.055],
        0.055,
        h + 0.05,
        0.105,
        concrete,
      );
    m.box([x, y + h / 2, z + 0.065], w + 0.12, 0.075, 0.16, white);
    m.box([x, y, z + 0.05], 0.045, h, 0.04, concrete);
    m.box([x, y + h * 0.25, z + 0.05], w, 0.036, 0.04, concrete);
    m.box([x, y - h / 2, z + 0.05], w + 0.08, 0.065, 0.11, white);
  }
}

// Common open corridors based on the FHIP reference. The stair bay moves
// between blocks so the approach and the building letter stay distinct.
function faculty(floors: number, stair: number) {
  return (m: Facade, far: boolean) => {
    const h = floors * 1.64;
    m.box([0, h / 2, -0.31], 6.36, h, 3.08, plaster);
    for (let i = 0; i < floors; i++) {
      const y = i * 1.64;
      m.box([0, y + 0.08, 0], 6.56, 0.16, 4.15, concrete);
      for (let j = -2; j <= 2; j++) {
        const x = j * 1.22;
        if (i === 0 && j === 0) glazing(m, x, 0.76, 1.26, 1.07, 1.38, far);
        else glazing(m, x, y + 0.88, 1.26, 0.94, 0.87, far);
        m.box([x, y + 0.91, -1.87], 1, 0.82, 0.06, pane);
      }
      for (const s of [-1, 1]) {
        for (const z of [-1.18, 0.24])
          m.box([3.2 * s, y + 0.88, z], 0.07, 0.9, 0.98, pane);
        if (!far) m.box([s * 2.3, y + 1.29, 1.47], 0.6, 0.31, 0.3, concrete);
      }
      if (i) {
        m.box([0, y + 0.33, 1.98], 6.5, 0.55, 0.14, plaster);
        m.box([0, y + 0.64, 1.98], 6.56, 0.065, 0.18, beam);
        m.box([0, y + 0.05, 2.09], 6.6, 0.13, 0.26, tile);
        if (!far) m.box([0, y + 0.78, 1.99], 6.53, 0.035, 0.045, beam);
      }
    }
    for (let j = -2; j <= 2; j++)
      for (const s of [-1, 1]) {
        if (s === 1 && j !== 2) continue;
        m.box([j * 1.22 + s * 0.61, h / 2, 1.89], 0.14, h, 0.15, beam);
      }
    m.box([0, h, 0], 6.68, 0.14, 4.31, beam);
    m.roof(0, 0, h + 0.07, 6.64, 4.29, 0.66, 4.5);
    m.box([stair, h / 2 + 0.15, 1.66], 1.19, h + 0.3, 0.92, plaster);
    for (let j = 0; j < floors; j++) {
      const y = j * 1.64;
      if (j === 0 && stair === 0) glazing(m, 0, 0.7, 2.14, 1.01, 1.4, far);
      else glazing(m, stair, y + 0.85, 2.14, 0.78, 0.91, far);
      if (stair !== 0 || j > 0)
        m.box([stair, y + 1.45, 2.13], 1.34, 0.1, 0.31, beam);
    }
    m.box([stair, h + 0.33, 1.63], 1.42, 0.15, 1.22, tile);
    m.box([0, 1.57, 2.1], 2.02, 0.39, 0.28, beam);
  };
}
function office(m: Facade, far: boolean) {
  m.box([0, 1.22, -0.18], 4.83, 2.44, 2.98, plaster);
  glazing(m, -1.27, 0.89, 1.33, 1.06, 1.76, far);
  glazing(m, 0.78, 1.19, 1.33, 1.88, 1.12, far);
  for (const x of [-2.24, -0.44, 2.24])
    m.box([x, 1.19, 1.69], 0.16, 2.38, 0.2, beam);
  for (const s of [-1, 1])
    m.box([s * 2.42, 1.2, -0.23], 0.04, 1.08, 1.61, pane);
  m.box([0, 2.39, 0], 5.08, 0.18, 3.71, beam);
  m.roof(0, 0, 2.48, 4.95, 3.64, 0.73, 2.55);
  m.box([0, 2.13, 1.76], 3.46, 0.52, 0.17, "#194a70");
  m.box([0, 1.85, 1.76], 3.48, 0.055, 0.18, brass);
  m.box([0, 0.07, 1.58], 4.8, 0.14, 0.61, concrete);
}
function auditorium(m: Facade, far: boolean) {
  // The entrance is on the short end. The ridge follows the hall along Z.
  const front = 4.25,
    back = -5.08;
  m.box([0, 1.96, (front + back) / 2], 6.39, 3.92, front - back, plaster);
  m.roof(0, -0.33, 3.9, 9.88, 6.66, 1.18, 6.36, Math.PI / 2);
  for (const side of [-1, 1]) {
    m.box([side * 3.22, 0.21, -0.41], 0.13, 0.42, 9.35, concrete);
    m.box([side * 3.22, 2.57, -0.41], 0.13, 0.11, 9.35, white);
    for (let i = 0; i < 8; i++) {
      const z = back + 0.59 + i * 1.165;
      m.box([side * 3.21, 3.16, z], 0.095, 0.69, 0.88, pane);
      if (!far) {
        m.box([side * 3.27, 3.16, z], 0.04, 0.69, 0.045, concrete);
        m.box([side * 3.25, 1.94, z - 0.55], 0.16, 3.88, 0.125, white);
      }
    }
    m.box([side * 3.23, 1.07, -3.91], 0.1, 1.98, 1.06, beam);
    m.box([side * 3.31, 2.12, -3.91], 0.32, 0.11, 1.38, concrete);
  }
  for (let k = -2; k <= 2; k++)
    m.box([k * 1.16, 3.16, back], 0.86, 0.69, 0.08, pane);
  const entranceOffset = front - 1.05;
  for (const side of [-1, 1]) {
    glazing(m, side * 1.96, 1.19, entranceOffset + 1.11, 1.66, 2.22, far);
    m.box(
      [side * 2.96, 1.32, entranceOffset + 1.76],
      0.31,
      2.64,
      0.51,
      "#656467",
    );
    if (!far)
      for (let j = 0; j < 8; j++)
        m.box(
          [side * 2.96, 0.22 + j * 0.29, entranceOffset + 2.02],
          0.32,
          0.034,
          0.04,
          concrete,
        );
  }
  m.box([0, 1.33, entranceOffset + 1.47], 2.12, 2.66, 1.05, "#454343");
  m.box([0, 2.73, entranceOffset + 1.54], 6.88, 0.22, 1.46, white);
  m.box([0, 2.86, entranceOffset + 2.2], 6.9, 0.09, 0.11, beam);
  for (let i = -5; i <= 5; i++) {
    m.box([i * 0.56, 3.4, entranceOffset + 1.09], 0.46, 0.73, 0.08, pane);
    if (!far)
      for (const s of [-1, 1])
        m.beam(
          [i * 0.56 - 0.23, 3.4 + s * 0.36, entranceOffset + 1.15],
          [i * 0.56 + 0.23, 3.4 - s * 0.36, entranceOffset + 1.15],
          0.04,
          white,
        );
  }
  for (let i = 0; i < 3; i++)
    m.box(
      [0, 0.035 + i * 0.07, entranceOffset + 2.18 - i * 0.17],
      6.46,
      0.07,
      0.19,
      "#b57955",
    );
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    m.beam(
      [0.18 * Math.cos(a), 1.94 + 0.18 * Math.sin(a), entranceOffset + 2.02],
      [0.28 * Math.cos(a), 1.94 + 0.28 * Math.sin(a), entranceOffset + 2.02],
      0.041,
      brass,
    );
  }
}
function mosque(m: Facade, far: boolean) {
  m.box([-0.49, 1.87, -0.66], 5.38, 3.74, 2.83, white);
  m.box([-0.49, 1.05, 0.79], 5.38, 2.1, 0.44, plaster);
  glazing(m, -0.49, 0.91, 1.04, 1.68, 1.8, far);
  m.box([-0.49, 2.02, 1], 5.68, 0.17, 0.94, concrete);
  m.box([-0.49, 2.36, 1.36], 5.53, 0.59, 0.15, white);
  for (let j = -2; j <= 2; j++) {
    const x = -0.49 + j * 1.03;
    glazing(m, x, 2.85, 0.78, 0.87, 1.37, far);
    for (let i = 0; i < 10; i++) {
      const p = (n: number): [number, number, number] => [
        x + 0.46 * Math.cos((n * Math.PI) / 10),
        3.04 + 0.48 * Math.sin((n * Math.PI) / 10),
        0.87,
      ];
      m.beam(p(i), p(i + 1), 0.084, beam);
    }
    for (const s of [-1, 1]) {
      const u = x + s * 0.223;
      m.box([u, 2.34, 1.45], 0.35, 0.31, 0.05, tile);
      m.add(
        new CylinderGeometry(0.175, 0.175, 0.06, 12)
          .rotateX(Math.PI / 2)
          .translate(u, 2.49, 1.45),
        tile,
      );
    }
  }
  for (const x of [-3.1, 2.12]) m.box([x, 1.88, 1.15], 0.16, 3.76, 0.18, beam);
  m.box([-0.49, 3.77, -0.31], 5.72, 0.19, 3.64, beam);
  m.roof(-0.49, -0.31, 3.86, 5.7, 3.73, 1, 3.04);
  m.box([-0.49, 3.75, 1.55], 4.03, 0.35, 0.09, "#20566c");
  for (const side of [-1, 1]) {
    const x = -0.49 + side * 1.98;
    for (let i = 0; i < 12; i++)
      m.box(
        [x, 0.084 * (i + 1), 2.21 - i * 0.114],
        1.26,
        0.168 * (i + 1),
        0.129,
        i % 2 ? concrete : "#aaa699",
      );
    for (const s of [-1, 1])
      m.beam(
        [x + s * 0.61, 0.41, 2.21],
        [x + s * 0.61, 2.25, 0.97],
        0.114,
        white,
      );
  }
  // Octagonal minaret, alternating masonry chevrons.
  const drum = (y: number, h: number, r: number, color: string, top = r) =>
    m.add(new CylinderGeometry(top, r, h, 8).translate(2.84, y, -0.26), color);
  drum(2.27, 4.54, 0.41, plaster);
  for (let i = 0; i < 8; i++) {
    const at = (a: number, r: number, y: number): [number, number, number] => [
      2.84 + r * Math.sin(a),
      y,
      -0.26 + r * Math.cos(a),
    ];
    const a = (i * Math.PI) / 4,
      b = a + Math.PI / 4;
    m.beam(at(a, 0.42, 0.05), at(a, 0.42, 4.56), 0.06, beam);
    if (!far)
      m.box(
        at(a + Math.PI / 8, 0.39, 3.73),
        0.16,
        1.15,
        0.04,
        pane,
        a + Math.PI / 8,
      );
    for (let j = 0; j < 6; j++) {
      const y = 4.46 + j * 0.21 + (i % 2) * 0.15;
      m.quad(
        at(a, 0.581, y),
        at(b, 0.581, y + 0.15 * (i % 2 ? -1 : 1)),
        at(b, 0.581, y + 0.15 * (i % 2 ? -1 : 1) + 0.102),
        at(a, 0.581, y + 0.102),
        beam,
      );
    }
  }
  drum(5.08, 1.4, 0.568, white);
  drum(5.82, 0.15, 0.63, beam);
  drum(6.07, 0.38, 0.61, tile, 0.15);
  drum(6.39, 0.32, 0.042, brass);
}
function griya(m: Facade, far: boolean) {
  m.box([0, 2.88, -0.51], 7.94, 5.76, 3.62, plaster);
  for (let j = 0; j < 3; j++) {
    const y = 0.94 + j * 1.79;
    for (const side of [-1, 1])
      for (let k = 0; k < 3; k++)
        m.box([side * 3.99, y, k * 1.1 - 1.66], 0.05, 1.09, 0.85, pane);
    glazing(m, 3.12, y, 1.34, 1, 1.06, far);
    glazing(m, -0.4, y, 1.37, 5.51, 1.62, far);
    if (!far)
      for (let i = -3; i <= 3; i++)
        m.box([-0.4 + 0.71 * i, y, 1.44], 0.05, 1.61, 0.05, concrete);
  }
  for (const x of [-3.6, 2.15])
    m.add(new CylinderGeometry(0.15, 0.18, 4, 14).translate(x, 2, 2.05), white);
  m.box([-0.74, 1.98, 1.86], 6.04, 0.22, 0.91, white);
  m.box([-0.74, 3.88, 1.78], 6.35, 0.27, 1.03, concrete);
  m.box([0.69, 4.26, 2.25], 3.45, 0.61, 0.24, white);
  m.box([0, 5.66, 0], 8.22, 0.55, 4.85, white);
  // Interlocking eight-point rosettes on the projecting screen.
  const stone = "#eeeae2";
  m.box([-2.48, 3.48, 2.34], 2.78, 4.39, 0.1, beam);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 5; j++) {
      const cx = -3.38 + i * 0.9,
        cy = 1.75 + j * 0.86;
      if (far) {
        m.box([cx, cy, 2.41], 0.68, 0.67, 0.06, stone);
        continue;
      }
      const point = (k: number): [number, number, number] => [
        cx + Math.cos((k * Math.PI) / 8) * (k % 2 ? 0.249 : 0.474),
        cy + Math.sin((k * Math.PI) / 8) * (k % 2 ? 0.249 : 0.45),
        2.43,
      ];
      for (let k = 0; k < 16; k++) m.beam(point(k), point(k + 1), 0.061, stone);
    }
  for (const x of [-3.9, -1.07])
    m.box([x, 3.49, 2.42], 0.09, 4.47, 0.09, stone);
}

export const campusOne = {
  b: faculty(4, 1.86),
  c: faculty(3, 0),
  e: faculty(3, -1.86),
  pti: office,
  auditorium,
  masjid: mosque,
  griya,
};
