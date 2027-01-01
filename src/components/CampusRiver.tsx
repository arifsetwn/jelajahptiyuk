import { speakers, voices } from "../street/dialogue";
import { Resident } from "../crowd/Crowd";
import { legacySurfaces } from "../data/visualMode";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { worldSurfaceTilt, worldPoint } from "../worldGeometry";

import { useExperience } from "../store/useExperience";
import { riverZ } from "../data/roadNetwork";
import { createRiverGeometry, waterLevel } from "./riverGeometry";
function useCurrent(detail: boolean) {
  const map = useMemo(() => {
    if (!detail) return null;
    const size = 128,
      data = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++) {
      const u = ((i % size) * Math.PI * 2) / size,
        v = (Math.floor(i / size) * Math.PI * 2) / size;
      const wave = Math.sin(
        4 * u + Math.sin(5 * v) + 0.45 * Math.cos(3 * u - 6 * v),
      );
      const value = 214 + 12 * wave + 28 * Math.max(0, wave) ** 9;
      data.set([value, value, value, 255], i * 4);
    }
    const texture = new THREE.DataTexture(data, size, size);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.generateMipmaps = true;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.needsUpdate = true;
    return texture;
  }, [detail]);
  useEffect(() => () => map?.dispose(), [map]);
  useFrame(({ clock }) => {
    if (map) map.offset.x = -((clock.elapsedTime * 0.11) % 1);
  });
  return map;
}

// Road and sidewalk ribbons form the deck. Only build structure below them.
function RiverBridge() {
  return (
    <>
      {[-4.7, 4.7].map((x) => {
        const z = riverZ(x);
        return (
          <group key={x}>
            {Array.from({ length: 5 }, (_, i) => {
              const post = z + (i - 2) * 1.26;
              return (
                <group
                  key={i}
                  position={worldPoint(x, post)}
                  rotation={worldSurfaceTilt(x, post)}
                >
                  <mesh position={[0, 0.42, 0]} castShadow>
                    <boxGeometry args={[0.105, 0.8, 0.105]} />
                    <meshStandardMaterial
                      color={legacySurfaces ? "#f5efd9" : "#ebe8d9"}
                      metalness={legacySurfaces ? 0 : 0.24}
                      roughness={legacySurfaces ? 1 : 0.45}
                    />
                  </mesh>
                </group>
              );
            })}
            {Array.from({ length: 4 }, (_, i) => {
              const mid = z + (i - 1.5) * 1.26;
              return (
                <group
                  key={i}
                  position={worldPoint(x, mid)}
                  rotation={worldSurfaceTilt(x, mid)}
                >
                  <mesh position={[0, 0.81, 0]} castShadow>
                    <boxGeometry args={[0.12, 0.11, 1.3]} />
                    <meshStandardMaterial
                      color={legacySurfaces ? "#f5efd9" : "#ebe8d9"}
                      metalness={legacySurfaces ? 0 : 0.24}
                      roughness={legacySurfaces ? 1 : 0.45}
                    />
                  </mesh>
                  <mesh position={[0, -0.16, 0]}>
                    <boxGeometry args={[0.14, 0.39, 1.27]} />
                    <meshStandardMaterial
                      color={legacySurfaces ? "#697377" : "#7a7971"}
                      roughness={legacySurfaces ? 1 : 0.94}
                    />
                  </mesh>
                </group>
              );
            })}
          </group>
        );
      })}
    </>
  );
}

const bankX = -18;
const bankZ = riverZ(bankX) - 2.45;
const seat = new THREE.Vector3(0, 0.49, -0.1);
// Palm centre relative to the visitor's seated animation.
const grip = new THREE.Vector3(-0.15, 0.19, 0.245);
const rodTip = new THREE.Vector3(0, 2.26, 0.09);
const up = new THREE.Vector3(0, 1, 0);

