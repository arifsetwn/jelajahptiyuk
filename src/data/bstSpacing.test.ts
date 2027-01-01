import { it, expect } from "vitest";
import { WORLD_RADIUS } from "../worldGeometry";
import { busLoop, routeSegments, vehiclePose } from "./roadNetwork";

it("keeps the two BST buses apart throughout the loop", () => {
  const route = routeSegments(busLoop);
  const length = route.reduce((sum, edge) => sum + edge.length, 0);
  let closest = Infinity;
  for (let s = 0; s < length; s += .5) {
    const a = vehiclePose(route, s);
    const b = vehiclePose(route, s + length * .5);
    closest = Math.min(closest, a.normal.distanceTo(b.normal) * WORLD_RADIUS);
  }
  expect(closest).toBeGreaterThan(9);
});
