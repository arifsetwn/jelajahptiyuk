import { describe, it, expect } from "vitest";
import { doors, route, snap, metres } from "./network";
import { locations } from "../data/locations";
import { nodeNormal, nodes, type NodeId } from "../data/roadNetwork";
import { HALF_CIRCLE, surface } from "../worldGeometry";
describe("Navigasi globe", () => {
  it("connects every street junction including Solo to every campus entrance", () => {
    expect([...doors.keys()].sort()).toEqual(locations.map((l) => l.id).sort());
    for (const id of Object.keys(nodes) as NodeId[]) {
      const origin = snap(nodeNormal(id));
      for (const door of doors.values()) {
        const path = route(origin, door);
        expect(path[0]).toBe(origin);
        expect(path.at(-1)).toBe(door);
        expect(path.every((p, i) => !i || metres(p, path[i - 1]) < 2.5)).toBe(
          true,
        );
      }
    }
  });
  it("crosses the longitude seam without a long detour", () => {
    const a = snap(surface(0, HALF_CIRCLE - 3)),
      b = snap(surface(0, -HALF_CIRCLE + 3));
    const path = route(a, b);
    expect(path.length).toBeGreaterThan(1);
    expect(
      path.reduce((d, p, i) => (i ? d + metres(p, path[i - 1]) : 0), 0),
    ).toBeLessThan(8);
    expect(route(a, a)).toEqual([a]);
  });
});
