// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import {
  lensFov,
  areas,
  allSlots,
  staticSubjects,
  missions,
  slots,
  badges,
  classify,
  evaluate,
} from "./missions";
import { access, savePhoto, type Photo } from "./album";
import { computeSelfieCamera } from "./Camera";
import { CENTER, WORLD_RADIUS, surfaceFrame, surface, worldPoint } from "../worldGeometry";
import { snap, route } from "../minimap/network";
const shot: Photo = { blob: new Blob(), thumb: new Blob(), date: 1 };
const empty = { images: {}, done: [] };
const view = (...ids: string[]) => new Map(ids.map((id) => [id, true]));
describe("Album perjalanan", () => {
  it("keeps one stamp per subject and preserves other photos", () => {
    const album = savePhoto(empty, shot, ["cat0", "cat0", "cat2", "fake"]);
    const next = savePhoto(album, { ...shot, date: 2 }, ["cat0"]);
    expect(next.done).toEqual(["cat0", "cat2"]);
    expect(next.images.cat2.date).toBe(1);
    expect(next.images.cat0.date).toBe(2);
    expect(badges(next.done).map((b) => b[1])).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });
  it("awards the camera only after all 9 unique stamps", () => {
    expect(new Set(allSlots).size).toBe(9);
    expect(missions.map((m) => slots(m).length)).toEqual([1, 3, 1, 1, 1, 1, 1]);
    expect(badges(allSlots).every((b) => b[1])).toBe(true);
    expect(badges(allSlots.slice(1))[3][1]).toBe(false);
  });
  it("fails explicitly when IndexedDB is unavailable", async () => {
    await expect(access()).rejects.toThrow();
  });
  it("connects minimap hints to the route graph", () => {
    for (const a of areas)
      expect(route(snap(surface(0, 42)), snap(a.point)).length).toBeGreaterThan(
        0,
      );
  });
});
describe("Photo conditions", () => {
  it("requires distinct individuals in the right animation state", () => {
    const frame = view(
      "bird0",
      "bird1",
      "bird2",
      "vendor",
      "bowl",
      "duck0",
      "duck1",
    );
    expect(classify(frame, false).hits).toEqual(["duck", "bird", "cart"]);
    frame.set("bird0", false);
    frame.set("vendor", false);
    frame.delete("duck0");
    expect(classify(frame, false).hits).toHaveLength(0);
  });
  it("requires the graduation wall and five participants", () => {
    const frame = view("grad0", "grad1", "grad2", "grad3", "grad4");
    expect(classify(frame, false).hits).toHaveLength(0);
    frame.set("wall", true);
    expect(classify(frame, false).hits).toEqual(["grad"]);
  });
  it("requires the opposite bank and visible water", () => {
    const frame = view("water12", "facade", "canopy");
    expect(classify(frame, true).hits).toEqual(["tower"]);
    expect(classify(frame, false).hits).toHaveLength(0);
    frame.delete("water12");
    expect(classify(frame, true).hits).toHaveLength(0);
  });
  it("rejects subjects behind the camera, tiny, clipped or occluded", () => {
    const camera = new PerspectiveCamera(58, 1, 0.1, 65);
    const points = new Map([
      ["cat0", { p: new Vector3(0, 0, -5), height: 0.6, active: true }],
    ]);
    const p = points.get("cat0")!;
    const check = (block = false) => evaluate(camera, points, () => block).hits;
    expect(check()).toEqual(["cat0"]);
    expect(check(true)).toEqual([]);
    for (const [x, z] of [
      [0, 4],
      [6, -5],
      [0, -35],
    ]) {
      p.p.set(x, 0, z);
      expect(check()).toEqual([]);
    }
  });
  it.each([0.45, 1, 1.5, 2.22])(
    "can frame the gate from spawn at aspect %f",
    (aspect) => {
      const camera = new PerspectiveCamera(lensFov(aspect, 1), aspect, 0.1, 65);
      camera.position.copy(worldPoint(0, 42, 1.72));
      camera.quaternion.copy(surfaceFrame(surface(0, 42)));
      camera.updateMatrixWorld();
      expect(evaluate(camera, staticSubjects(), () => false).hits).toContain(
        "gate",
      );
    },
  );
});

it("does not count subjects that disappeared since the previous frame", () => {
  const camera = new PerspectiveCamera(58, 1, 0.1, 65);
  const points = new Map([
    [
      "cat2",
      { p: new Vector3(0, 0, -5), height: 0.65, active: true, dynamic: true },
    ],
  ]);
  expect(evaluate(camera, points, () => false, new Set(["cat2"])).hits).toEqual(
    ["cat2"],
  );
  expect(evaluate(camera, points, () => false).hits).toEqual([]);
});
it("enters and leaves 20 times without carrying input, a shot, or changing visits", async () => {
  const { usePhoto, openLens, leave, lens } = await import("./store");
  const { useExperience } = await import("../store/useExperience");
  useExperience.setState({
    started: true,
    helpOpen: false,
    flying: false,
    mapOpen: false,
    cameraMode: "follow",
    visitedLocationIds: ["L10"],
  });
  for (let i = 0; i < 20; i++) {
    openLens();
    expect(usePhoto.getState().mode).toBe("aim");
    expect(lens.zoom).toBe(1);
    lens.zoom = 3;
    lens.request = true;
    usePhoto.setState({ busy: true, shot });
    leave();
    expect(usePhoto.getState()).toMatchObject({
      mode: "off",
      busy: false,
      shot: null,
    });
    expect(lens.request).toBe(false);
  }
  expect(useExperience.getState().visitedLocationIds).toEqual(["L10"]);
});
it("retains the in-memory album if local storage fails", async () => {
  const { usePhoto, persist } = await import("./store");
  usePhoto.setState({ ready: true });
  await persist(savePhoto(empty, shot, ["gate"]));
  expect(usePhoto.getState().storageError).toBe(true);
  expect(usePhoto.getState().album.done).toEqual(["gate"]);
});

describe("Selfie mode (front camera)", () => {
  it("toggles selfie mode, cycles poses, and resets cleanly on leave", async () => {
    const { usePhoto, openLens, leave, toggleSelfie, cycleSelfiePose, lens } =
      await import("./store");
    const { useExperience } = await import("../store/useExperience");
    useExperience.setState({
      started: true,
      helpOpen: false,
      flying: false,
      mapOpen: false,
      cameraMode: "follow",
    });
    leave();
    openLens();
    expect(usePhoto.getState().selfie).toBe(false);

    toggleSelfie();
    expect(usePhoto.getState().selfie).toBe(true);
    expect(lens.alignInit).toBe(true);

    const firstPose = usePhoto.getState().pose;
    cycleSelfiePose();
    expect(usePhoto.getState().pose).not.toBe(firstPose);

    leave();
    expect(usePhoto.getState().selfie).toBe(false);
    expect(usePhoto.getState().mode).toBe("off");
  });

  it("positions the selfie camera at tripod/selfie-stick distance above the curved surface and clamps pitch", () => {
    const feet = worldPoint(0, 42);
    const up = feet.clone().sub(CENTER).normalize();
    const basis = surfaceFrame(up);
    const res = computeSelfieCamera(feet, up, basis, 0.3, -2.5);
    expect(res.pitch).toBe(-0.18);
    expect(res.position.distanceTo(res.target)).toBeCloseTo(3.5, 2);
    // Camera stays safely above the globe ground surface
    expect(res.position.distanceTo(CENTER) - WORLD_RADIUS).toBeGreaterThan(0.4);
  });
});
