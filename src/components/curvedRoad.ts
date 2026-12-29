import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import {
  edges,
  nodes,
  statueNormal,
  isCampusLane,
  footpaths,
  roadHeight,
  roadLength,
  roadPoint,
} from "../data/roadNetwork";
import { atHeight, surface, WORLD_RADIUS } from "../worldGeometry";

type Path = (t: number) => Vector3;
class Ribbon {
  vertices: number[] = [];
  uvs: number[] = [];
  indices: number[] = [];
  strip(
    path: Path,
    from: number,
    to: number,
    width: number,
    height: number,
    steps: number,
  ) {
    const base = this.vertices.length / 3;
    // Subdivide across the width too: a 9.6 m chord would sink through
    // the surface of the compact planet by more than 30 cm.
    const columns = Math.ceil(width / 1.1);
    let distance = 0;
    const previous = path(from);
    for (let i = 0; i <= steps; i++) {
      const t = from + ((to - from) * i) / steps;
      const up = path(t);
      distance += previous.distanceTo(up) * WORLD_RADIUS;
      previous.copy(up);
      const side = path(t + 0.00001)
        .sub(up)
        .cross(up)
        .normalize();
      for (let k = 0; k <= columns; k++) {
        const sign = (2 * k) / columns - 1;
        const offset = up
          .clone()
          .addScaledVector(side, (sign * width) / (2 * WORLD_RADIUS))
          .normalize();
        this.uvs.push((sign * width) / 2 / 3, distance / 3);
        this.vertices.push(...atHeight(offset, height).toArray());
      }
      if (i)
        for (let k = 0; k < columns; k++) {
          const j = base + i * (columns + 1) + k,
            prev = j - columns - 1;
          this.indices.push(prev, prev + 1, j, j, prev + 1, j + 1);
        }
    }
  }
  mesh() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.vertices, 3));
    g.setAttribute("uv", new Float32BufferAttribute(this.uvs, 2));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return g;
  }
}

export function roadGeometry(paths = footpaths) {
  const pavement = new Ribbon(),
    asphalt = new Ribbon(),
    paint = new Ribbon();
  // Paved circular apron around Slamet Riyadi, curved to the globe.
  const circle: Path = (t) => {
    const a = t * 2 * Math.PI;
    const tangent = new Vector3(Math.cos(a), 0, 0).addScaledVector(
      new Vector3(1, 0, 0).cross(statueNormal),
      Math.sin(a),
    );
    return statueNormal
      .clone()
      .addScaledVector(tangent, 3.14 / WORLD_RADIUS)
      .normalize();
  };
  asphalt.strip(circle, 0, 1, 3.34, 0.133, 80);

  for (const [a, b] of edges) {
    const path: Path = (t) => roadPoint(a, b, t);
    const length = roadLength(a, b);
    const steps = Math.ceil(length / 0.8);
    if (isCampusLane(a, b)) {
      pavement.strip(path, -2.25 / length, 1 + 2.25 / length, 4.5, 0.07, steps);
      asphalt.strip(path, -1.45 / length, 1 + 1.45 / length, 2.9, 0.096, steps);
      continue;
    }
    // Stop connecting streets at the ring centerline to keep its outer rim smooth.
    const cross = nodes[a][0] !== nodes[b][0];
    const onRim = (x: number) =>
      x === nodes.leftGate[0] || x === nodes.south[0];
    const start = cross && onRim(nodes[a][0]) ? 0 : -1 / length;
    const end = cross && onRim(nodes[b][0]) ? 0 : 1 / length;
    pavement.strip(path, 4.8 * start, 1 + 4.8 * end, 9.6, 0.06, steps);
    asphalt.strip(path, 3 * start, 1 + 3 * end, 6, roadHeight, steps);
    for (let s = 7; s < length - 8; s += 3.6)
      paint.strip(path, s / length, (s + 1.7) / length, 0.16, 0.125, 2);
    if (length < 15 || a === "facultyEntry" || b === "facultyEntry") continue;
    for (const s of [5.5, length - 5.5]) {
      for (let i = -3; i <= 3; i++) {
        const stripe: Path = (t) => {
          const n = path(t);
          const side = path(t + 0.0001)
            .sub(n)
            .cross(n)
            .normalize();
          return n.addScaledVector(side, (i * 0.76) / WORLD_RADIUS).normalize();
        };
        paint.strip(
          stripe,
          (s - 0.85) / length,
          (s + 0.85) / length,
          0.4,
          0.148,
          2,
        );
      }
    }
  }
  for (const { x, z, endX, endZ, solo } of paths) {
    pavement.strip(
      (t) => surface(x + (endX - x) * t, z + (endZ - z) * t, solo),
      0,
      1,
      1.8,
      0.052,
      14,
    );
  }
  return {
    pavement: pavement.mesh(),
    asphalt: asphalt.mesh(),
    paint: paint.mesh(),
  };
}
