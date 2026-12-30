import { expect, it } from "vitest";
import { cartPose, legDuration, photoPose, stage } from "./schedule";
import { worldPoint } from "../worldGeometry";
import { courtOrigin } from "../sports/geometry";
it("stops before turning and rolls continuously through both ends", () => {
  for (const leg of [1, 2]) {
    const end = leg * legDuration;
    const before = cartPose(end - 0.001),
      after = cartPose(end + 0.001);
    expect(cartPose(end - 4).serving).toBe(true);
    expect(before.z).toBeCloseTo(after.z);
    expect(before.yaw).toBeCloseTo(after.yaw);
    expect(before.distance).toBeCloseTo(after.distance);
    expect(Math.cos(cartPose(end - 1.2).yaw)).toBeCloseTo(1);
  }
});
it.each([true, false])("fits every row on the stage (light=%s)", (light) => {
  for (let t = 0; t < 42; t++) {
    for (let i = 0; i < (light ? 12 : 24); i++) {
      const p = photoPose(i, light, t);
      expect(Math.abs(p.x) + 0.35).toBeLessThan(3.92);
      expect(p.z + 0.22).toBeLessThan(3.98);
    }
  }
  expect(
    worldPoint(...stage).distanceTo(courtOrigin("basket")),
  ).toBeGreaterThan(20);
});
