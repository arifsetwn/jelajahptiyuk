import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { useFrame } from "@react-three/fiber";
import { wardrobe } from "../avatar/parts";
import { useAvatar, type Avatar } from "../avatar/profile";
import { useEffect, useRef, useMemo, type RefObject } from "react";
import * as THREE from "three";
import {
  ARM,
  ARM_PIVOT_X,
  ARM_PIVOT_Y,
  EYES,
  HEAD,
  LEG,
  LEG_PIVOT_X,
  LEG_PIVOT_Y,
  LOGO,
  TORSO,
  type Part,
} from "./voxelHeroParts";
import capUrl from "../assets/pti-icon.png";
import logoUrl from "../assets/ums-logo.png";

// Share the faceted head and crown across the editor and world.
const soft = new RoundedBoxGeometry(1, 1, 1, 2, 0.18);
function makeCrown() {
  const vertices: number[] = [];
  const indices: number[] = [];
  // Rounded square at the temples, tapering to a shallow dome.
  const rings = [
    [-0.5, 1],
    [-0.29, 1],
    [0.02, 0.94],
    [0.29, 0.78],
    [0.45, 0.49],
    [0.5, 0.16],
  ];
  const steps = 24;
  rings.forEach(([height, width], row) => {
    const curve = (v: number) =>
      Math.sign(v) * Math.abs(v) ** (0.26 + row * 0.1) * width * 0.5;
    for (let i = 0; i < steps; i++) {
      const a = (i * Math.PI * 2) / steps;
      vertices.push(curve(Math.cos(a)), height, curve(Math.sin(a)));
      const j = row * steps + i,
        k = row * steps + ((i + 1) % steps);
      if (row) indices.push(j - steps, j, k, k, k - steps, j - steps);
    }
  });
  const top = (rings.length - 1) * steps;
  for (let i = 1; i < steps - 1; i++)
    indices.push(0, i, i + 1, top, top + i + 1, top + i);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
const crown = makeCrown();
const box = new THREE.BoxGeometry(1, 1, 1);
const materials = new Map<string, THREE.MeshStandardMaterial>();
function material(color: string) {
  let found = materials.get(color);
  if (!found) {
    found = new THREE.MeshStandardMaterial({
      color,
      flatShading: true,
      roughness: 0.9,
    });
    materials.set(color, found);
  }
  return found;
}

function Parts({
  parts,
  roundedFace = false,
}: {
  parts: Part[];
  roundedFace?: boolean;
}) {
  return (
    <>
      {parts.map((part, index) => (
        <mesh
          key={index}
          geometry={
            part.shape === "crown"
              ? crown
              : part.shape === "soft" || (roundedFace && index === 0)
                ? soft
                : box
          }
          material={material(part.c)}
          position={part.p}
          scale={part.s}
          castShadow
        />
      ))}
    </>
  );
}

export interface VoxelHeroRefs {
  avatar?: Avatar;
  leftArm: RefObject<THREE.Group | null>;
  rightArm: RefObject<THREE.Group | null>;
  leftLeg: RefObject<THREE.Group | null>;
  rightLeg: RefObject<THREE.Group | null>;
}

/** Blocky UMS hero: teal baseball cap and teal hoodie with a small UMS chest logo, and a student backpack. Limb refs are animated by Player. */
export function VoxelHero({
  leftArm,
  rightArm,
  leftLeg,
  rightLeg,
  avatar,
}: VoxelHeroRefs) {
  const saved = useAvatar((s) => s.saved);
  const style = avatar ?? saved;
  const extras = useMemo(() => wardrobe(style), [style]);
  const eyes = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (eyes.current)
      eyes.current.scale.y = clock.elapsedTime % 4.3 > 4.16 ? 0.08 : 1;
  });
  const capTexture = useMemo(() => {
    const texture = new THREE.TextureLoader().load(capUrl);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
  const logoTexture = useMemo(() => {
    const texture = new THREE.TextureLoader().load(logoUrl);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, []);
  useEffect(
    () => () => {
      logoTexture.dispose();
      capTexture.dispose();
    },
    [logoTexture, capTexture],
  );
  return (
    <>
      {style.hat === 1 && (
        <mesh position={[0, 2.202, style.hijab ? 0.46 : 0.435]}>
          <planeGeometry args={[0.119, 0.105]} />
          <meshBasicMaterial map={capTexture} transparent />
        </mesh>
      )}
      <Parts parts={HEAD} roundedFace={!style.hat} />
      <group ref={eyes} position-y={1.75}>
        <group position-y={-1.75}>
          <Parts parts={EYES} />
        </group>
      </group>
      <Parts parts={extras} />
      {style.glasses === 1 &&
        [-1, 1].map((side) => (
          <mesh
            key={side}
            position={[0.17 * side, 1.75, 0.42]}
            material={material("#17223b")}
          >
            <torusGeometry args={[0.126, 0.015, 6, 16]} />
          </mesh>
        ))}
      <Parts parts={TORSO} />

      <mesh position={LOGO.p}>
        <planeGeometry args={[LOGO.width, LOGO.width / LOGO.aspect]} />
        <meshStandardMaterial
          map={logoTexture}
          transparent
          roughness={0.9}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
      <group
        ref={leftArm}
        position={[-ARM_PIVOT_X, ARM_PIVOT_Y, 0]}
        rotation={[0, 0, -0.06]}
      >
        <Parts parts={ARM} />
      </group>
      <group
        ref={rightArm}
        position={[ARM_PIVOT_X, ARM_PIVOT_Y, 0]}
        rotation={[0, 0, 0.06]}
      >
        <Parts parts={ARM} />
      </group>
      <group ref={leftLeg} position={[-LEG_PIVOT_X, LEG_PIVOT_Y, 0]}>
        <Parts parts={LEG} />
      </group>
      <group ref={rightLeg} position={[LEG_PIVOT_X, LEG_PIVOT_Y, 0]}>
        <Parts parts={LEG} />
      </group>
    </>
  );
}
