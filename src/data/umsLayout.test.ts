import { expect, it } from "vitest";
import { sites, features, toLonLat, anchors } from "./umsLayout";
import { locations } from "./locations";

it("accounts for all destinations and keeps the game coordinates separate", () => {
  expect(sites.map((s) => s.id)).toEqual(locations.map((l) => l.id).sort());
  expect(sites).toHaveLength(15);
  expect(new Set(features.map((f) => f.id)).size).toBe(features.length);
  expect(toLonLat(0, 0)).toEqual([110.77173655, -7.55797405]);
  expect(anchors.L10[2]).toBe(839533953);
  expect(toLonLat(0, -100)[1]).toBeGreaterThan(toLonLat(0, 0)[1]);
});
it("keeps OSM label anchors within the referenced outline", () => {
  for (const { x, z, way, id, source } of sites) {
    if (!way) {
      expect(source).not.toBe("OSM");
      continue;
    }
    const points = features.find((f) => f.id === way)!.points;
    expect(points[0]).toEqual(points.at(-1));
    let inside = false;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [c, d] = points[i];
      if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a)
        inside = !inside;
    }
    expect(inside, id).toBe(true);
  }
});
it("respects the three local placements without inventing building identifiers", () => {
  const { L06, L11, L12, L13, L14 } = anchors;
  for (const a of [L12, L13, L14]) expect(a[2]).toBeNull();
  expect(Math.hypot(L13[0] - L06[0], L13[1] - L06[1])).toBeLessThan(50);
  expect(L12[0]).toBeGreaterThan(L11[0]);
  const engineering = features.find((f) => f.id === 343158331)!;
  expect(L14[0]).toBeLessThan(Math.min(...engineering.points.map((p) => p[0])));
  expect(
    engineering.points.some(
      ([x, z]) => Math.hypot(x - L14[0], z - L14[1]) < 30,
    ),
  ).toBe(true);
});
