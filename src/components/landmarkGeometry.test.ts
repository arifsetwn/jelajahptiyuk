import { expect, it } from "vitest";
import { EDU_SCALE, canteen, coffee, footprints, footpaths, nodes } from "../data/roadNetwork";
import { landmarkGeometry } from "./landmarkGeometry";

it.each([
  ["hospital", "hospital"],
  ["mmc", "medical-center"],
  ["sudalmiyah", "mosque-modern"],
  ["library", "library"],
  ["b", "academic-yellow"],
  ["c", "academic-red"],
  ["e", "academic-blue"],
  ["griya", "student-center"],
  ["pti", "pti-office"],
  ["masjid", "mosque-classic"],
  ["auditorium", "auditorium"],
  ["walidah", "siti-walidah"],
  ["store", "bookstore"],
  ["edutorium", "edutorium"],
] as const)(
  "fits %s into its campus plot at both detail levels",
  (id, kind) => {
    const { half } = footprints.find((l) => l.kind === kind)!;
    for (const far of [false, true]) {
      const g = landmarkGeometry(id, far);
      if (id === "edutorium") g.scale(EDU_SCALE, EDU_SCALE, EDU_SCALE);
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      expect(min.y).toBeLessThanOrEqual(0.01);
      expect(max.y).toBeLessThanOrEqual(2 * half[1]);
      expect(Math.max(-min.x, max.x)).toBeLessThanOrEqual(half[0]);
      expect(Math.max(-min.z, max.z)).toBeLessThanOrEqual(half[2]);
      expect(g.getAttribute("position").count).toEqual(
        g.getAttribute("color").count,
      );
      g.dispose();
    }
  },
);
it("leaves the central gate passage open below the lintel", () => {
  const g = landmarkGeometry("gate");
  const p = g.getAttribute("position");
  let clearance = Infinity;
  for (let i = 0; i < p.count; i += 3) {
    const tri = [i, i + 1, i + 2];
    if (tri.some((j) => p.getY(j) < 3.5)) {
      const xs = tri.map((j) => p.getX(j));
      clearance = Math.min(
        clearance,
        Math.max(Math.min(...xs), -Math.max(...xs)),
      );
    }
  }
  expect(clearance).toBeGreaterThan(3);
  g.dispose();
});

it("keeps the Djazman hall deeper than its entrance facade", () => {
  for (const far of [false, true]) {
    const g = landmarkGeometry("auditorium", far);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    expect(max.z - min.z).toBeGreaterThan(1.5 * (max.x - min.x));
    g.dispose();
  }
});

import { worldPoint, worldSurfaceTilt } from "../worldGeometry";
import { Euler, Quaternion } from "three";
import { FISHING_BODY, FISHING_STAND, LAKE_ORIGIN } from "../fishing/geometry";
import { BODY_HEIGHT } from "../data/assetMetrics";
function localRotation({ x, z, yaw }: typeof canteen) {
  return new Quaternion()
    .setFromEuler(new Euler(...worldSurfaceTilt(x, z)))
    .multiply(new Quaternion().setFromEuler(new Euler(0, yaw, 0)))
    .invert();
}

it.each([coffee, canteen])("stands behind the lake road facing the water at $x", (site) => {
  expect(site.z).toBeLessThan(nodes.lake[1]);
  const approach = LAKE_ORIGIN.clone().sub(worldPoint(site.x, site.z));
  expect(approach.normalize().applyQuaternion(localRotation(site)).z).toBeGreaterThan(0.6);
});

it("keeps the canteen approach outside the dock trigger and the fishing stand clear", () => {
  const path = footpaths.find((p) => p.id === "L08")!;
  const local = localRotation(canteen);
  const origin = worldPoint(canteen.x, canteen.z);
  expect(worldPoint(path.x, path.z).sub(origin).applyQuaternion(local).z).toBeGreaterThan(3);
  const clearance = (p: typeof origin) => {
    const v = p.clone().sub(origin).applyQuaternion(local);
    return Math.max(Math.abs(v.x) - 3.6, Math.abs(v.z) - 2.6);
  };
  expect(clearance(FISHING_BODY)).toBeGreaterThan(0.34);
  for (let i = 0; i <= 24; i++) {
    const p = worldPoint(
      path.x + ((path.endX - path.x) * i) / 24,
      path.z + ((path.endZ - path.z) * i) / 24,
      BODY_HEIGHT,
    );
    expect(clearance(p)).toBeGreaterThan(0.34);
    expect(p.distanceTo(FISHING_STAND)).toBeGreaterThan(3);
  }
});
it("contains the canteen roof and counters within the reserved footprint", () => {
  const g = landmarkGeometry("kantin");
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  expect(Math.max(-min.x, max.x)).toBeLessThanOrEqual(3.6);
  expect(Math.max(-min.z, max.z)).toBeLessThanOrEqual(2.6);
  g.dispose();
});

it.each([false, true])("widens Siti Walidah above its entrance (far=%s)", (far) => {
  const g = landmarkGeometry("walidah", far);
  const p = g.getAttribute("position");
  let lower = 0, upper = 0;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y > 2 && y < 3) lower = Math.max(lower, Math.abs(p.getX(i)));
    if (y > 6 && y < 7.8) upper = Math.max(upper, Math.abs(p.getX(i)));
  }
  expect(lower).toBeGreaterThan(4);
  expect(upper).toBeGreaterThan(lower + 0.35);
  g.dispose();
});
