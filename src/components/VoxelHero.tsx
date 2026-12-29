import { useMemo, type RefObject } from "react";
import * as THREE from "three";
import {
  ARM, ARM_PIVOT_X, ARM_PIVOT_Y, BACKPACK, CAP, HEAD, LEG, LEG_PIVOT_X, LEG_PIVOT_Y, LOGO, TORSO, type Part,
} from "./voxelHeroParts";
import logoUrl from "../assets/ums-logo.png";

// Shared geometry and materials: ~150 boxes, but only one geometry and a handful of materials.
const box = new THREE.BoxGeometry(1, 1, 1);
const materials = new Map<string, THREE.MeshStandardMaterial>();
function material(color: string) {
  let found = materials.get(color);
  if (!found) {
    found = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9 });
    materials.set(color, found);
  }
  return found;
}

function Parts({ parts }: { parts: Part[] }) {
  return (
    <>
      {parts.map((part, index) => (
        <mesh key={index} geometry={box} material={material(part.c)} position={part.p} scale={part.s} castShadow />
      ))}
    </>
  );
}

export interface VoxelHeroRefs {
  leftArm: RefObject<THREE.Group | null>;
  rightArm: RefObject<THREE.Group | null>;
  leftLeg: RefObject<THREE.Group | null>;
  rightLeg: RefObject<THREE.Group | null>;
}

/** Blocky UMS hero: teal baseball cap and teal hoodie with a small UMS chest logo, and a student backpack. Limb refs are animated by Player. */
export function VoxelHero({ leftArm, rightArm, leftLeg, rightLeg }: VoxelHeroRefs) {
  // Loaded lazily so importing this module never touches the DOM (tests, SSR).
  const logoTexture = useMemo(() => {
    const texture = new THREE.TextureLoader().load(logoUrl);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, []);
  return (
    <>
      <Parts parts={HEAD} />
      <Parts parts={CAP} />
      <Parts parts={TORSO} />
      <Parts parts={BACKPACK} />
      <mesh position={LOGO.p}>
        <planeGeometry args={[LOGO.width, LOGO.width / LOGO.aspect]} />
        <meshStandardMaterial map={logoTexture} transparent roughness={0.9} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      <group ref={leftArm} position={[-ARM_PIVOT_X, ARM_PIVOT_Y, 0]} rotation={[0, 0, -0.06]}>
        <Parts parts={ARM} />
      </group>
      <group ref={rightArm} position={[ARM_PIVOT_X, ARM_PIVOT_Y, 0]} rotation={[0, 0, 0.06]}>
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
