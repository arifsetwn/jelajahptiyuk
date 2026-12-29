import { expect, it } from "vitest";
import {
  NoColorSpace,
  SRGBColorSpace,
  RepeatWrapping,
  EquirectangularReflectionMapping,
} from "three";
import { surfaceMaps, skyReflection } from "./surfaceMaps";
import { designs, landmarkGeometry, type LandmarkId } from "./landmarkGeometry";
import { roadGeometry } from "./curvedRoad";

it.each(["paving", "asphalt", "plaster", "tile", "grass"] as const)(
  "uses repeatable %s maps with correct color spaces",
  (kind) => {
    const low = surfaceMaps(kind, false),
      high = surfaceMaps(kind, true);
    expect(low.normalMap).toBeNull();
    expect(low.map.image.width).toBe(256);
    expect(high.map.image.width).toBe(512);
    expect(high.map.colorSpace).toBe(SRGBColorSpace);
    expect(high.map.wrapS).toBe(RepeatWrapping);
    expect(high.map.wrapT).toBe(RepeatWrapping);
    const repeat = surfaceMaps(kind, false);
    const pixels = low.map.image.data!;
    expect(pixels.every((v, i) => v === repeat.map.image.data![i])).toBe(true);
    if (kind !== "grass") {
      expect(high.normalMap?.colorSpace).toBe(NoColorSpace);
      const values = high.normalMap!.image.data!;
      let maxError = 0;
      for (let i = 0; i < values.length; i += 4) {
        maxError = Math.max(
          maxError,
          Math.abs(
            127 -
              Math.hypot(
                values[i] - 128,
                values[i + 1] - 128,
                values[i + 2] - 128,
              ),
          ),
        );
      }
      expect(maxError).toBeLessThan(1);
    }
    for (const maps of [low, high, repeat]) {
      maps.map.dispose();
      maps.normalMap?.dispose();
    }
  },
);
it("keeps the environment compact and color managed", () => {
  const env = skyReflection();
  expect(env.mapping).toBe(EquirectangularReflectionMapping);
  expect(env.colorSpace).toBe(SRGBColorSpace);
  expect(env.image.width).toBe(128);
  env.dispose();
});
it.each(["gate", "walidah"] as const)(
  "batches the %s facade into three complete material groups",
  (id) => {
    const g = landmarkGeometry(id);
    expect(g.groups.map((group) => group.materialIndex)).toEqual([0, 1, 2]);
    expect(
      g.groups.every((group) => group.count > 0 && group.count % 3 === 0),
    ).toBe(true);
    expect(g.groups.reduce((sum, group) => sum + group.count, 0)).toBe(
      g.index!.count,
    );
    expect(new Set(g.index!.array).size).toBe(g.attributes.position.count);
    expect(g.attributes.uv.count).toBe(g.attributes.position.count);
    expect(g.attributes.uv.array.every(Number.isFinite)).toBe(true);
    const far = landmarkGeometry(id, true);
    expect(far.groups).toHaveLength(0);
    g.dispose();
    far.dispose();
  },
);
it("keeps road UVs continuous within curved strips", () => {
  const roads = roadGeometry();
  for (const g of [roads.asphalt, roads.pavement]) {
    const uv = g.attributes.uv;
    expect(uv.count).toBe(g.attributes.position.count);
    expect(uv.array.every(Number.isFinite)).toBe(true);
    const indices = g.index!.array;
    let minArea = Infinity;
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i],
        b = indices[i + 1],
        c = indices[i + 2];
      const area =
        (uv.getX(b) - uv.getX(a)) * (uv.getY(c) - uv.getY(a)) -
        (uv.getX(c) - uv.getX(a)) * (uv.getY(b) - uv.getY(a));
      minArea = Math.min(minArea, Math.abs(area));
    }
    expect(minArea).toBeGreaterThan(0);
  }
  Object.values(roads).forEach((g) => g.dispose());
});

it("covers every building in all four batches with a bounded material palette", () => {
  for (const id of Object.keys(designs) as LandmarkId[]) {
    if (id === "danau" || id === "slamet") continue;
    const model = landmarkGeometry(id);
    const count = model.attributes.position.count;
    expect(model.attributes.uv.count, id).toBe(count);
    expect(model.groups.length, id).toBeLessThanOrEqual(4);
    expect(
      model.groups.reduce((n, g) => n + g.count, 0),
      id,
    ).toBe(count);
    expect(new Set(model.index!.array).size, id).toBe(count);
    model.dispose();
  }
});
