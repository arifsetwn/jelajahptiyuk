import {Resident} from "../crowd/Crowd";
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

function FishingNpc() {
  const rod = useRef<THREE.Group>(null);
  const bobber = useRef<THREE.Mesh>(null);
  const x = -18;
  const z = riverZ(x) - 2.45;
  useFrame(({ clock }) => {
    if (rod.current)
      rod.current.rotation.x =
        -0.34 + Math.sin(clock.elapsedTime * 1.2) * 0.035;
    if (bobber.current)
      bobber.current.position.y =
        waterLevel - 0.06 + Math.sin(clock.elapsedTime * 2.4) * 0.035;
  });
  return (
    <group position={worldPoint(x, z)} rotation={worldSurfaceTilt(x, z)}>
      <mesh position={[0, 0.38, -0.1]} castShadow>
        <boxGeometry args={[1.2, 0.22, 0.48]} />
        <meshStandardMaterial color="#8b5c3f" />
      </mesh>
      <group position={[0,.49,-.1]}><Resident role="visitor" /></group>
      <group
        ref={rod}
        position={[0.32, 1.08, 0.25]}
        rotation={[-0.34, 0, -0.14]}
      >
        <mesh position={[0, 1.5, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.045, 3, 7]} />
          <meshStandardMaterial color="#65442f" />
        </mesh>
        <mesh position={[0, 3, 1.2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 2.4, 5]} />
          <meshBasicMaterial color="#d9e0dc" transparent opacity={0.75} />
        </mesh>
      </group>
      <mesh ref={bobber} position={[0.32, waterLevel - 0.06, 2.35]} castShadow>
        <sphereGeometry args={[0.08, 8, 6]} />
        <meshStandardMaterial color="#e34b48" />
      </mesh>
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
