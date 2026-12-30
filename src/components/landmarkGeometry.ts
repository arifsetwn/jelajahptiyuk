import { campusTwo } from "./campusTwoGeometry";
import { campusOne } from "./campusOneGeometry";
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Vector3,
} from "three";

type P = [number, number, number];
const ivory = "#f3ebd5",
  trim = "#fffaf1",
  shadow = "#434446",
  metal = "#909696",
  glass = "#275176",
  sky = "#699abb",
  tile = "#ab5940",
  navy = "#1b3550";
const tau = 2 * Math.PI;
const polar = (angle: number, r: number, y: number): P => [
  Math.sin(angle) * r,
  y,
  Math.cos(angle) * r,
];

// Bake static primitives into a single flat-shaded vertex-colour mesh per landmark.
export class Facade {
  constructor(
    private textured = false,
    private gate = false,
  ) {}
  private batches = [[], [], [], []] as number[][];
  positions: number[] = [];
  colors: number[] = [];
  add(g: BufferGeometry, c: string) {
    const batch = [
      metal,
      "#929c9c",
      "#b9ad91",
      "#9ca9b1",
      "#d4af60",
      "#edb441",
    ].includes(c)
      ? 1
      : [glass, sky, "#376494", "#344c5a", "#416c85", "#233e4c"].includes(c)
        ? 2
        : [tile, "#bd6a4c", "#90432e", "#ac5844", "#49464b"].includes(c)
          ? this.gate
            ? 2
            : 3
          : 0;
    const pos = g.getAttribute("position"),
      color = new Color(c);
    for (let i = 0; i < (g.index?.count ?? pos.count); i++) {
      const j = g.index?.getX(i) ?? i;
      if (this.textured) this.batches[batch].push(this.positions.length / 3);
      this.positions.push(pos.getX(j), pos.getY(j), pos.getZ(j));
      this.colors.push(color.r, color.g, color.b);
    }
    g.dispose();
  }
  box(p: P, w: number, h: number, d: number, c: string, yaw = 0) {
    this.add(new BoxGeometry(w, h, d).rotateY(yaw).translate(...p), c);
  }
  beam(a: P, b: P, size: number, c: string) {
    const start = new Vector3(...a),
      end = new Vector3(...b),
      mid = start.clone().lerp(end, 0.5);
    const g = new BoxGeometry(size, size, start.distanceTo(end) + size * 0.35);
    g.lookAt(end.sub(start));
    this.add(g.translate(mid.x, mid.y, mid.z), c);
  }
  drum(y: number, h: number, r: number, c: string, depth = r, top = r) {
    this.add(
      new CylinderGeometry(top, r, h, 64)
        .scale(1, 1, depth / r)
        .translate(0, y, 0),
      c,
    );
  }
  // A hip roof with a broad, shallow lower skirt and steeper upper courses.
  roof(
    x: number,
    z: number,
    y: number,
    w: number,
    d: number,
    h: number,
    ridge: number,
    yaw = 0,
  ) {
    for (let i = 0; i < 6; i++) {
      const t = i / 6,
        b = (i + 1) / 6;
      const width = (u: number) => w + (ridge - w) * u;
      const g = new CylinderGeometry(
        width(b),
        width(t) * 1.045,
        h / 6,
        4,
        1,
        false,
        Math.PI / 4,
      );
      const v = g.getAttribute("position");
      for (let j = 0; j < v.count; j++)
        v.setZ(
          j,
          Math.sign(v.getZ(j)) *
            d *
            0.5 *
            (1 - (v.getY(j) > 0 ? b : t) + 0.035),
        );
      this.add(
        g
          .scale(Math.SQRT1_2, 1, 1)
          .rotateY(yaw)
          .translate(x, y + (h * (t + b)) / 2, z),
        i % 2 ? tile : "#bd6a4c",
      );
    }
    this.box([x, y + h, z], ridge + 0.13, 0.09, 0.14, "#90432e", yaw);
  }
  quad(a: P, b: P, c: P, d: P, color: string) {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3),
    );
    this.add(g, color);
  }
  finish() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    if (this.textured) {
      // Project each flat face on its dominant plane, in local metres.
      const normal = g.getAttribute("normal"),
        uv = [];
      for (let i = 0; i < normal.count; i++) {
        const x = this.positions[i * 3],
          y = this.positions[i * 3 + 1],
          z = this.positions[i * 3 + 2];
        const nx = Math.abs(normal.getX(i)),
          ny = Math.abs(normal.getY(i)),
          nz = Math.abs(normal.getZ(i));
        if (ny >= nx && ny >= nz) uv.push(x / 2.4, z / 2.4);
        else uv.push((nx > nz ? z : x) / 2.4, y / 2.4);
      }
      g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
      const indices: number[] = [];
      this.batches.forEach((batch, slot) => {
        if (!batch.length) return;
        g.addGroup(indices.length, batch.length, slot);
        for (const index of batch) indices.push(index);
      });
      g.setIndex(indices);
    }
    return g;
  }
}

