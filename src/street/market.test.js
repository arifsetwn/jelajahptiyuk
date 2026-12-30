import { it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { actor } from "../events/assets";

it.each(["vendor", "scarf", "visitor"])(
  "loads an independent Polyfork seller rig for %s",
  async (role) => {
    const file = await readFile("public/models/crowd/" + role + ".glb");
    const model = await new GLTFLoader().parseAsync(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
      "",
    );
    const seller = actor(model, "Idle");
    const driver = actor(model, "sitting");
    expect(seller.mesh.skeleton).not.toBe(driver.mesh.skeleton);
    expect(seller.mesh.castShadow).toBe(true);
    driver.arm("Left", [0.27, 0.35, 0.45]);
    driver.arm("Right", [-0.27, 0.35, 0.45]);
    for (const bone of driver.mesh.skeleton.bones) {
      expect(bone.quaternion.toArray().every(Number.isFinite)).toBe(true);
    }
  },
);
