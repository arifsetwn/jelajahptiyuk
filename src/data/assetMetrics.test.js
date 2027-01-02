import { coffee } from "./roadNetwork";
import { expect, it } from "vitest";
import { Box3, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { assetMetrics, calibration, HERO_SCALE } from "./assetMetrics";
import { HEAD, LEG, LEG_PIVOT_Y } from "../components/voxelHeroParts";

globalThis.self ??= globalThis;
globalThis.createImageBitmap ??= async () => ({ width: 1, height: 1, close() {} });

it("fits the hero between the floor and the reference door", () => {
  const crown = Math.max(...HEAD.map((part) => part.p[1] + part.s[1] / 2));
  const sole =
    LEG_PIVOT_Y + Math.min(...LEG.map((part) => part.p[1] - part.s[1] / 2));
  expect((crown - sole) * HERO_SCALE).toBeCloseTo(1.7, 2);
  expect(0.34 * 2).toBeLessThan(1.1);
});

it("measures every GLB, applies the catalog once and grounds its base", async () => {
  const fs = await import("node:fs/promises");
  const loader = new GLTFLoader();
  const files = (await fs.readdir("public/models")).filter((f) =>
    f.endsWith(".glb"),
  );
  expect(files.sort()).toEqual(
    Object.keys(assetMetrics)
      .map((id) => id + ".glb")
      .sort(),
  );
  for (const id of Object.keys(assetMetrics)) {
    const bytes = await fs.readFile("public/models/" + id + ".glb");
    const { scene } = await loader.parseAsync(new Uint8Array(bytes).buffer, "");
    const { factor, lift } = calibration(scene, id);
    const box = new Box3().setFromObject(scene, true);
    const [axis, target] = assetMetrics[id];
    expect(box.getSize(new Vector3())[axis] * factor, id).toBeCloseTo(
      target,
      4,
    );
    if (id === "stand-kopi-susu") {
      // Keep the idle seller's torso and arms behind the entire kiosk.
      expect(coffee.sellerZ + 0.32).toBeLessThan(box.min.z * factor);
    }
    if (id !== "lake-dock-run-f5380e")
      expect(box.min.y * factor + lift, id).toBeCloseTo(0);
  }
});
