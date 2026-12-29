import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { SkinnedMesh } from "three";
import { CENTER, WORLD_RADIUS } from "../src/worldGeometry";
import {
  population,
  sample,
  roles,
  routes,
  budgets,
} from "../src/crowd/routes";

it("retains every neighbourhood on light quality", () => {
  expect(population(false)).toHaveLength(60);
  expect(population(true)).toHaveLength(120);
  expect(new Set(population(false).map((w) => w.route)).size).toBe(
    routes.length,
  );
  expect(budgets).toEqual({ light: 10, detail: 24 });
});
it("cycles through moving and waiting on both sides of the globe", () => {
  for (const w of population(true)) {
    const t = 2 * w.half - w.phase;
    const start = sample(w, t + 0.01).pos.clone();
    expect(w.pose).toBe(w.route.run ? "Run" : "Walk");
    expect(start.distanceTo(CENTER)).toBeCloseTo(WORLD_RADIUS + 0.075);
    sample(w, t + w.half - 0.01);
    expect(w.pose).not.toMatch(/Walk|Run/);
    expect(start.distanceTo(w.pos)).toBeGreaterThan(2);
    expect(start.distanceTo(sample(w, t + 2 * w.half + 0.01).pos)).toBeLessThan(
      0.001,
    );
  }
});
it.each(roles)(
  "loads %s with one skin and all activity clips",
  async (role) => {
    const data = readFileSync("public/models/crowd/" + role + ".glb");
    const { scene, animations } = await new GLTFLoader().parseAsync(
      Uint8Array.from(data).buffer,
      "",
    );
    expect(scene.children).toHaveLength(1);
    expect(scene.children[0]).toBeInstanceOf(SkinnedMesh);
    const bones = (scene.children[0] as SkinnedMesh).skeleton.bones;
    expect(bones).toHaveLength(22);
    // The shadow mask projects these joints for every character.
    expect(bones.map((b) => b.name)).toEqual(
      expect.arrayContaining([
        "Hips",
        "Spine2",
        "Neck",
        "Head",
        ...["Left", "Right"].flatMap((side) =>
          ["Arm", "ForeArm", "Hand", "UpLeg", "Leg", "Foot", "ToeBase"].map(
            (joint) => side + joint,
          ),
        ),
      ]),
    );
    expect(animations.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        "Idle",
        "Walk",
        "Run",
        "sitting",
        "sitting-talking",
        ...routes.map((r) => r.stop),
      ]),
    );
  },
);
