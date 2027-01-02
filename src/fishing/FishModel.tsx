import { modelUrl } from "../modelUrl";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as T from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { gameNow } from "../minigames/time";

const slender = (id: string) => id === "lele" || id === "patin";
export const fishUrl = (id: string) =>
  modelUrl("fishing/" + (slender(id) ? "koi" : "reef-fish") + "-base");
export function FishModel({
  id,
  color,
  landed,
}: {
  id: string;
  color: string;
  landed: boolean;
}) {
  const source = useGLTF(fishUrl(id));
  const rig = useMemo(() => {
    const model = clone(source.scene);
    const material = new T.MeshStandardMaterial({
      flatShading: true,
      vertexColors: true,
    });
    const tint = new T.Color(color);
    const meshes: T.SkinnedMesh[] = [];
    model.traverse((m) => {
      if (!(m instanceof T.SkinnedMesh)) return;
      meshes.push(m);
      m.frustumCulled = false;
      m.material = material;
      m.geometry = m.geometry.clone();
      const c = m.geometry.getAttribute("color");
      if (c)
        for (let i = 0; i < c.count; i++) {
          const v = Math.max(c.getX(i), c.getY(i), c.getZ(i));
          if (v > 0.025) c.setXYZ(i, tint.r * v, tint.g * v, tint.b * v);
        }
    });
    const mixer = new T.AnimationMixer(model);
    const clip =
      source.animations.find((a) => a.name === "Swim") ?? source.animations[0];
    if (clip) mixer.clipAction(clip).play();
    return {
      model,
      mixer,
      dispose() {
        mixer.stopAllAction();
        material.dispose();
        meshes.forEach((m) => {
          m.geometry.dispose();
          m.skeleton.dispose();
        });
      },
    };
  }, [source, color]);
  useEffect(() => () => rig.dispose(), [rig]);
  const last = useRef(gameNow());
  useFrame(() => {
    const now = gameNow();
    rig.mixer.update(
      Math.min(0.15, Math.max(0, now - last.current) / 1000) *
        (landed ? 0.45 : 2.1 + 0.55 * Math.sin(now * 0.009)),
    );
    last.current = now;
  });
  const long = slender(id);
  return (
    <group
      scale={[
        long ? 1.2 : 1,
        long ? (id === "lele" ? 0.86 : 1.15) : id === "gurame" ? 1.15 : 0.9,
        long ? 1.65 : id === "mujair" ? 1.13 : 1.36,
      ]}
    >
      <primitive
        object={rig.model}
        position={long ? [0, -0.15, -0.372] : [0, -0.33, -0.395]}
      />
      {id === "lele" &&
        [-1, 1].map((s) => (
          <mesh
            key={s}
            position={[s * 0.115, -0.045, -0.06]}
            rotation={[0.35, 0, s * 1.2]}
          >
            <cylinderGeometry args={[0.006, 0.003, 0.25, 5]} />
            <meshStandardMaterial color="#303949" />
          </mesh>
        ))}
    </group>
  );
}