function walidah(m: Facade, far: boolean) {
  m.drum(0.79, 1.6, 4.36, navy);
  m.drum(4.63, 6, 5.24, glass);
  for (let j = 0; j < 5; j++) {
    const y = 1.62 + j * 1.18;
    m.drum(y, 0.36, 5.42, ivory);
    if (!far) {
      m.drum(y + 0.24, 0.08, 5.43, metal);
      m.drum(y + 0.82, 0.09, 5.29, sky);
    }
  }
  m.drum(7.82, 0.44, 5.4, shadow);
  m.drum(8.12, 0.17, 5.98, trim);
  m.drum(8.3, 0.24, 5.91, "#929c9c", 5.91, 4.8);
  m.drum(8.44, 0.09, 4.78, ivory);
  const bays = 12;
  for (let i = 0; i < bays; i++) {
    const a = (i * tau) / bays;
    const at = (x: number, y: number, r = 5.59): P => [
      r * Math.sin(a) + x * Math.cos(a),
      y,
      r * Math.cos(a) - x * Math.sin(a),
    ];
    if (i === 3 || i === 9) continue;
    const front = i === 0;
    if (front) m.box(at(0, 4.74, 5.23), 2.72, 5.95, 0.22, "#376494", a);
    if (!far) {
      for (let k = -2; k <= 2; k++) {
        const u = a + (k * tau) / (bays * 5);
        m.box(polar(u, 5.28, 4.56), 0.06, 5.84, 0.12, ivory, u);
        m.beam(polar(u, 5.31, 7.36), polar(u, 5.9, 8.04), 0.062, trim);
      }
    }
    m.box(at(-1.43, 3.18, 5.36), 0.17, 6.42, 0.23, ivory, a);
    if (front) {
      if (!far)
        for (let row = 0; row < 3; row++)
          for (let col = -4; col <= 4; col++) {
            m.box(
              at(col * 0.28, 7.04 + row * 0.22, 5.36),
              0.105,
              0.12,
              0.05,
              navy,
              a,
            );
          }
      m.box(at(0, 0.86, 4.38), 1.65, 1.54, 0.12, sky, a);

      for (const s of [-1, 1]) {
        m.box(at(s * 1.24, 3.41), 0.18, 3.76, 0.24, trim, a);
        if (!far)
          for (let k = -2; k <= 2; k++) {
            const x = k * 0.47;
            m.beam(
              at(x, 5.25),
              at(
                x + (s * (1.23 - s * x)) / 2,
                5.25 + (2.09 * (1.23 - s * x)) / 2,
              ),
              0.085,
              ivory,
            );
            if (s === 1) m.box(at(x, 3.4), 0.078, 3.76, 0.12, trim, a);
          }
      }
    }
    for (const s of [-1, 1]) {
      const base = front ? 5.24 : 6.37;
      m.beam(
        at(s * (front ? 1.24 : 1.43), base, front ? 5.59 : 5.36),
        at(s * 0.85, base + (7.82 - base) * 0.48, 5.62),
        0.16,
        ivory,
      );
      m.beam(
        at(s * 0.85, base + (7.82 - base) * 0.48, 5.62),
        at(0, 7.82, 5.79),
        0.16,
        ivory,
      );
    }
  }
  // Taper the glass, ribs, arches and floor bands together below the eaves.
  for (let i = 0; i < m.positions.length; i += 3) {
    const scale = 0.77 + 0.23 * Math.min(1, m.positions[i + 1] / 8);
    // Recess both flanks between the wings and compress the rear bays.
    const z = m.positions[i + 2];
    m.positions[i] *= scale * (1 - 0.36 * Math.max(0, 1 - Math.abs(z) / 1.55));
    m.positions[i + 2] = scale * (z < -3.6 ? -3.6 + (z + 3.6) * 0.23 : z);
  }
  for (const side of [-1, 1]) {
    const blue = "#194e91";
    m.box([side * 3.1, 4.3, 0], 0.36, 7.5, 2.65, blue);
    for (const sign of [-1, 1]) {
      m.box([side * 3.58, 4.85, sign * 1.19], 1.7, 6.5, 0.13, blue);
      m.beam(
        [side * 4.21, 1.62, sign * 1.22],
        [side * 5.32, 8.1, sign * 1.22],
        0.19,
        trim,
      );
    }
    for (let j = 0; j < 6; j++) {
      const y = 1.74 + j * 1.16;
      m.box([side * (4.15 + j * 0.18), y, 0], 0.16, 0.17, 2.58, blue);
      if (!far) {
        const z = j % 2 ? 0.39 : -0.39;
        m.box([side * 3.61, y + 0.5, z], 0.54, 0.23, 1.01, trim);
        m.box([side * 3.89, y + 0.5, z], 0.03, 0.14, 0.91, navy);
      }
    }
  }
  m.drum(-0.16, 1.16, 5.18, "#505963");
  m.drum(0.43, 0.08, 5.21, trim);
  // Project the portico only over the entrance. The fascia carries the sign.
  const span = 1.05;
  const count = far ? 24 : 48;
  for (let i = 0; i < count; i++) {
    const a = span * ((2 * i) / count - 1),
      b = span * ((2 * (i + 1)) / count - 1);
    const section = (u: number) => [
      polar(u, 3.3, 1.47),
      polar(u, 5.94, 1.47),
      polar(u, 5.94, 1.82),
      polar(u, 3.3, 1.82),
    ];
    const left = section(a),
      right = section(b);
    for (let k = 0; k < 3; k++)
      m.quad(
        left[k],
        right[k],
        right[k + 1],
        left[k + 1],
        k === 0 ? metal : trim,
      );
    if (!i) m.quad(left[0], left[1], left[2], left[3], trim);
    if (i === count - 1) m.quad(right[3], right[2], right[1], right[0], trim);
    if (!far)
      m.quad(
        polar(a + 0.004, 4.55, 1.46),
        polar(b - 0.004, 4.55, 1.46),
        polar(b - 0.004, 4.99, 1.46),
        polar(a + 0.004, 4.99, 1.46),
        "#deeaf1",
      );
  }
  for (const a of [-0.86, -0.36, 0.36, 0.86]) {
    for (const side of [-1, 1])
      m.beam(
        polar(a, 4.94, 0.46),
        polar(a + side * 0.088, 5.49, 1.48),
        0.14,
        "#b4bcc1",
      );
  }
}