function FishingRig() {
  const anchor = useRef<THREE.Group>(null);
  useEffect(() => {
    speakers.set("angler", { point: worldPoint(bankX, bankZ), voice: voices.fishing,
      head: anchor.current!, height: 0.35 });
    return () => { speakers.delete("angler"); };
  }, []);
  const rod = useRef<THREE.Group>(null);
  const line = useRef<THREE.Mesh>(null);
  const bobber = useRef<THREE.Group>(null);
  const tip = useMemo(() => new THREE.Vector3(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);
  const water = useMemo(() => {
    // Project the float onto the curved river, in the seat's coordinate frame.
    const tilt = new THREE.Euler(...worldSurfaceTilt(bankX, bankZ));
    return worldPoint(bankX - 0.46, riverZ(bankX - 0.46) + 0.8, waterLevel)
      .sub(worldPoint(bankX, bankZ))
      .applyQuaternion(new THREE.Quaternion().setFromEuler(tilt).invert())
      .sub(seat);
  }, []);
  useFrame(({ clock }) => {
    if (
      !rod.current ||
      !line.current ||
      !bobber.current ||
      !rod.current.parent?.visible
    )
      return;
    const t = clock.elapsedTime;
    rod.current.rotation.x = 1.18 + Math.sin(t * 1.15) * 0.012;
    const float = bobber.current.position;
    float.copy(water);
    float.y += 0.012 + Math.sin(t * 2.4) * 0.018;
    float.x += Math.sin(t * 0.84) * 0.05;
    tip.copy(rodTip).applyQuaternion(rod.current.quaternion).add(grip);
    direction.subVectors(float, tip);
    direction.y += 0.148; // Tie the line to the top of the float.
    line.current.position.copy(tip).addScaledVector(direction, 0.5);
    line.current.scale.y = direction.length();
    line.current.quaternion.setFromUnitVectors(up, direction.normalize());
  });
  return (
    <>
      <group ref={anchor} position={[0, .79, .1]} />
      <group ref={rod} position={grip} rotation={[1.18, -0.13, 0, "YXZ"]}>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.028, 0.033, 0.4, 8]} />
          <meshStandardMaterial color="#986037" />
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <cylinderGeometry args={[0.015, 0.024, 1.2, 8]} />
          <meshStandardMaterial color="#23364a" />
        </mesh>
        <mesh position={[0, 1.42, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.06, 8]} />
          <meshStandardMaterial color="#f3ac36" />
        </mesh>
        <mesh position={[0, 1.84, 0.045]} rotation-x={Math.atan2(0.09, 0.84)}>
          <cylinderGeometry args={[0.007, 0.015, Math.hypot(0.84, 0.09), 8]} />
          <meshStandardMaterial color="#23364a" />
        </mesh>
        <mesh position={[0, 0.17, 0.068]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.056, 0.056, 0.072, 10]} />
          <meshStandardMaterial color="#374657" />
        </mesh>
      </group>
      <mesh ref={line}>
        <cylinderGeometry args={[0.005, 0.005, 1, 5]} />
        <meshBasicMaterial
          color="#eefafa"
          transparent
          opacity={0.8}
          depthWrite={false}
        />
      </mesh>
      <group ref={bobber} position={water}>
        <mesh>
          <sphereGeometry args={[0.062, 10, 8]} />
          <meshStandardMaterial color="#faf1d2" />
        </mesh>
        <mesh position-y={0.022}>
          <sphereGeometry
            args={[0.061, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2]}
          />
          <meshStandardMaterial color="#eb412a" />
        </mesh>
        <mesh position-y={0.098}>
          <cylinderGeometry args={[0.011, 0.011, 0.1, 6]} />
          <meshStandardMaterial color="#ed5625" />
        </mesh>
      </group>
    </>
  );
}

function FishingNpc() {
  return (
    <group
      position={worldPoint(bankX, bankZ)}
      rotation={worldSurfaceTilt(bankX, bankZ)}
    >
      <mesh position={[0, 0.38, -0.1]} castShadow>
        <boxGeometry args={[1.2, 0.22, 0.48]} />
        <meshStandardMaterial color="#8b5c3f" />
      </mesh>
      <group position={seat}>
        <Resident role="visitor">
          <FishingRig />
        </Resident>
      </group>
    </group>
  );
}

export function CampusRiver() {
  const geometry = useMemo(createRiverGeometry, []);
  const map = useCurrent(useExperience((s) => s.quality === "detail"));
  return (
    <group>
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial
          key={map ? "flow" : "still"}
          vertexColors
          map={map}
          roughness={0.32}
          metalness={0.04}
          side={THREE.DoubleSide}
        />
      </mesh>

      <RiverBridge />
      <FishingNpc />
    </group>
  );
}
