import { Vector3 } from "three";
import { expect, it } from "vitest";
import {
  entrances,
  soloPlots,
  soloYaw,
  footprints,
  canteen,
} from "../data/roadNetwork";
import { BODY_HEIGHT } from "../data/assetMetrics";
import { atHeight, surface, surfaceFrame, worldPoint } from "../worldGeometry";
import { FollowCamera } from "./followCamera";

it.each(["L13", "L06", "L15", "L03", "L04", "L05"])(
  "frames the front of %s while approaching",
  (id) => {
    const { x, z } = entrances.find((e) => e.id === id)!;
    const here = worldPoint(x, z, BODY_HEIGHT);
    const frame = surfaceFrame(surface(x, z));
    const camera = new FollowCamera();
    const tick = (moving: boolean) =>
      camera.update(1 / 60, moving, false, here, frame);
    tick(true);
    expect(camera.yaw).toBeGreaterThan(0);
    expect(camera.yaw).toBeLessThan(0.05);
    for (let i = 0; i < 120; i++) tick(false);
    expect(camera.yaw).toBeCloseTo(Math.PI / 2, 2);
    expect(camera.focus).toBeGreaterThan(0.99);
    for (let i = 0; i < 160; i++)
      camera.update(1 / 60, true, false, worldPoint(0, 48), frame);
    expect(camera.yaw).toBeCloseTo(0, 2);
  },
);
it("keeps manual orbit while stopped and resumes automatic framing after walking", () => {
  const camera = new FollowCamera();
  const here = worldPoint(-6.6, 1, BODY_HEIGHT),
    frame = surfaceFrame(surface(-6.6, 1));
  camera.drag(0.25, 0.25);
  for (let i = 0; i < 120; i++)
    camera.update(1 / 60, false, false, here, frame);
  expect(camera.yaw).toBeCloseTo(-Math.PI / 2);
  expect(camera.lift).toBeGreaterThan(0);
  for (let i = 0; i < 180; i++) camera.update(1 / 60, true, false, here, frame);
  expect(camera.yaw).toBeCloseTo(Math.PI / 2, 1);
  expect(camera.lift).toBeCloseTo(0, 2);
});

it.each([
  ...soloPlots.map((p) => ({
    name: p.name,
    x: p.x,
    z: p.z,
    yaw: soloYaw(p),
    depth: p.model === "manahan" ? p.w / 2 : p.d / 2,
    solo: true,
  })),
  ...footprints.map((p) => ({
    name: p.id,
    x: p.position[0],
    z: p.position[2],
    yaw: p.rotation ?? 0,
    depth: p.half[2],
    solo: false,
  })),
  { ...canteen, name: "kantin", depth: 2.6, solo: false },
])(
  "automatically faces $name from the entrance",
  ({ x, z, yaw, depth, solo }) => {
    const n = surface(x, z, solo),
      frame = surfaceFrame(n);
    const here = atHeight(n, BODY_HEIGHT).add(
      new Vector3(Math.sin(yaw), 0, Math.cos(yaw))
        .applyQuaternion(frame)
        .multiplyScalar(depth + 1),
    );
    const camera = new FollowCamera();
    for (let i = 0; i < 180; i++)
      camera.update(1 / 60, true, false, here, frame);
    expect(Math.cos(camera.yaw - yaw)).toBeGreaterThan(0.99);
    expect(camera.focus).toBeGreaterThan(0.99);
  },
);