function edutorium(m: Facade, far: boolean) {
  // Rounded rectangle shared by the curtain wall, rolled edge and shallow roof.
  const rim = (a: number, r: number, y: number): P => {
    const x = Math.sin(a),
      z = Math.cos(a);
    const scale =
      r / Math.pow(Math.abs(x) ** 2.65 + Math.abs(z) ** 2.65, 1 / 2.65);
    return [x * scale, y, z * scale * 0.715];
  };
  const wave = (a: number) =>
    2.24 + 1.14 * Math.max(0, Math.cos(a)) ** 2 + 0.25 * Math.cos(10 * a);
  const count = far ? 64 : 128;
  const edge = [
    [6.4, 4.11],
    [6.53, 4.19],
    [6.58, 4.32],
    [6.54, 4.46],
    [6.39, 4.57],
    [6.14, 4.59],
    [6, 4.45],
    [5.76, 4.45],
    [5.48, 4.61],
    [4.52, 4.87],
    [3.1, 5.12],
    [1.54, 5.26],
    [0, 5.31],
  ];
  for (let i = 0; i < count; i++) {
    const a = (i * tau) / count,
      b = ((i + 1) * tau) / count;
    function strip(r: number, y: number, s: number, h: number, c: string) {
      m.quad(rim(a, r, y), rim(b, r, y), rim(b, s, h), rim(a, s, h), c);
    }
    strip(5.55, 0, 5.55, 1.8, ivory);
    strip(5.57, 0.77, 5.57, 1.61, i % 3 === 0 ? navy : glass);
    strip(5.55, 1.65, 6.24, 1.76, metal);
    strip(6.24, 1.76, 6.24, 1.86, trim);
    strip(6.24, 1.86, 5.87, 1.86, "#c0ced3");
    const p = rim(a, 5.87, wave(a)),
      q = rim(b, 5.87, wave(b));
    m.quad(
      rim(a, 5.87, 1.86),
      rim(b, 5.87, 1.86),
      q,
      p,
      i % 5 === 0 ? "#32668b" : glass,
    );
    m.quad(p, q, rim(b, 6.03, wave(b)), rim(a, 6.03, wave(a)), shadow);
    m.quad(
      rim(a, 6.03, wave(a)),
      rim(b, 6.03, wave(b)),
      rim(b, 6.4, 4.11),
      rim(a, 6.4, 4.11),
      "#cfcdc1",
    );
    for (let k = 1; k < edge.length; k++) {
      const [r, y] = edge[k - 1],
        [s, h] = edge[k];
      strip(
        r,
        y,
        s,
        h,
        k < 3 ? metal : k < 6 ? "#dce4e6" : k < 8 ? "#8397a4" : "#f3f5f4",
      );
    }
    if (!far) {
      if (i % 3 === 0)
        m.beam(rim(a, 5.58, 0.68), rim(a, 5.58, 1.7), 0.085, trim);
      m.beam(rim(a, 5.89, 1.87), rim(a, 5.89, wave(a)), 0.023, "#7096ae");
      for (const y of [2.19, 2.56, 2.93, 3.3])
        if (Math.min(wave(a), wave(b)) > y)
          m.beam(rim(a, 5.89, y), rim(b, 5.89, y), 0.022, navy);
    }
    if (i % (far ? 2 : 4) === 0 && Math.cos(a) < 0.71) {
      // Project the triangular lights onto the flared aluminium skin.
      const light = (u: number, y: number) =>
        rim(u, 6.08 + (0.37 * (y - wave(u))) / (4.11 - wave(u)), y);
      const dir = i % (far ? 4 : 8) ? 1 : -1;
      for (const y of [3.52, 2.96]) {
        if (y < wave(a) + 0.27) continue;
        const t = light(a + dir * 0.031, y);
        m.quad(
          light(a - dir * 0.024, y - dir * 0.16),
          t,
          light(a - dir * 0.024, y + dir * 0.16),
          light(a - dir * 0.025, y),
          navy,
        );
      }
    }
  }
  // Drop-off canopy with a glazed diamond grid and a two-tier screen.
  m.box([0, 1.68, 4.15], 5.12, 0.13, 1.78, metal);
  m.box([0, 1.69, 4.99], 5.16, 0.19, 0.18, trim);
  m.box([0, 0.8, 4.94], 5, 1.47, 0.06, "#938e82");
  for (let j = 0; j <= 2; j++)
    m.box([0, 0.09 + j * 0.73, 5], 5.06, 0.066, 0.08, trim);
  for (let i = 0; i < 12; i++) {
    const x = -2.5 + (i * 5) / 12;
    for (const s of [-1, 1]) {
      const start = i%2 ? x+5/12 : x;
      const end = i%2 ? x : x+5/12;
      m.beam([start, 0.82, 5], [end, 0.82 + s * 0.73, 5], 0.052, trim);
      if (!far)
        for (let k = 1; k < 4; k++) {
          const u = start + (end-start)*k/4;
          m.beam(
            [u, 0.82, 4.981],
            [end, 0.82 + (s * (4 - k) * 0.73) / 4, 4.981],
            0.018,
            ivory,
          );
        }
    }
    if (!far)
      for (let j = 0; j < 3; j++) {
        const z = 3.85 + j * 0.36;
        m.quad(
          [x, 1.752, z],
          [x + 0.2, 1.752, z + 0.17],
          [x + 0.4, 1.752, z],
          [x + 0.2, 1.752, z - 0.17],
          (i + j) % 2 ? sky : navy,
        );
      }
  }
  for (const side of [-1, 1]) {
    m.box([side * 2.5, 0.82, 5], 0.08, 1.6, 0.08, trim);
    m.beam([side * 2.5, 1.56, 4.98], [side * 2.5, 0, 4], 0.1, trim);
  }
  m.quad([-0.58,0.39,5.05],[0.58,0.39,5.05],[0.03,1.34,5.05],[-0.03,1.34,5.05],trim);
  m.box([0,0.41,5.06],1.15,0.06,0.015,sky);
  for (let i = -5; i <= 5; i++)
    m.box([i * 0.365, 4.83, 4.37], 0.022, 0.76, 0.024, metal);
  m.box([0, 5.17, 4.37], 3.7, 0.022, 0.022, metal);
  for (let i = -5; i < 5; i++) {
    const logo = (n: number): P => [
      n * 0.124,
      5.27 + 0.13 * (1 - (n / 5) ** 2),
      4.38,
    ];
    m.beam(logo(i), logo(i + 1), 0.087, "#173f85");
  }
  m.box([0, 5.25, 4.38], 1.27, 0.045, 0.06, "#173f85");
}

