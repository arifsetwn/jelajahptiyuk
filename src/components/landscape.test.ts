import { expect, it } from "vitest";
import { trees, shorelineTrees } from "../data/treeSites";
import {
  edges,
  isCampusLane,
  roadPoint,
  roadLength,
} from "../data/roadNetwork";
import { surface, WORLD_RADIUS, HALF_CIRCLE, CENTER } from "../worldGeometry";
import { railX, start, end } from "./bataraGeometry";

import { shore, groundY } from "../lake";
import { lakePoint, FISHING_STAND } from "../fishing/geometry";

it("keeps all trunks away from traffic, sidewalks and the Batara Kresna line", () => {
  const overlaps = [];
  for (const [x, z] of trees) {
    const p = surface(x, z);
    for (const [a, b] of edges) {
      const steps = Math.ceil(roadLength(a, b) * 3);
      const bound = isCampusLane(a, b) ? 2.25 : 4.8;
      for (let i = 0; i <= steps; i++) {
        if (
          p.distanceTo(roadPoint(a, b, i / steps)) * WORLD_RADIUS <
          bound + 0.23
        ) {
          overlaps.push([x, z, a, b]);
          break;
        }
      }
    }
    const lon = z < 0 ? z + HALF_CIRCLE * 2 : z;
    if (lon >= start && lon <= end)
      expect(Math.abs(x - railX)).toBeGreaterThan(1.55);
  }
  expect(overlaps).toEqual([]);
});

it("leaves access to the dock and lake sidewalks in both modes", () => {
  expect(shorelineTrees(true)).toEqual(
    expect.arrayContaining(shorelineTrees(false)),
  );
  const road = edges.filter(([a, b]) => a === "lake" || b === "lake");
  for (const i of shorelineTrees(true)) {
    const { x, z } = shore[i];
    const point = lakePoint(x, groundY(x, z), z);
    expect(point.distanceTo(FISHING_STAND), String(i)).toBeGreaterThan(2);
    const n = point.sub(CENTER).normalize();
    for (const [a, b] of road) {
      let min = Infinity;
      for (let step = 0; step <= 300; step++)
        min = Math.min(
          min,
          n.distanceTo(roadPoint(a, b, step / 300)) * WORLD_RADIUS,
        );
      expect(min, String(i)).toBeGreaterThan(5);
    }
  }
});
