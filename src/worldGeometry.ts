import { Quaternion, Vector3 } from "three";

export const WORLD_RADIUS = 35;
export const WORLD_CENTER_Y = -WORLD_RADIUS;
export const CENTER = new Vector3(0, WORLD_CENTER_Y, 0);
export const UP = new Vector3(0, 1, 0);

// Map coordinates are arc lengths in metres. X measures latitude from the
// central boulevard, Z longitude along it. Solo uses an adjoining chart.
export const HALF_CIRCLE = Math.PI * WORLD_RADIUS;
export function surface(x: number, z: number, solo = false) {
  const lat = x / WORLD_RADIUS,
    lon = z / WORLD_RADIUS + (solo ? Math.PI : 0);
  return new Vector3(
    Math.sin(lat),
    Math.cos(lat) * Math.cos(lon),
    Math.cos(lat) * Math.sin(lon),
  );
}
export function mapPoint(n: Vector3) {
  return {
    x: WORLD_RADIUS * Math.asin(Math.max(-1, Math.min(1, n.x))),
    z: WORLD_RADIUS * Math.atan2(n.z, n.y),
  };
}
export function worldPoint(x: number, z: number, h = 0) {
  return atHeight(surface(x, z), h);
}
export function worldSurfaceTilt(
  x: number,
  z: number,
): [number, number, number] {
  return [z / WORLD_RADIUS, 0, -x / WORLD_RADIUS];
}

export function atHeight(normal: Vector3, height = 0) {
  return normal
    .clone()
    .multiplyScalar(WORLD_RADIUS + height)
    .add(CENTER);
}

export function surfaceFrame(normal: Vector3) {
  const east = new Vector3(1, 0, 0).projectOnPlane(normal).normalize();
  return new Quaternion()
    .setFromAxisAngle(new Vector3(1, 0, 0), Math.atan2(normal.z, normal.y))
    .multiply(
      new Quaternion().setFromAxisAngle(
        new Vector3(0, 0, 1),
        -Math.atan2(normal.x, east.x),
      ),
    );
}

// Transport the local axes along a great circle, including both poles.
export function advance(
  frame: Quaternion,
  x: number,
  z: number,
  meters: number,
) {
  const axis = new Vector3(z, 0, -x).normalize();
  return frame
    .clone()
    .multiply(new Quaternion().setFromAxisAngle(axis, meters / WORLD_RADIUS))
    .normalize();
}
