import { highlights, PlanetPreview, planetSites } from "./planetSites";
import { it, expect } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { CENTER, surface, worldPoint } from "../worldGeometry";
import { PlanetCamera } from "./planetCamera";

const eye = worldPoint(0, 50, 13);
const focus = worldPoint(0, 39, 1);
const up = surface(0, 42);

it.each([
  [1440, 900],
  [390, 844],
  [844, 390],
])("lands behind the player after dragging at %i x %i", (width, height) => {
  const camera = new PerspectiveCamera(44, width / height, 0.1, 5500);
  const orbit = new PlanetCamera();
  const step = (flying = false) =>
    orbit.update(
      camera,
      width,
      height,
      1 / 60,
      flying,
      false,
      false,
      eye,
      focus,
      up,
    );
  step();
  camera.updateMatrixWorld();
  const center = CENTER.clone().project(camera);
  expect(center.x).toBeCloseTo(width < height ? 0 : 0.414);
  expect(Math.abs(center.y)).toBeLessThan(0.06);
  const initial = camera.position.clone();
  step();
  expect(camera.position.distanceTo(initial)).toBeGreaterThan(0);
  orbit.drag(540, -830, 390);
  step();
  const dragged = camera.position.clone();
  step();
  expect(camera.position.distanceTo(dragged)).toBeLessThan(0.001);
  for (let i = 0; i < 179; i++) {
    expect(step(true)).toBe(false);
    expect(camera.position.distanceTo(CENTER)).toBeGreaterThan(35);
  }
  step(true);
  expect(step(true)).toBe(true);
  expect(camera.position.distanceTo(eye)).toBeLessThan(0.001);
  expect(camera.view?.enabled).toBe(false);
  expect(
    camera.getWorldDirection(new Vector3()).angleTo(focus.clone().sub(eye)),
  ).toBeLessThan(0.001);
});

it("avoids automatic motion and skips the flight when reduced motion is preferred", () => {
  const orbit = new PlanetCamera();
  const camera = new PerspectiveCamera();
  const step = (flying: boolean) =>
    orbit.update(camera, 800, 600, 1, flying, false, true, eye, focus, up);
  step(false);
  const initial = camera.position.clone();
  step(false);
  expect(camera.position.equals(initial)).toBe(true);
  expect(step(true)).toBe(true);
  expect(camera.position.distanceTo(eye)).toBeLessThan(0.001);
});

it("centres every tour stop, honours pause and gives control back on drag", () => {
  const orbit = new PlanetCamera(),
    camera = new PerspectiveCamera(44, 390 / 844, 0.1, 5500);
  const step = (paused = false) =>
    orbit.update(camera, 390, 844, 0.1, false, paused, false, eye, focus, up);
  for (const site of highlights) {
    for (let i = 0; i < 200 && orbit.highlight !== site; i++) step();
    expect(orbit.highlight).toBe(site);
    for (let i = 0; i < 40; i++) step(true);
    expect(orbit.highlight).toBe(site);
    camera.updateMatrixWorld();
    const pixel = site.point.clone().project(camera);
    expect(pixel.x).toBeCloseTo(0);
    expect(pixel.y).toBeCloseTo(0.044);
    const preview = new PlanetPreview();
    preview.point(195, 403);
    expect(preview.project(camera, 390, 844)).toBe(site);
  }
  orbit.drag(42, 50, 390);
  expect(orbit.highlight).toBeUndefined();
});

it("keeps the tour off for reduced motion and ignores empty sky", () => {
  const orbit = new PlanetCamera(),
    camera = new PerspectiveCamera(44, 390 / 844, 0.1, 5500);
  for (let i = 0; i < 190; i++)
    orbit.update(camera, 390, 844, 0.1, false, false, true, eye, focus, up);
  expect(orbit.highlight).toBeUndefined();
  camera.updateMatrixWorld();
  const preview = new PlanetPreview();
  preview.point(0, 0);
  expect(preview.project(camera, 390, 844)).toBeUndefined();
  expect(planetSites.length).toBe(23);
});
