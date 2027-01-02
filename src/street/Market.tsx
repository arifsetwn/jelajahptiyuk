import { modelUrl } from "../modelUrl";
import { useMemo, useEffect, useRef, Suspense } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { actor, kit } from "../events/assets";
type Role = "vendor" | "visitor" | "scarf";
function Person({ role, rider }: { role: Role; rider?: "train" | "bread" }) {
  const source = useGLTF(
    modelUrl("crowd/" + role),
  );
  const rig = useMemo(
    () => actor(source, rider ? "sitting" : "Idle"),
    [source, rider],
  );
  const point = useMemo(() => new T.Vector3(), []);
  const elapsed = useRef(0);
  useEffect(() => {
    rig.action.play();
    rig.mixer.update(0.01);
    return () => {
      rig.mixer.stopAllAction();
      rig.mesh.skeleton.dispose();
      (rig.mesh.material as T.Material).dispose();
    };
  }, [rig]);
  useFrame(({ camera }, dt) => {
    elapsed.current += dt;
    if (elapsed.current < 1 / 24) return;
    const distance = camera.position.distanceTo(
      rig.scene.getWorldPosition(point),
    );
    rig.scene.visible = distance < 32;
    if (distance > 32 || (distance > 15 && elapsed.current < 0.2)) return;
    rig.mixer.update(Math.min(0.25, elapsed.current));
    elapsed.current = 0;
    if (rider)
      for (const s of [-1, 1]) {
        rig.arm(
          s > 0 ? "Left" : "Right",
          rider === "bread" ? [s * 0.27, 0.35, 0.45] : [s * 0.19, 0.33, 0.53],
        );
        if (rider === "bread")
          rig.arm(s > 0 ? "Left" : "Right", [s * 0.21, -0.38, 0.28], true);
      }
  });
  return <primitive object={rig.scene} />;
}
export function Seller({
  role = "vendor",
  rider,
}: {
  role?: Role;
  rider?: "train" | "bread";
}) {
  return (
    <Suspense fallback={null}>
      <Person role={role} rider={rider} />
    </Suspense>
  );
}
export function Built({ make }: { make: () => T.Group }) {
  const root = useMemo(make, [make]);
  useEffect(
    () => () =>
      root.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose();
          m.material.map?.dispose();
          m.material.dispose();
        }
      }),
    [root],
  );
  return <primitive object={root} />;
}
const leaf = "#136650",
  rice = "#fff2cb",
  wood = "#864523",
  gold = "#ffc34b";
function liwet() {
  const k = kit(new T.Group());
  k.box([0, 0.45, 0.42], [2.1, 0.88, 0.53], wood);
  for (let i = -8; i <= 8; i++)
    k.box([i * 0.12, 0.44, 0.696], [0.099, 0.79, 0.02], "#b96d35");
  k.box([0, 0.91, 0.42], [2.2, 0.09, 0.64], rice);
  for (const s of [-1, 1]) {
    k.tube([s, 1.15, 0], 0.048, 0.048, 2.3, wood);
    k.box([s * 0.97, 1.87, 0], [0.08, 0.08, 1.46], wood);
    k.rod([s * 0.83, 2.08, 0.46], [s * 0.83, 1.82, 0.46], 0.015, wood);
    k.oval([s * 0.83, 1.72, 0.46], [0.1, 0.14, 0.1], gold);
  }
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.174;
    k.box(
      [x, 2.19, 0],
      [0.175, 0.09, 1.63],
      i % 2 ? leaf : "#228368",
      [0.12, 0, 0],
    );
    k.oval([x, 2.06, 0.79], [0.09, 0.1, 0.026], gold);
  }
  k.label([0, 2.045, 0.825], 1.49, 0.265, "NASI LIWET", leaf, rice);
  k.label([0, 0.49, 0.715], 1.43, 0.29, "KHAS SOLO", leaf, gold);
  k.tube([-0.74, 1.11, 0.42], 0.235, 0.2, 0.31, "#9faeb4");
  k.tube([-0.74, 1.28, 0.42], 0.09, 0.25, 0.08, "#ced8de");
  k.tube([-0.74, 1.34, 0.42], 0.045, 0.045, 0.055, "#222b39");
  for (let i = 0; i < 3; i++) {
    const x = -0.26 + i * 0.43;
    k.tube([x, 1, 0.42], 0.202, 0.15, 0.1, leaf);
    k.oval([x, 1.06, 0.42], [0.14, 0.09, 0.14], rice);
    k.oval([x + 0.08, 1.11, 0.49], [0.073, 0.04, 0.05], "#bf511e");
    k.oval([x - 0.06, 1.14, 0.47], [0.055, 0.03, 0.047], gold);
  }
  return k.finish();
}
export function Liwet() {
  return (
    <>
      <Built make={liwet} />
      <group position={[0, 0, -0.19]}>
        <Seller role="scarf" />
      </group>
    </>
  );
}
