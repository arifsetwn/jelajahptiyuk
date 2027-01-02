// @vitest-environment jsdom
import { act, useLayoutEffect, type RefObject } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import RAPIER from "@dimforge/rapier3d-compat";
import { PerspectiveCamera, Vector3 } from "three";
import {
  atHeight,
  surface,
  mapPoint,
  surfaceFrame,
  UP,
  CENTER,
  WORLD_RADIUS,
} from "../worldGeometry";
import { BODY_HEIGHT } from "../data/assetMetrics";
import { nodes } from "../data/roadNetwork";
import { Player } from "./Player";
import { useExperience } from "../store/useExperience";

const simulation = vi.hoisted(() => ({
  camera: null as unknown as PerspectiveCamera,
  renderFrame: undefined as ((state: unknown, delta: number) => void) | undefined,
  beforeStep: undefined as (() => void) | undefined,
  body: null as unknown as RAPIER.RigidBody,
}));

vi.mock("@react-three/fiber", () => ({
  useFrame: (callback: typeof simulation.renderFrame) => { simulation.renderFrame = callback; },
  useThree: () => ({
    camera: simulation.camera,
    size: { width: 1280, height: 720 },
  }),
}));
vi.mock("@react-three/rapier", () => ({
  useBeforePhysicsStep: (callback: () => void) => {
    simulation.beforeStep = callback;
  },
  RigidBody: ({ ref }: { ref: RefObject<RAPIER.RigidBody | null> }) => {
    useLayoutEffect(() => {
      ref.current = simulation.body;
      return () => {
        ref.current = null;
      };
    }, [ref]);
    return null;
  },
  CapsuleCollider: () => null,
}));

let world: RAPIER.World;
let root: ReturnType<typeof createRoot>;

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  simulation.camera = new PerspectiveCamera();
  await RAPIER.init();
  world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  const spawn = atHeight(surface(0, 42), BODY_HEIGHT + 0.11);
  simulation.body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawn.x, spawn.y, spawn.z)
      .setLinearDamping(8)
      .setCanSleep(false),
  );
  world.createCollider(
    RAPIER.ColliderDesc.capsule(0.51, 0.34),
    simulation.body,
  );
  useExperience.setState({
    started: false,
    assetsLoaded: true,
    helpOpen: false,
    mapOpen: false,
    completionOpen: false,
    activeLocationId: null,
    moveInput: { x: 0, z: 0 },
  });
  root = createRoot(document.createElement("div"));
  await act(async () => root.render(<Player />));
});

afterEach(async () => {
  await act(async () => root.unmount());
  world.free();
});

function step() {
  simulation.beforeStep!();
  world.timestep = 1 / 60;
  world.step();
}

it.each([
  ["KeyW", "z", -1],
  ["KeyS", "z", 1],
  ["KeyA", "x", -1],
  ["KeyD", "x", 1],
  ["ArrowUp", "z", -1],
  ["ArrowDown", "z", 1],
  ["ArrowLeft", "x", -1],
  ["ArrowRight", "x", 1],
] as const)(
  "moves on the very first physics step after starting with %s",
  (code, axis, direction) => {
    useExperience.getState().start();
    useExperience.getState().setHelpOpen(false);
    const initial = simulation.body.translation()[axis];
    window.dispatchEvent(new KeyboardEvent("keydown", { code }));
    step();
    expect(
      (simulation.body.translation()[axis] - initial) * direction,
    ).toBeGreaterThan(0);
    window.dispatchEvent(new KeyboardEvent("keyup", { code }));
    step();
    expect(simulation.body.linvel()[axis]).toBe(0);
  },
);

it("still pauses for help and resumes immediately when it closes", () => {
  useExperience.getState().start();
  useExperience.getState().setHelpOpen(true);
  window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" }));
  step();
  expect(simulation.body.linvel().z).toBe(0);
  useExperience.getState().setHelpOpen(false);
  step();
  expect(simulation.body.linvel().z).toBeLessThan(0);
  window.dispatchEvent(new Event("blur"));
  step();
  expect(simulation.body.linvel().z).toBe(0);
});

it("accepts touch input before any keyboard key has been pressed", () => {
  useExperience.getState().start();
  useExperience.getState().setHelpOpen(false);
  useExperience.getState().setMoveInput({ x: 1, z: 0 });
  step();
  const local = new Vector3()
    .copy(simulation.body.linvel())
    .applyQuaternion(surfaceFrame(surface(0, 42)).invert());
  expect(local.x).toBeGreaterThan(0);
  expect(local.z).toBeCloseTo(0, 5);
  expect(local.y).toBeCloseTo(0, 5);
});

