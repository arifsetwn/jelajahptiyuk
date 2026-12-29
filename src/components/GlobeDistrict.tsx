import { Landmark } from "./Landmark";
import { useRef } from "react";
import { Detailed, Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, CylinderCollider } from "@react-three/rapier";
import { Vector3 } from "three";
import {
  soloPlots,
  soloYaw,
  stadiumScale,
  statueNormal,
} from "../data/roadNetwork";
import {
  atHeight,
  surface,
  surfaceFrame,
  CENTER,
  WORLD_RADIUS,
} from "../worldGeometry";
import { useExperience } from "../store/useExperience";

function DistrictLabel({ name, n }: { name: string; n: Vector3 }) {
  const ref = useRef<HTMLSpanElement>(null);
  const overview = useExperience((s) => s.cameraMode === "overview");

  useFrame(({ camera }) => {
    if (ref.current)
      ref.current.style.display =
        camera.position.clone().sub(CENTER).dot(n) < WORLD_RADIUS ||
        (!overview && camera.position.distanceTo(atHeight(n)) > 42)
          ? "none"
          : "block";
  });
  return (
    <Html
      center
      position={atHeight(n, overview ? 10 : 9)}
      style={{ pointerEvents: "none" }}
    >
      <span ref={ref} className="campus-area-label">
        {name}
      </span>
    </Html>
  );
}

export function GlobeDistrict() {
  const overview = useExperience((s) => s.cameraMode === "overview");
  const started = useExperience(s=>s.started);
  return (
    <>
      {overview && (
        <>
          <DistrictLabel name="UMS" n={surface(0, -31)} />
          <DistrictLabel name="Solo" n={surface(-7, 16, true)} />
        </>
      )}
      <group
        position={atHeight(statueNormal, 0.14)}
        quaternion={surfaceFrame(statueNormal)}
      >
        <CylinderCollider args={[2.6, 1.86]} position={[0, 2.6, 0]} />
        <mesh position={[0, -0.035, 0]}>
          <cylinderGeometry args={[2.05, 2.12, 0.19, 48]} />
          <meshStandardMaterial color="#f5d98b" />
        </mesh>
        <group position={[0, 0.06, 0]}>
          <Landmark id="slamet" />
        </group>
      </group>
      {started && !overview && (
        <DistrictLabel name="Patung Slamet Riyadi" n={statueNormal} />
      )}
      {soloPlots.map((site) => {
        const { x, z, name, w, d, h, model } = site;
        const stadium = model === "manahan";
        const depth = stadium ? 1.5 : 0.61;
        const n = surface(x, z, true);
        return (
          <group key={name} position={atHeight(n)} quaternion={surfaceFrame(n)}>
            <CuboidCollider
              args={[w / 2, h / 2 + depth, d / 2]}
              position={[0, h / 2 - depth, 0]}
            />
            <mesh
              position={[0, -depth, 0]}
              scale={stadium ? [w / 2, 1, d / 2] : 1}
            >
              {stadium ? (
                <cylinderGeometry args={[1, 1, depth * 2 + 0.04, 64]} />
              ) : (
                <boxGeometry args={[w, depth * 2 + 0.04, d]} />
              )}
              <meshStandardMaterial color="#d7c6a4" />
            </mesh>
            {stadium &&
              Array.from({ length: 9 }, (_, i) => (
                <mesh key={i} position={[-9.65 - i * 0.29, -0.1 - i * 0.24, 0]}>
                  <boxGeometry args={[0.32, 0.25, 5.4]} />
                  <meshStandardMaterial color="#c8b99c" />
                </mesh>
              ))}
            <group
              rotation={[0, soloYaw(site), 0]}
              scale={model === "manahan" ? stadiumScale : 1}
            >
              <Detailed distances={[0, stadium ? 55 : 35]} hysteresis={0.1}>
                <Landmark id={model} />
                <Landmark id={model} far />
              </Detailed>
            </group>
          </group>
        );
      })}
      {started && !overview &&
        soloPlots.map((p) => (
          <DistrictLabel
            key={p.name}
            name={p.name}
            n={surface(p.x, p.z, true)}
          />
        ))}
    </>
  );
}
