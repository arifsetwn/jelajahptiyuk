import { Canvas } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import { Suspense, useRef } from "react";
import type { Group } from "three";
import { HERO_OFFSET, HERO_SCALE, BODY_HEIGHT } from "../data/assetMetrics";
import { PolyforkModel } from "./PolyforkModel";
import { VoxelHero } from "./VoxelHero";

export function Calibration() {
  const leftArm = useRef<Group>(null),
    rightArm = useRef<Group>(null);
  const leftLeg = useRef<Group>(null),
    rightLeg = useRef<Group>(null);
  return (
    <Canvas camera={{ position: [5, 5, 21], fov: 40 }}>
      <color attach="background" args={["#dbeff7"]} />
      <ambientLight intensity={1.8} />
      <directionalLight intensity={2} position={[6, 12, 8]} />
      <OrbitControls target={[0, 2, 0]} maxPolarAngle={Math.PI * 0.49} />
      <gridHelper args={[50, 50, "#3c6981", "#9ebfc6"]} />
      <Suspense fallback={null}>
        <group position={[-2, HERO_OFFSET + BODY_HEIGHT, 0]} scale={HERO_SCALE}>
          <VoxelHero {...{ leftArm, rightArm, leftLeg, rightLeg }} />
        </group>
        {[-4.5, -3.3].map((x) => (
          <mesh key={x} position={[x, 1.05, 0]}>
            <boxGeometry args={[0.1, 2.1, 0.25]} />
            <meshStandardMaterial color="#655143" />
          </mesh>
        ))}
        <mesh position={[-3.9, 2.15, 0]}>
          <boxGeometry args={[1.3, 0.1, 0.25]} />
          <meshStandardMaterial color="#655143" />
        </mesh>
        <PolyforkModel id="split-log-bench-289780" position={[0, 0, 0]} />
        <PolyforkModel
          id="town-car-56eeb6"
          position={[4, 0, 0]}
          rotation={[0, -Math.PI / 2, 0]}
        />
        <PolyforkModel
          id="campus-shuttle-bus-27dcaa"
          position={[2, 0, -5]}
          rotation={[0, -Math.PI / 2, 0]}
        />
        <PolyforkModel id="broadleaf-oak-997c22" position={[-7, 0, -2]} />
        {(
          [
            [-7, 8.3, -2, "Pohon 8 m"],
            [-3.9, 2.6, 0, "Pintu 2,1 m"],
            [-2, 2, 0, "1,7 m"],
            [0, 1, 0, "45 cm"],
            [4, 1.8, 0, "Mobil 4,4 m"],
            [2, 3.5, -5, "Bus 8 m"],
          ] as const
        ).map(([x, y, z, title]) => (
          <Html
            key={title}
            center
            position={[x, y, z]}
            style={{ pointerEvents: "none" }}
          >
            <div className="campus-area-label">{title}</div>
          </Html>
        ))}
      </Suspense>
    </Canvas>
  );
}
