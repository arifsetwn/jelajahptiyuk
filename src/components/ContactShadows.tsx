import { useMemo } from "react";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector3,
  DoubleSide,
} from "three";
import { footprints, soloPlots, canteen, gateZ } from "../data/roadNetwork";
import { trees } from "../data/treeSites";
import {
  atHeight,
  surface,
  surfaceFrame,
  WORLD_RADIUS,
} from "../worldGeometry";

// Shared strips conform to the globe. Fade alpha at the outer edge without
// a render target or a shadow pass per object.
export function contactGeometry() {
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  function patch(
    x: number,
    z: number,
    w: number,
    d: number,
    yaw = 0,
    solo = false,
    round = false,
    height = 0.025,
  ) {
    const n = surface(x, z, solo),
      q = surfaceFrame(n);
    const start = vertices.length / 3;
    const steps = w < 1 ? 12 : w < 5 ? 24 : 48;
    for (let i = 0; i <= steps; i++) {
      const a = (i * 2 * Math.PI) / steps;
      const k = round
        ? 1
        : 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      for (const t of [0, 1]) {
        const px = Math.cos(a) * k * (w + t * 0.85),
          pz = Math.sin(a) * k * (d + t * 0.85);
        const point = new Vector3(px, 0, pz)
          .applyAxisAngle(new Vector3(0, 1, 0), yaw)
          .applyQuaternion(q)
          .addScaledVector(n, WORLD_RADIUS)
          .normalize();
        vertices.push(...atHeight(point, height).toArray());
        colors.push(0.075, 0.055, 0.035, t ? 0 : 0.34);
      }
      const j = start + 2 * i;
      if (i > 0) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
  }
  for (const [x, z] of trees) patch(x, z, 0.26, 0.26, 0, false, true);
  for (const {
    position: [x, , z],
    half,
    rotation,
  } of footprints)
    patch(x, z, half[0] + 0.18, half[2] + 0.18, rotation);
  for (const site of soloPlots)
    patch(
      site.x,
      site.z,
      site.w / 2,
      site.d / 2,
      0,
      true,
      site.model === "manahan",
    );
  patch(canteen.x, canteen.z, 3.6, 2.9, canteen.yaw);
  for (const x of [-4.45, 4.45])
    patch(x, gateZ, 0.78, 0.72, 0, false, false, 0.082);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new Float32BufferAttribute(colors, 4));
  g.setIndex(indices);
  return g;
}
export function ContactShadows() {
  const geometry = useMemo(contactGeometry, []);
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial
        transparent
        vertexColors
        depthWrite={false}
        side={DoubleSide}
        forceSinglePass
      />
    </mesh>
  );
}
