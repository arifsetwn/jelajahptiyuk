import { useCallback, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { Built, Seller } from "./Market";
import { kit } from "../events/assets";
import { PolyforkModel } from "../components/PolyforkModel";
const blue = "#114591",
  white = "#fff7e4",
  gold = "#ffba21",
  red = "#d93339",
  teal = "#00958e",
  ink = "#152c45";
function crate() {
  const k = kit(new T.Group());
  k.oval([0, 1.605, 0.055], [0.174, 0.152, 0.183], blue);
  k.oval([0, 1.582, 0.195], [0.16, 0.025, 0.13], white);
  k.rod([-0.325, 1.12, 0.385], [0.325, 1.12, 0.385], 0.027, ink);
  k.rod([0, 1.12, 0.385], [0, 0.89, 0.48], 0.036, ink);
  k.box([0, 0.99, -0.74], [0.94, 0.82, 0.65], white);
  k.box([0, 1.42, -0.74], [1, 0.08, 0.7], blue);
  k.box([0, 0.64, -0.74], [0.96, 0.13, 0.66], blue);
  for (const side of [-1, 1]) {
    const x = side * 0.48;
    k.box([x, 1.21, -0.74], [0.03, 0.3, 0.6], ink);
    for (let j = -2; j <= 2; j++) {
      const z = -0.74 + j * 0.11;
      k.box(
        [x * 1.035, 1.19, z],
        [0.045, 0.165, 0.095],
        j % 2 ? gold : "#ef9e59",
      );
      k.oval([x * 1.035, 1.275, z], [0.027, 0.052, 0.048], "#ffdf9c");
      k.box([x * 1.04, 1.18, z], [0.05, 0.068, 0.097], j % 2 ? white : red);
    }
    k.label(
      [x * 1.02, 0.9, -0.74],
      0.63,
      0.24,
      "SARI ROTI",
      blue,
      white,
    ).rotation.y = (side * Math.PI) / 2;
    k.box([x, 0.745, -0.74], [0.024, 0.045, 0.64], red);
  }
  k.label([0, 1.16, -1.07], 0.87, 0.29, "SARI ROTI", blue, white).rotation.y =
    Math.PI;
  k.label(
    [0, 0.87, -1.07],
    0.87,
    0.16,
    "ROTI KELILING",
    red,
    white,
  ).rotation.y = Math.PI;
  return k.finish();
}
type Motion = { distance: number };
export function BreadBike({ motion }: { motion?: Motion }) {
  const wheels = useRef<T.Object3D[]>([]);
  const geometry = useRef<T.BufferGeometry | null>(null);
  const prepare = useCallback((root: T.Object3D) => {
    hideBox(root);
    wheels.current = ["wheel-front", "wheel-rear"]
      .map((n) => root.getObjectByName(n)!)
      .filter(Boolean);
    const body = root.getObjectByName("body");
    if (body instanceof T.Mesh) {
      // Retract the built-in side stand on this instance only.
      const g = body.geometry.clone();
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i),
          z = p.getZ(i);
        if (y < 0.17 && z > -0.28 && z < -0.16 && p.getX(i) > 0.17)
          p.setXYZ(i, 0.12, 0.175, z - 0.13);
      }
      body.geometry = g;
      geometry.current = g;
    }
  }, []);
  useEffect(() => () => geometry.current?.dispose(), []);
  useFrame(() => {
    if (motion)
      for (const wheel of wheels.current)
        wheel.rotation.x = motion.distance / 0.222;
  });

  return (
    <>
      <PolyforkModel id="rental-scooter-031ee2" onSceneReady={prepare} />
      <Built make={crate} />
      <group position={[0, 0.77, -0.065]}>
        <Seller rider="bread" />
      </group>
    </>
  );
}
function hideBox(root: T.Object3D) {
  const box = root.getObjectByName("top-box");
  if (box) box.visible = false;
}
function carriage(engine: boolean, color: string) {
  const k = kit(new T.Group());
  k.box([0, 0.39, 0], [1.32, 0.22, 2.1], color);
  k.box([0, 0.53, 0], [1.36, 0.08, 2.13], gold);
  k.box([0, 0.33, -1.23], [0.12, 0.11, 0.42], ink);
  for (const s of [-1, 1]) {
    for (const z of [-0.92, engine ? 0.09 : 0.92])
      k.tube([s * 0.58, 1.3, z], 0.04, 0.04, 1.54, gold);
    k.box([s * 0.632, 0.76, -0.04], [0.072, 0.42, 1.88], color);
    for (let j = -2; j <= 2; j++)
      k.oval(
        [s * 0.676, 0.77, j * 0.35],
        [0.025, 0.087, 0.087],
        j % 2 ? gold : white,
      );
  }
  const roof = engine ? -0.415 : 0;
  k.box([0, 2.09, roof], [1.55, 0.11, engine ? 1.27 : 2.24], color);
  for (let i = -4; i <= 4; i++) {
    k.box(
      [i * 0.166, 2.17, roof],
      [0.167, 0.105, engine ? 1.23 : 2.2],
      i % 2 ? white : color,
    );
    for (const s of [-1, 1])
      k.oval(
        [i * 0.166, 2.055, roof + s * (engine ? 0.62 : 1.1)],
        [0.084, 0.105, 0.05],
        gold,
      );
  }
  for (const z of engine ? [-0.56] : [-0.68, 0.28]) {
    k.box([0, 0.744, z], [1.16, 0.18, 0.42], ink);
    k.box([0, 0.979, z - 0.19], [1.16, 0.47, 0.1], red);
  }
  if (engine) {
    k.tube([0, 1, 0.56], 0.414, 0.414, 1.03, teal, [Math.PI / 2, 0, 0]);
    for (const z of [0.17, 0.89, 1.08])
      k.tube([0, 1, z], 0.435, 0.435, 0.065, gold, [Math.PI / 2, 0, 0]);
    k.tube([0, 1, 1.13], 0.35, 0.35, 0.06, red, [Math.PI / 2, 0, 0]);
    for (const x of [-0.13, 0.13]) {
      k.oval([x, 1.09, 1.177], [0.079, 0.105, 0.026], white);
      k.oval([x, 1.079, 1.2], [0.038, 0.063, 0.015], ink);
      k.oval([x * 4, 0.97, 1.03], [0.093, 0.093, 0.073], white);
    }
    for (let i = -3; i < 3; i++)
      k.rod(
        [i * 0.05, 0.855 + 0.009 * i * i, 1.185],
        [(i + 1) * 0.05, 0.855 + 0.009 * (i + 1) ** 2, 1.185],
        0.022,
        white,
      );
    k.tube([0, 1.58, 0.72], 0.17, 0.11, 0.42, red);
    k.tube([0, 1.81, 0.72], 0.21, 0.21, 0.08, gold);
    k.box([0, 0.47, 1.14], [1.45, 0.14, 0.15], red);
    for (let i = -4; i <= 4; i++)
      k.box(
        [i * 0.135, 0.315, 1.18],
        [0.103, 0.28, 0.085],
        gold,
        [-0.32, 0, 0],
      );
    k.label([0, 1.93, 0.23], 1.35, 0.205, "SOLO CERIA", red, white);
    k.rod([-0.32, 1.155, -0.02], [0.32, 1.155, -0.02], 0.037, ink);
  } else k.label([0, 1.92, 1.13], 1.33, 0.19, "ODONG-ODONG", teal, white);
  return k.finish();
}
const parts = [
  () => carriage(true, red),
  () => carriage(false, teal),
  () => carriage(false, "#844ec4"),
];
function wheel() {
  const k = kit(new T.Group());
  for (const s of [-1, 1]) {
    k.tube([s * 0.64, 0, 0], 0.308, 0.308, 0.156, ink, [0, 0, Math.PI / 2]);
    k.tube([s * 0.73, 0, 0], 0.229, 0.229, 0.04, white, [0, 0, Math.PI / 2]);
    k.tube([s * 0.76, 0, 0], 0.14, 0.14, 0.04, red, [0, 0, Math.PI / 2]);
    k.rod([s * 0.79, -0.115, 0], [s * 0.79, 0.115, 0], 0.024, gold);
  }
  return k.finish();
}
export function TrainCar({
  index,
  speed = 0,
  motion,
}: {
  index: 0 | 1 | 2;
  speed?: number;
  motion?: Motion;
}) {
  const wheels = useRef<T.Group>(null);
  useFrame((_, dt) => {
    wheels.current?.children.forEach(
      (w) =>
        (w.rotation.x = motion
          ? motion.distance / 0.308
          : w.rotation.x + (dt * speed) / 0.308),
    );
  });
  return (
    <>
      <Built make={parts[index]} />
      <group ref={wheels}>
        {[-0.68, 0.68].map((z) => (
          <group key={z} position={[0, 0.308, z]}>
            <Built make={wheel} />
          </group>
        ))}
      </group>
      {!index && (
        <group position={[0, 0.83, -0.56]}>
          <Seller rider="train" role="visitor" />
        </group>
      )}
    </>
  );
}