it("freezes movement while fishing and restores position and input afterwards", async () => {
  const { useFishing } = await import("../fishing/useFishing");
  useExperience.setState({
    started: true,
    helpOpen: false,
    moveInput: { x: 1, z: 1 },
  });
  const before = simulation.body.translation();
  useFishing.setState({ nearby: true, session: { phase: "ready" } });
  step();
  expect(simulation.body.linvel().x).toBe(0);
  expect(simulation.body.linvel().z).toBe(0);
  useFishing.getState().close();
  step();
  expect(simulation.body.translation().x).toBeCloseTo(before.x);
  expect(simulation.body.translation().z).toBeCloseTo(before.z);
  expect(useExperience.getState().moveInput).toEqual({ x: 0, z: 0 });
});

it("releases held keys when a class starts and lets M open the map", async () => {
  const { useTeaching } = await import("../teaching/useTeaching");
  useExperience.setState({ started: true, mapOpen: false, cameraMode: "follow" });
  window.dispatchEvent(new KeyboardEvent("keydown", { code: "ArrowUp" }));
  step();
  expect(simulation.body.linvel().z).not.toBe(0);
  // The class overlay swallows the matching keyup event.
  useTeaching.getState().start();
  window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" }));
  useTeaching.getState().close();
  step();
  expect(new Vector3().copy(simulation.body.linvel()).length()).toBe(0);
  useTeaching.getState().start();
  window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyM" }));
  expect(useExperience.getState().mapOpen).toBe(true);
  expect(useTeaching.getState().session.phase).toBe("idle");
});

it("travels around both hemispheres on continuous input and pauses in global view", () => {
  useExperience.setState({
    started: true,
    cameraMode: "overview",
    moveInput: { x: 0, z: -1 },
  });
  step();
  expect(simulation.body.linvel().z).toBe(0);
  useExperience.setState({ cameraMode: "follow" });
  const start = new Vector3().copy(simulation.body.translation());
  let previous = start,
    lowest = 0,
    largestStep = 0,
    maxTilt = 0,
    laneError = 0;
  let elapsed = 0;
  const times: number[] = [];
  const circumference = 2 * Math.PI * WORLD_RADIUS;
  const stops = [
    nodes.nw[1],
    nodes.market[1] - circumference / 2,
    nodes.lodge[1] - circumference / 2,
    nodes.gate[1] - circumference,
  ];
  for (let i = 0; i < 4500; i++) {
    elapsed = (i + 1) / 60;
    step();
    const point = new Vector3().copy(simulation.body.translation());
    laneError = Math.max(laneError, Math.abs(point.x));
    lowest = Math.min(lowest, point.y);
    largestStep = Math.max(largestStep, previous.distanceTo(point));
    const normal = point.clone().sub(CENTER).normalize();
    const { z } = mapPoint(normal);
    if ((z > 43 ? z - circumference : z) <= stops[times.length])
      times.push(elapsed);
    maxTilt = Math.max(
      maxTilt,
      normal.angleTo(UP.clone().applyQuaternion(simulation.body.rotation())),
    );
    previous = point;
    if (i > 2200 && point.distanceTo(start) < 0.3) break;
  }
  expect(laneError).toBeLessThan(1);
  expect(lowest).toBeLessThan(-1.95 * WORLD_RADIUS);
  expect(largestStep).toBeLessThan(0.32);
  // Rotation is applied before Rapier advances the body by one frame.
  expect(maxTilt).toBeLessThan(4.8 / (60 * WORLD_RADIUS));
  expect(elapsed).toBeLessThan(75);
  expect(times).toHaveLength(4);
  expect(times[1] - times[0]).toBeLessThanOrEqual(10);
  expect(times[3] - times[2]).toBeLessThanOrEqual(10);
  expect(previous.distanceTo(start)).toBeLessThan(0.3);
});

it.each(["KeyW", "ArrowUp", "joystick"])(
  "moves along the rendered camera after a quarter turn with %s", (input) => {
    useExperience.setState({ started: true, cameraMode: "follow" });
    simulation.renderFrame!(null, 1 / 60);
    const frame = surfaceFrame(surface(0, 42));
    simulation.camera.quaternion.copy(frame);
    simulation.camera.rotateY(Math.PI / 2);
    simulation.camera.rotateX(-0.65);
    if (input === "joystick") useExperience.getState().setMoveInput({ x: 0, z: -0.6 });
    else window.dispatchEvent(new KeyboardEvent("keydown", { code: input }));
    step();
    const velocity = new Vector3().copy(simulation.body.linvel()).applyQuaternion(frame.invert());
    expect(velocity.x).toBeLessThan(-1);
    expect(velocity.z).toBeCloseTo(0, 4);
    expect(velocity.y).toBeCloseTo(0, 4);
  },
);
