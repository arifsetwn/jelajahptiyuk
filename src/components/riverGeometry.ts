import { BufferGeometry, Float32BufferAttribute, SphereGeometry } from "three";
import { riverZ } from "../data/roadNetwork";
import { surface, WORLD_RADIUS, worldPoint } from "../worldGeometry";

export const waterLevel = -0.84;
const columns = 192,
  rows = 96;
const step = (Math.PI * WORLD_RADIUS) / rows;
const middle = rows / 2;
const reach = 26;
export const riverEnd = reach * step;

// Cross-section from one grassy lip through the channel to the other.
// The water extends partway into the sloped banks so there are no seams.
const profile = [
  [-2.18, 0],
  [-1.94, -0.19],
  [-1.48, -1.14],
  [0, -1.4],
  [1.48, -1.14],
  [1.94, -0.19],
  [2.18, 0],
];

export function channelTerrain() {
  // Align the sphere's rows with the same latitude used by the roads.
  const g = new SphereGeometry(WORLD_RADIUS, columns, rows).rotateZ(
    -Math.PI / 2,
  );
  const pos = g.getAttribute("position");
  const banks = new Set<number>();
  for (let i = -reach; i <= reach; i++) {
    const x = i * step;
    const taper = Math.min(1, (reach - Math.abs(i)) / 3);
    for (let j = 0; j < profile.length; j++) {
      const k = (middle - i) * (columns + 1) + 29 + j;
      const [offset, h] = profile[j];
      const z = riverZ(x) + offset * (0.52 + 0.48 * taper);
      const v = surface(x, z).multiplyScalar(WORLD_RADIUS + h * taper);
      pos.setXYZ(k, v.x, v.y, v.z);
      if (h < 0 && taper > 0) banks.add(k);
    }
  }
  g.computeVertexNormals();
  return { sphere: g, banks };
}

export function createRiverGeometry() {
  const positions: number[] = [],
    indices: number[] = [],
    uv: number[] = [],
    colors: number[] = [];
  const profile = [-1.85, -1.1, 0, 1.1, 1.85];
  for (let i = -reach; i <= reach; i++) {
    const x = i * step;
    profile.forEach((offset, j) => {
      const a = positions.length / 3,
        b = a + profile.length;
      positions.push(
        ...worldPoint(x, riverZ(x) + offset, waterLevel).toArray(),
      );
      uv.push(x / 5, offset / 3.7);
      const edge = Math.abs(offset / 1.85) ** 2;
      colors.push(
        0.038 + 0.14 * edge,
        0.225 + 0.15 * edge,
        0.265 + 0.045 * edge,
      );
      if (i < reach && j + 1 < profile.length)
        indices.push(a, a + 1, b, a + 1, b + 1, b);
    });
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
