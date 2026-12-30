import {Seller} from "../street/Market";
import {track} from "../photography/store";
import {Resident} from "../crowd/Crowd";
import { useExperience } from "../store/useExperience";
import { WORLD_RADIUS, UP } from "../worldGeometry";
import { dockDrop, groundY, shore } from "../lake";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PolyforkModel } from "./PolyforkModel";
function SwimmingDuck({
  radius,
  speed,
  phase,
  scale = 1,
}: {
  radius: number;
  speed: number;
  phase: number;
  scale?: number;
}) {
  const duck = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const normal = useRef(new THREE.Vector3());

  useFrame(({ clock }) => {
    if (!duck.current || !body.current) return;
    const angle = clock.elapsedTime * speed + phase;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius * 0.62;
    const y = groundY(x, z);
    duck.current.position.set(x, y + 0.12, z);
    duck.current.updateWorldMatrix(true,false);
    track("duck"+phase,duck.current.matrixWorld,.2,.52*scale);
    normal.current.set(x, WORLD_RADIUS + y, z).normalize();
    duck.current.quaternion.setFromUnitVectors(UP, normal.current);
    const velocityX = -Math.sin(angle) * radius * speed;
    const velocityZ = Math.cos(angle) * radius * 0.62 * speed;
    body.current.rotation.y = Math.atan2(velocityX, velocityZ);
    // The calibrated GLB origin is at the feet. Keep the belly at water level.
    body.current.position.y = -0.19 + Math.sin(clock.elapsedTime * 3 + phase) * 0.012;
  });

  return (
    <group ref={duck} scale={scale}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.018, 6, 24]} />
        <meshBasicMaterial color="#d8f4f5" transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <group ref={body}>
        <PolyforkModel id="duck-base" />
      </group>
    </group>
  );
}

export function CanteenTables() {
  return <>
    {(["vendor","scarf","visitor"] as const).map((role,i) =>
      <group key={role} position={[(i-1)*2.22-.18,.15,-1.76]}><Seller role={role}/></group>
    )}
    {([-2.15, 0, 2.15]).map((x,i) => (
      <group key={x} position={[x,0,.85]}>
        <PolyforkModel id="cafe-table-set-1868d1" position={[0,.16,0]} />
        <group position={[-.65,.55,0]}>
          <Resident role={i===1?"student":"scarf"} pose="sitting-talking" yaw={Math.PI/2} />
        </group>
        <group position={[.65,.55,0]}>
          <Resident role={i===0?"visitor":"hoodie"} yaw={-Math.PI/2} />
        </group>
      </group>
    ))}
  </>;
}
function LakeRipples() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const transform = useRef(new THREE.Object3D());
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = clock.elapsedTime;
    const ripple = transform.current;
    for (let i = 0; i < 28; i++) {
      const p = shore[(i * 31) % shore.length];
      const r = 0.18 + (0.58 * ((i * 17) % 28)) / 28;
      const x = p.x * r,
        z = p.z * r + 0.16 * Math.sin(t + i);
      ripple.position.set(x, groundY(x, z) + 0.109, z);
      ripple.rotation.z = -x / 35;
      ripple.scale.set(
        0.09 + 0.26 * (0.5 + 0.5 * Math.sin(1.7 * t + i * 5)),
        0.009,
        0.024,
      );
      ripple.updateMatrix();
      mesh.current.setMatrixAt(i, ripple.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, 28]}>
      <boxGeometry />
      <meshBasicMaterial color="#aad7c9" transparent opacity={0.48} />
    </instancedMesh>
  );
}

export function LakeLife() {
  const detail = useExperience((s) => s.quality === "detail");
  return (
    <group>
      {detail && <LakeRipples />}
      <group position-y={dockDrop}>
        <PolyforkModel id="lake-dock-run-f5380e" position={[0, 0.12, 7.5]} />
        <PolyforkModel
          id="split-log-bench-289780"
          position={[-1.6, 0.12, 8.1]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <PolyforkModel
          id="maintenance-bucket-f1c8e8"
          position={[0.8, 0.3, 8]}
        />
        <PolyforkModel
          id="tackle-box-efd0ee"
          position={[0.75, 0.3, 7.35]}
          rotation={[0, -0.4, 0]}
        />
      </group>
      <PolyforkModel
        id="lily-pads-b0c5d0"
        position={[-3.8, groundY(-3.8, -2.6) + 0.12, -2.6]}
        rotation={[0, 0.5, 0]}
        castShadow={false}
      />
      <PolyforkModel
        id="lily-pads-b0c5d0"
        position={[2.3, groundY(2.3, -3) + 0.12, -3]}
        rotation={[0, 2.1, 0]}
        castShadow={false}
      />
      <PolyforkModel
        id="lily-pads-b0c5d0"
        position={[-4.5, groundY(-4.5, 2.2) + 0.12, 2.2]}
        rotation={[0, 1.3, 0]}
        castShadow={false}
      />
      <SwimmingDuck radius={3.7} speed={0.34} phase={0} />
      <SwimmingDuck radius={2.6} speed={-0.27} phase={2.4} scale={0.82} />
    </group>
  );
}
