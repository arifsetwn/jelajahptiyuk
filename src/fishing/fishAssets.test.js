import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

it.each(["koi", "reef-fish"])(
  "loads %s with a swim rig and vertex colors",
  async (name) => {
    const data = await readFile("public/models/fishing/" + name + "-base.glb");
    const { scene, animations } = await new GLTFLoader().parseAsync(
      data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
      "",
    );
    expect(
      animations.some((clip) => clip.name === "Swim" && clip.duration > 0),
    ).toBe(true);
    const meshes = scene.getObjectsByProperty("isSkinnedMesh", true);
    expect(meshes.length).toBeGreaterThan(0);
    for (const mesh of meshes) {
      expect(mesh.skeleton.bones.length).toBeGreaterThan(1);
      expect(mesh.geometry.hasAttribute("color")).toBe(true);
    }
  },
);