function store(m: Facade, far: boolean) {
  const green = "#79bd54";
  if (!far) {
    m.box([0.38, 0.055, 1.99], 2.05, 0.11, 0.51, "#b9ad91");
    for (const x of [0.24, 0.52])
      m.box([x, 0.94, 1.85], 0.032, 0.39, 0.055, metal);
    m.box([0.38, 1.92, 1.95], 2.15, 0.09, 0.57, metal);
  }
  m.box([0, 1.06, -0.26], 6.78, 2.12, 3.8, ivory);
  m.box([0, 3.38, -0.11], 6.8, 2.6, 4.14, green);
  for (let i = 0; i < 6; i++)
    m.box([-2.28, 2.5 + i * 0.36, 1.97], 2.09, 0.02, 0.025, "#619945");
  m.box([-2.28, 1, 1.66], 1.34, 1.63, 0.09, glass);
  for (const x of [-2.9, -2.27, -1.64])
    m.box([x, 1, 1.73], 0.055, 1.63, 0.06, trim);
  m.box([0.37, 1, 1.68], 3.6, 2, 0.12, "#29383c");
  m.box([0.38, 0.91, 1.76], 1.63, 1.8, 0.11, glass);
  m.box([0.38, 0.91, 1.83], 0.065, 1.8, 0.08, metal);
  m.box([0.37, 3.28, 1.99], 3.05, 1.34, 0.12, shadow);
  for (const x of [-0.62, 0.38, 1.38]) {
    m.box([x, 3.26, 2.07], 0.63, 1.15, 0.09, sky);
    m.box([x, 3.7, 2.13], 0.63, 0.045, 0.04, navy);
  }
  for (const x of [-1.14, -0.13, 0.88, 1.89]) {
    m.box([x, 3.56, 2.1], 0.16, 2.38, 0.19, trim);
    m.box([x, 3.24, 2.19], 0.19, 1.3, 0.16, green);
  }
  for (const x of [-3.19, -1.29, 2.09, 3.2])
    m.box([x, 1, 1.99], 0.18, 2.02, 0.21, trim);
  m.box([0, 2.11, 1.91], 6.98, 0.16, 0.77, metal);
  m.box([0.4, 2.33, 2.14], 3.48, 0.55, 0.23, trim);
  m.box([2.69, 3.69, -0.01], 1.56, 3.14, 4.16, "#f4f8de");
  m.box([2.69, 5.21, 0], 1.73, 0.16, 4.35, trim);
  m.roof(2.69, 0, 5.28, 1.76, 4.45, 0.52, 0.44);
  m.box([-0.73, 4.68, -0.1], 5.36, 0.13, 4.24, trim);
  for (let i = 0; i < 7; i++)
    m.box([2.04 + i * 0.215, 5, 2.09], 0.11, 0.19, 0.06, shadow);
}

