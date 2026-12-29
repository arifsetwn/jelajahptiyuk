import { expect, it } from "vitest";
import {
  canteen,
  coffee,
  edges,
  footprints,
  roadPoint,
} from "../data/roadNetwork";
import { atHeight, worldPoint } from "../worldGeometry";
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

it("keeps the basketball sidelines clear of the Edutorium foundation and roads", () => {
  const court = courtOrigin("basket");
  const local = courtRotation("basket").invert();
  const edu = footprints.find((lot) => lot.kind === "edutorium")!;
  const [x, , z] = edu.position;
  const center = worldPoint(x, z).sub(court).applyQuaternion(local);
  const yaw = edu.rotation ?? 0;
  const extent =
    (edu.half[0] + 0.25) * Math.abs(Math.cos(yaw)) +
    (edu.half[2] + 0.25) * Math.abs(Math.sin(yaw));
  expect(center.x - extent - 3.5).toBeGreaterThan(1);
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
      expect(gap, a + "-" + b).toBeGreaterThan(3);
    }
  }
});
