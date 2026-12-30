import {
  CatmullRomCurve3,
  MathUtils,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import { atHeight, surface, WORLD_RADIUS } from "../worldGeometry";
import { roadHeight, routeSegments, vehiclePose } from "../data/roadNetwork";

function circuit(points: Vector3[]) {
  const curve = new CatmullRomCurve3(points, true);
  curve.arcLengthDivisions = 1200;
  const length = curve.getLength();
  return {
    length,
    pose(distance: number) {
      const t = MathUtils.euclideanModulo(distance, length) / length;
      const normal = curve.getPointAt(t).normalize();
      const forward = curve.getTangentAt(t).projectOnPlane(normal).normalize();
      const right = normal.clone().cross(forward);
      const rotation = new Quaternion().setFromRotationMatrix(
        new Matrix4().makeBasis(right, normal, forward),
      );
      return { position: atHeight(normal, roadHeight + 0.009), rotation };
    },
  };
}
// Sample by arc length so the rear cars stay coupled on the curved globe.
// Cross the centre line at the junctions where the existing traffic turns off.
export const parade = circuit(
  Array.from({ length: 180 }, (_, i) => {
    const a = (2 * Math.PI * i) / 180;
    const lane = Math.tanh((Math.cos(a + 0.22) - 0.03) * 3);
    return surface(-41 - 1.55 * lane, WORLD_RADIUS * a).multiplyScalar(
      WORLD_RADIUS + roadHeight,
    );
  }),
);
const streets = routeSegments([
  "leftWest",
  "west",
  "book",
  "facultyNorth",
  "leftBook",
]);
const total = streets.reduce((n, e) => n + e.length, 0);
export const bakery = circuit(
  Array.from({ length: 300 }, (_, i) => {
    const d = (total * i) / 300;
    const outer =
      MathUtils.smoothstep(
        d,
        total - streets[4].length - 4,
        total - streets[4].length + 3,
      ) *
      (1 - MathUtils.smoothstep(d, total - 3, total));
    return vehiclePose(streets, d, 1.45 - 1.55 * outer).normal.multiplyScalar(
      WORLD_RADIUS + roadHeight,
    );
  }),
);
export function trip(distance: number, stop: number, second?: number) {
  return {
    distance,
    speed: 0,
    stop,
    wait: 0,
    gap: second === undefined ? 0 : second - stop,
    returning: false,
  };
}
export function advanceTrip(
  t: ReturnType<typeof trip>,
  dt: number,
  length: number,
  cruise: number,
  dwell: number,
  blocked: boolean,
) {
  if (t.wait > 0) {
    t.wait = Math.max(0, t.wait - dt);
    return;
  }
  const remaining = t.stop - t.distance;
  t.speed = blocked
    ? 0
    : Math.min(cruise, t.speed + dt * 2.5, Math.sqrt(5 * remaining));
  t.distance += dt * t.speed;
  if (t.distance >= t.stop) {
    t.distance = t.stop;
    t.stop += t.gap && !t.returning ? t.gap : length - t.gap;
    t.returning = !t.returning;
    t.wait = dwell;
    t.speed = 0;
  }
}
export function ahead(
  player: Vector3,
  pose: ReturnType<typeof parade.pose>,
  wide: boolean,
) {
  const p = player
    .clone()
    .sub(pose.position)
    .applyQuaternion(pose.rotation.clone().invert());
  return (
    Math.abs(p.y) < 2 &&
    Math.abs(p.x) < (wide ? 1.15 : 0.91) &&
    p.z > 0 &&
    p.z < (wide ? 2.5 : 2.85)
  );
}
