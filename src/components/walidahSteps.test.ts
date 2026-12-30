import { expect, it } from "vitest";
import { ring, steps, halfArc, ramp } from "./walidahSteps";
import { groundY } from "../lake";

it("descends only on the front arc and ends at terrain level", () => {
  for (let j = 0; j < 80; j++) {
    const angle = halfArc * (j / 40 - 1);
    for (let i = 1; i <= steps; i++) {
      const [x, y, z] = ring(i, angle);
      const [px, py, pz] = ring(i - 1, angle);
      expect(z).toBeGreaterThan(0);
      expect(y).toBeLessThan(py);
      expect(Math.hypot(x, z)).toBeGreaterThan(Math.hypot(px, pz));
      if (i === steps) expect(y).toBeCloseTo(groundY(x, z));
    }
  }
});

it("joins the side ramps to the landing and lawn", () => {
  for (const side of [-1, 1]) {
    expect(ramp(side, 0, 5.2)).toEqual(ring(0, side * halfArc));
    for (const r of [5.2, 6.22]) {
      expect(ramp(side, 0.1, r)[1]).toBeCloseTo(0.47);
      const [x, y, z] = ramp(side, 1, r);
      expect(y).toBeCloseTo(groundY(x, z));
      for (let i = 3; i <= 20; i++)
        expect(ramp(side, i / 20, r)[1]).toBeLessThan(
          ramp(side, (i - 1) / 20, r)[1],
        );
    }
  }
});
