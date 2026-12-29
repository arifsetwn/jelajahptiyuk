import { it, expect } from "vitest";
import {
  soloPlots,
  footpaths,
  stadiumScale,
  statueNormal,
  tour,
  routeSegments,
  vehiclePose,
} from "../data/roadNetwork";
import { trees } from "../data/treeSites";
import { surface, surfaceFrame, atHeight, worldPoint } from "../worldGeometry";
import { carriagePose, tripPeriod } from "./bataraGeometry";
import { landmarkGeometry } from "./landmarkGeometry";
import type { Vector3 } from "three";

it.each(soloPlots)(
  "$name fits the site and faces its approach",
  ({ model, w, h, d, x, z, name, road }) => {
    const g = landmarkGeometry(model);
    if (model === "manahan")
      g.scale(stadiumScale, stadiumScale, stadiumScale).rotateY(-Math.PI / 2);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    expect(Math.max(-min.x, max.x)).toBeLessThanOrEqual(w / 2 + 0.001);
    expect(Math.max(-min.z, max.z)).toBeLessThanOrEqual(d / 2 + 0.001);
    expect(max.y).toBeLessThanOrEqual(h + 0.001);
    g.dispose();
    const path = footpaths.find((p) => p.id === name)!;
    if (model === "manahan") {
      expect(path.endX).toBe(road);
      expect(path.x).toBeLessThan(x - w / 2);
    } else {
      expect(path.endZ).toBe(road);
      expect((path.z - z) * (road - path.z)).toBeGreaterThan(0);
    }
    const normal = surface(x, z, true);
    const inv = surfaceFrame(normal).invert();
    function clearance(point: Vector3) {
      const v = point.sub(atHeight(normal)).applyQuaternion(inv);
      return Math.max(Math.abs(v.x) - w / 2, Math.abs(v.z) - d / 2, -v.y - 1);
    }
    for (const [tx, tz] of trees)
      expect(clearance(worldPoint(tx, tz)), [tx, tz].join(",")).toBeGreaterThan(
        1,
      );
    for (let i = 0; i <= 60; i++) {
      for (const index of [-1, 0, 1])
        expect(
          clearance(carriagePose(index, (i * tripPeriod) / 60).position),
        ).toBeGreaterThan(3.3);
    }
  },
);

it("routes the Solo car around the statue", () => {
  const route = routeSegments(tour);
  for (let s = 0; s < route.reduce((n, e) => n + e.length, 0); s += 0.1) {
    const p = vehiclePose(route, s);
    expect(
      atHeight(p.normal).distanceTo(atHeight(statueNormal)),
    ).toBeGreaterThan(3.2);
  }
});
