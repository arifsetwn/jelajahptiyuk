/// <reference types="node" />
import { readFileSync } from "node:fs";
import { AnimationMixer, SkinnedMesh, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { expect, it } from "vitest";
import { deskTop, seatedScale, seatOrigin, seatTop } from "./seating";

it.each(["pupil","scarf","hoodie","student"] as const)("seats %s above the chair with feet on the floor", async model => {
  const bytes = readFileSync("public/models/crowd/" + model + ".glb");
  const { scene, animations } = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, "");
  scene.position.y = seatOrigin;
  scene.scale.setScalar(seatedScale(model));
  const mesh = scene.children[0] as SkinnedMesh;
  const v = new Vector3();
  const mixer = new AnimationMixer(scene);
  for (const name of ["sitting", "sitting-talking"]) {
    const clip = animations.find(a => a.name === name)!;
    mixer.clipAction(clip).play();
    for (const t of [0.01, clip.duration / 2]) {
      mixer.setTime(t);
      scene.updateMatrixWorld(true);
      const hip = scene.getObjectByName("Hips")!.getWorldPosition(v).y;
      expect(hip).toBeGreaterThan(seatTop);
      expect(hip).toBeLessThan(seatTop + 0.16);
      expect(scene.getObjectByName("Head")!.getWorldPosition(v).y).toBeGreaterThan(deskTop + 0.35);
      let floor = Infinity;
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++)
        floor = Math.min(floor, mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld).y);
      expect(Math.abs(floor)).toBeLessThan(0.02);
    }
    mixer.stopAllAction();
  }
});
