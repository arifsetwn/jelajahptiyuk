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

import { actor } from "../events/assets";
import { emptyHands, wristPose } from "./hands";

it.each(["pupil","scarf","hoodie","student"] as const)("keeps %s wrists aligned during a question", async model => {
  const bytes = readFileSync("public/models/crowd/" + model + ".glb");
  const source = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, "");
  const rig = actor(source, "sitting");
  const scale = seatedScale(model);
  rig.scene.scale.setScalar(scale);
  rig.scene.position.y = seatOrigin;
  if (model === "hoodie") {
    const bare = emptyHands(rig.mesh);
    const original = rig.mesh.geometry;
    expect(bare.index!.count).toBeLessThan(original.index?.count ?? original.attributes.position.count);
    expect(bare.index!.count).toBeGreaterThan(0.9 * (original.index?.count ?? original.attributes.position.count));
    rig.mesh.geometry = bare;
  }
  for (const side of ["Right","Left"] as const) {
    const right = side === "Right";
    const hand = rig.mesh.skeleton.getBoneByName(side + "Hand")!;
    const pose = wristPose(hand, right);
    for (const t of right ? [0,.25,.5,.75,1] : [0]) {
      rig.arm(side, [(right ? -.13-.18*t : .18)/scale, (.795-seatOrigin)/scale*(1-t)+1.04*t, .41/scale*(1-t)+.17*t+Math.sin(Math.PI*t)*.08]);
      pose(t);
      const fingers = new Vector3(right ? -1 : 1,0,0).applyQuaternion(hand.quaternion);
      expect(fingers.angleTo(hand.position)).toBeLessThan(.321);
      rig.scene.updateMatrixWorld(true);
      if (t === 1) expect(fingers.transformDirection(hand.parent!.matrixWorld).y).toBeGreaterThan(.8);
      if (t === 0) expect(fingers.transformDirection(hand.parent!.matrixWorld).z).toBeGreaterThan(.65);
    }
  }
});
