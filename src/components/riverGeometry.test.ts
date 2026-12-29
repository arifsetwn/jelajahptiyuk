import { expect, it } from "vitest";
import {
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  type BufferGeometry,
} from "three";
import { atHeight, surface, CENTER, WORLD_RADIUS } from "../worldGeometry";
import { riverZ, roadHeight } from "../data/roadNetwork";
import {
  channelTerrain,
  createRiverGeometry,
  waterLevel,
} from "./riverGeometry";
import { roadGeometry } from "./curvedRoad";

function height(g: BufferGeometry, x: number, z: number, terrain = false) {
  const n = surface(x, z);
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const mesh = new Mesh(g, material);
  if (terrain) mesh.position.copy(CENTER);
  mesh.updateMatrixWorld();
  const hit = new Raycaster(atHeight(n, 3), n.negate()).intersectObject(
    mesh,
  )[0];
  material.dispose();
  return hit.point.distanceTo(CENTER) - WORLD_RADIUS;
}
it("keeps the bridge flush with both approaches", () => {
  const roads = roadGeometry();
  for (const x of [-2, 0, 2])
    for (let z = 32; z <= 41; z += 0.25) {
      expect(Math.abs(height(roads.asphalt, x, z) - roadHeight)).toBeLessThan(
        0.012,
      );
    }
  Object.values(roads).forEach((g) => g.dispose());
});
it("cuts a channel below the banks and keeps the bed submerged", () => {
  const { sphere } = channelTerrain();
  const water = createRiverGeometry();
  for (const x of [-24, -12, 0, 12, 24]) {
    const z = riverZ(x);
    const level = height(water, x, z);
    expect(Math.abs(level - waterLevel)).toBeLessThan(0.06);
    expect(height(sphere, x, z, true)).toBeLessThan(level - 0.3);
    for (const side of [-1, 1])
      expect(height(sphere, x, z + side * 2.5, true)).toBeGreaterThan(
        level + 0.75,
      );
  }
  sphere.dispose();
  water.dispose();
});

it("follows the channel with continuous UVs and lighter shallows", () => {
  const water = createRiverGeometry();
  const { position, uv, color } = water.attributes;
  expect(uv.count).toBe(position.count);
  expect(color.count).toBe(position.count);
  for (let i = 0; i < position.count; i += 5) {
    if (i) expect(uv.getX(i)).toBeGreaterThan(uv.getX(i - 5));
    for (let k = 1; k < 5; k++) {
      expect(uv.getX(i + k)).toBe(uv.getX(i));
      expect(uv.getY(i + k)).toBeGreaterThan(uv.getY(i + k - 1));
    }
    expect(color.getY(i)).toBeGreaterThan(color.getY(i + 2));
    expect(color.getY(i + 4)).toBeGreaterThan(color.getY(i + 2));
  }
  water.dispose();
});
