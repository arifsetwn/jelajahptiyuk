import { expect, it } from "vitest";
import { Quaternion, Vector3 } from "three";
import {
  surface,
  surfaceFrame,
  UP,
  CENTER,
  WORLD_RADIUS,
} from "../worldGeometry";
import { updateSunFrame } from "./MorningLight";
import { contactGeometry } from "./ContactShadows";

it("maintains the same local morning orientation at UMS and Solo", () => {
  const q = new Quaternion();
  for (const up of [
    surface(0, 32),
    surface(12, 15),
    surface(11, 6, true),
    surface(-23, 0, true),
  ]) {
    for (let i = 0; i < 120; i++) updateSunFrame(q, up, false, 1 / 60);
    expect(q.angleTo(surfaceFrame(up))).toBeLessThan(0.001);
  }
});
it("blends to a fixed overview without an instantaneous reversal", () => {
  const up = surface(10, 8, true);
  const q = surfaceFrame(up);
  const from = q.clone();
  updateSunFrame(q, up, true, 1 / 60);
  expect(q.angleTo(from)).toBeLessThan(0.3);
  for (let i = 0; i < 120; i++)
    updateSunFrame(q, surface(i * 0.3, i), true, 1 / 60);
  expect(q.angleTo(new Quaternion())).toBeLessThan(0.001);
});
it("keeps the sun aligned crossing longitude wrap and at a pole", () => {
  const q = surfaceFrame(surface(0, 109.95));
  const previous = q.clone();
  updateSunFrame(q, surface(0, -109.95), false, 1 / 60);
  expect(q.angleTo(previous)).toBeLessThan(0.01);
  const pole = new Vector3(1, 0, 0);
  for (let i = 0; i < 120; i++) updateSunFrame(q, pole, false, 1 / 60);
  expect(UP.clone().applyQuaternion(q).dot(pole)).toBeGreaterThan(0.999);
});
it("keeps the contact shadow strips just above the curved ground", () => {
  const g = contactGeometry();
  const p = g.getAttribute("position");
  const color = g.getAttribute("color");
  expect(color.count).toBe(p.count);
  const v = new Vector3();
  let min = Infinity,
    max = -Infinity;
  for (let i = 0; i < p.count; i++) {
    const height =
      v.fromBufferAttribute(p, i).distanceTo(CENTER) - WORLD_RADIUS;
    min = Math.min(min, height);
    max = Math.max(max, height);
  }
  expect(min).toBeGreaterThan(0);
  expect(max).toBeLessThan(0.1);
  expect(color.getW(1)).toBe(0);
  g.dispose();
});
