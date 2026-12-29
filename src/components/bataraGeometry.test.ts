import { expect, it } from "vitest";
import { Vector3 } from "three";
import { CENTER, HALF_CIRCLE, WORLD_RADIUS, mapPoint } from "../worldGeometry";
import {
  carriageGeometry,
  carriagePose,
  start,
  end,
  railX,
  trackGeometry,
  tripPeriod,
} from "./bataraGeometry";

it("keeps both cabs inside the buffers and all wheels on the rails during a return trip", () => {
  for (let step = 0; step <= 240; step++) {
    const t = (tripPeriod * step) / 240;
    for (const i of [-1, 0, 1]) {
      const { position, rotation } = carriagePose(i, t);
      const local = (x: number, y: number, z: number) =>
        new Vector3(x, y, z)
          .applyQuaternion(rotation)
          .add(position)
          .sub(CENTER);
      for (const side of [-1, 1]) {
        const tip = mapPoint(local(0, 0.63, side * 3.06).normalize());
        const z = tip.z < 0 ? tip.z + 2 * HALF_CIRCLE : tip.z;
        expect(z).toBeGreaterThan(start + 0.26);
        expect(z).toBeLessThan(end - 0.26);
        for (const axle of [-1.96, 1.96]) {
          const wheel = local(side * 0.55, 0.4, axle);
          expect(
            Math.abs(wheel.length() - WORLD_RADIUS - 0.235 - 0.221),
          ).toBeLessThan(0.02);
          expect(
            Math.abs(mapPoint(wheel.normalize()).x - railX - side * 0.55),
          ).toBeLessThan(0.05);
        }
      }
    }
  }
});
it("keeps the entire track west of the sidewalk", () => {
  const track = trackGeometry();
  const vertices = track.getAttribute("position");
  let nearest = Infinity;
  for (let i = 0; i < vertices.count; i++) {
    const n = new Vector3()
      .fromBufferAttribute(vertices, i)
      .sub(CENTER)
      .normalize();
    nearest = Math.min(nearest, -mapPoint(n).x);
  }
  expect(nearest).toBeGreaterThan(4.8);
  track.dispose();
});

it.each([true, false])(
  "reduces geometry without enlarging distant rolling stock (cab %s)",
  (cab) => {
    const close = carriageGeometry(cab),
      far = carriageGeometry(cab, true);
    for (const model of [close, far]) model.computeBoundingBox();
    expect(close.boundingBox!.containsBox(far.boundingBox!)).toBe(true);
    expect(far.attributes.position.count).toBeLessThan(
      close.attributes.position.count / 2,
    );
    close.dispose();
    far.dispose();
  },
);
