import { expect, it } from "vitest";
import {
  canteen,
  coffee,
  edges,
  footprints,
  roadPoint,
  soloPlots,
} from "../data/roadNetwork";
import { railX } from "../components/bataraGeometry";
import { trees } from "../data/treeSites";
import { atHeight, surface, worldPoint } from "../worldGeometry";
import { courtOrigin, courtRotation, sportPrompt } from "./geometry";

it("keeps the soccer pitch and both goals clear of buildings and streets", () => {
  const center = courtOrigin("soccer");
  const radius = Math.hypot(3.7, 5.5);
  for (const { x, z } of [canteen, coffee]) {
    expect(center.distanceTo(worldPoint(x, z))).toBeGreaterThan(radius + 4.7);
  }
  for (const {
    position: [x, , z],
    half,
    id,
  } of footprints) {
    expect(center.distanceTo(worldPoint(x, z)), id).toBeGreaterThan(
      radius + Math.hypot(half[0], half[2]),
    );
  }
  for (const [a, b] of edges) {
    for (let i = 0; i <= 100; i++) {
      const point = roadPoint(a, b, i / 100);
      const distance = center.distanceTo(atHeight(point));
      expect(distance, a + "-" + b).toBeGreaterThan(radius + 3.5);
    }
  }
  expect(sportPrompt("soccer").distanceTo(worldPoint(16, -64))).toBeLessThan(6);
});

it("keeps basketball clear of Manahan, the railway, trees and roads", () => {
  const court = courtOrigin("basket");
  const local = courtRotation("basket").invert();
  const stadium = soloPlots.find((lot) => lot.model === "manahan")!;
  const radius = Math.hypot(3.5, 5.5);
  const arena = atHeight(surface(stadium.x, stadium.z, true));
  expect(court.distanceTo(arena)).toBeGreaterThan(
    radius + Math.hypot(stadium.w, stadium.d) / 2 + 2,
  );
  for (const [x, z] of trees) {
    expect(court.distanceTo(worldPoint(x, z))).toBeGreaterThan(radius + 2);
  }
  for (let z = 53; z <= 151; z++) {
    expect(court.distanceTo(worldPoint(railX, z))).toBeGreaterThan(radius + 3);
  }
  expect(sportPrompt("basket").distanceTo(worldPoint(-36.2, 73))).toBeLessThan(1);
  for (const [a, b] of edges) {
    for (let i = 0; i <= 100; i++) {
      const p = atHeight(roadPoint(a, b, i / 100))
        .sub(court)
        .applyQuaternion(local);
      if (p.y < -4) continue;
      const gap = Math.hypot(
        Math.max(0, Math.abs(p.x) - 3.5),
        Math.max(0, Math.abs(p.z) - 5.5),
      );
      expect(gap, a + "-" + b).toBeGreaterThan(4.8);
    }
  }
});