function gate(m: Facade) {
  m.box([0, 4.29, 0], 9.28, 1.22, 1.17, "#35373b");
  m.box([0, 3.65, 0], 9.47, 0.13, 1.32, metal);
  m.roof(0, 0, 4.87, 9.65, 2.24, 0.5, 8.5);
  for (const x of [-4.45, 4.45]) {
    for (const dx of [-0.56, 0, 0.56])
      for (const z of [-0.52, 0.52]) {
        m.box([x + dx, 2.14, z], 0.45, 5.1, 0.53, "#565960");
        m.box([x + dx, 1.32, z], 0.47, 0.48, 0.55, "#c0bba8");
        m.box([x + dx, 4.29, z], 0.36, 0.93, 0.56, "#b9ad91");
      }
    m.box([x, 2.92, 0], 2.37, 0.12, 2.63, shadow);
    m.roof(x, 0, 2.98, 2.36, 2.62, 0.49, 0.57);
    m.box([x, 4.84, 0], 2.8, 0.13, 2.79, shadow);
    m.roof(x, 0, 4.9, 2.86, 2.84, 0.39, 1.54);
    m.roof(x, 0, 5.28, 1.58, 1.56, 1.13, 0.48);
  }
}

import { soloDesigns } from "./soloGeometry";
export const designs = {
  ...soloDesigns,
  walidah,
  edutorium,
  store,
  gate,
  ...campusOne,
  ...campusTwo,
};
export type LandmarkId = keyof typeof designs;
export function landmarkGeometry(id: LandmarkId, far = false, textured = true) {
  const m = new Facade(
    textured && !far && id !== "danau" && id !== "slamet",
    id === "gate",
  );
  designs[id](m, far);
  return m.finish();
}

export const locationModels: Partial<Record<string, LandmarkId>> = {
  library: "library",
  hospital: "hospital",
  "medical-center": "mmc",
  "mosque-modern": "sudalmiyah",
  lakeside: "danau",
  "academic-yellow": "b",
  "academic-red": "c",
  "academic-blue": "e",
  "pti-office": "pti",
  "student-center": "griya",
  "mosque-classic": "masjid",
  auditorium: "auditorium",
  bookstore: "store",
  edutorium: "edutorium",
  "siti-walidah": "walidah",
};
