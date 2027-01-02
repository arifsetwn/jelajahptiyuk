import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useExperience } from "../store/useExperience";
import { atHeight, surface, surfaceFrame } from "../worldGeometry";
import { createDaylightSample, sampleDaylight } from "./dayCycle";

export interface LampSpot {
  x: number;
  z: number;
  solo?: boolean;
  yaw?: number;
}

// Curated roadside street lamps along UMS main boulevard, FKIP/PTI corridor,
// Gerbang, Danau/Kantin promenade, and Kota Solo avenues.
export const LAMP_SPOTS: readonly LampSpot[] = [
  // UMS Main Boulevard (x = 0)
  { x: -4.4, z: 42 },
  { x: 4.4, z: 36 },
  { x: -4.4, z: 22 },
  { x: 4.4, z: 14 },
  { x: -4.4, z: 4 },
  { x: 4.4, z: -4 },
  { x: -4.4, z: -14 },
  { x: 4.4, z: -24 },
  { x: -4.4, z: -38 },
  { x: 4.4, z: -50 },

  // FKIP & Prodi PTI Corridor (x = -20)
  { x: -16.8, z: 24 },
  { x: -23.2, z: 14 },
  { x: -16.8, z: 4 },
  { x: -23.2, z: -6 },
  { x: -16.8, z: -16 },
  { x: -24.0, z: -30 },

  // West Campus Loop (x = -41)
  { x: -37.2, z: 36 },
  { x: -37.2, z: 12 },
  { x: -37.2, z: -18 },
  { x: -37.2, z: -46 },

  // East Campus & Danau Promenade (x = 36 & east-west connectors)
  { x: 16, z: -30.4 },
  { x: 28, z: -30.4 },
  { x: 18, z: -1.6 },
  { x: 32.4, z: 14 },
  { x: 32.4, z: 34 },
  { x: 32.4, z: -18 },
  { x: 32.4, z: -48 },

  // South Gate Avenue (z = 48)
  { x: -22, z: 44.4 },
  { x: 18, z: 44.4 },

  // Kota Solo Main Streets (far hemisphere)
  { x: -4.4, z: 14, solo: true },
  { x: 4.4, z: -10, solo: true },
  { x: -4.4, z: -22, solo: true },
  { x: 18, z: 15.6, solo: true },
  { x: 32.4, z: 8, solo: true },
  { x: 32.4, z: -16, solo: true },
  { x: 18, z: -22.4, solo: true },
];

const POLE_HEIGHT = 4.2;
const BULB_HEIGHT = 4.35;
const ACTIVE_POINT_LIGHTS = 3;

function createGlowTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, "rgba(255, 224, 150, 0.92)");
  grad.addColorStop(0.35, "rgba(255, 186, 92, 0.48)");
  grad.addColorStop(0.75, "rgba(255, 154, 62, 0.14)");
  grad.addColorStop(1, "rgba(255, 140, 48, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function NightLamps() {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);
  const bulbRef = useRef<THREE.InstancedMesh>(null);
  const poolRef = useRef<THREE.InstancedMesh>(null);
  const bulbMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const poolMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const lightsRef = useRef<(THREE.PointLight | null)[]>([]);

  const sample = useMemo(createDaylightSample, []);
  const glowTexture = useMemo(createGlowTexture, []);

  // Precompute world transforms & bulb world positions once
  const placements = useMemo(() => {
    const dummy = new THREE.Object3D();
    const poleMatrices: THREE.Matrix4[] = [];
    const capMatrices: THREE.Matrix4[] = [];
    const bulbMatrices: THREE.Matrix4[] = [];
    const poolMatrices: THREE.Matrix4[] = [];
    const bulbPositions: THREE.Vector3[] = [];

    for (const spot of LAMP_SPOTS) {
      const normal = surface(spot.x, spot.z, Boolean(spot.solo));
      const frame = surfaceFrame(normal);

      // Pole
      const pBase = atHeight(normal, POLE_HEIGHT / 2 - 0.15);
      dummy.position.copy(pBase);
      dummy.quaternion.copy(frame);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleMatrices.push(dummy.matrix.clone());

      // Lantern top cap
      const pCap = atHeight(normal, BULB_HEIGHT + 0.24);
      dummy.position.copy(pCap);
      dummy.quaternion.copy(frame);
      dummy.updateMatrix();
      capMatrices.push(dummy.matrix.clone());

      // Glowing lantern globe
      const pBulb = atHeight(normal, BULB_HEIGHT);
      dummy.position.copy(pBulb);
      dummy.quaternion.copy(frame);
      dummy.updateMatrix();
      bulbMatrices.push(dummy.matrix.clone());
      bulbPositions.push(pBulb.clone());

      // Soft warm ground light pool
      const pPool = atHeight(normal, 0.08);
      dummy.position.copy(pPool);
      dummy.quaternion.copy(frame);
      dummy.rotateX(-Math.PI / 2);
      dummy.updateMatrix();
      poolMatrices.push(dummy.matrix.clone());
    }

    return {
      poleMatrices,
      capMatrices,
      bulbMatrices,
      poolMatrices,
      bulbPositions,
    };
  }, []);

  useEffect(() => {
    const count = LAMP_SPOTS.length;
    for (let i = 0; i < count; i++) {
      poleRef.current?.setMatrixAt(i, placements.poleMatrices[i]);
      capRef.current?.setMatrixAt(i, placements.capMatrices[i]);
      bulbRef.current?.setMatrixAt(i, placements.bulbMatrices[i]);
      poolRef.current?.setMatrixAt(i, placements.poolMatrices[i]);
    }
    if (poleRef.current) poleRef.current.instanceMatrix.needsUpdate = true;
    if (capRef.current) capRef.current.instanceMatrix.needsUpdate = true;
    if (bulbRef.current) bulbRef.current.instanceMatrix.needsUpdate = true;
    if (poolRef.current) poolRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  useEffect(() => {
    return () => {
      glowTexture?.dispose();
    };
  }, [glowTexture]);

  const scratch = useMemo(
    () => ({
      dayBulbColor: new THREE.Color("#dce3ea"),
      nightBulbColor: new THREE.Color("#fff0c4"),
      nearestIdx: new Array<number>(ACTIVE_POINT_LIGHTS).fill(-1),
      nearestDist: new Array<number>(ACTIVE_POINT_LIGHTS).fill(Infinity),
    }),
    [],
  );

  useFrame(({ camera }) => {
    const state = useExperience.getState();
    const day = sampleDaylight(state.timeOfDay, sample);
    const glow = day.lampStrength;

    if (bulbMatRef.current) {
      bulbMatRef.current.color
        .copy(scratch.dayBulbColor)
        .lerp(scratch.nightBulbColor, glow);
      bulbMatRef.current.emissiveIntensity = glow * 2.6;
    }

    if (poolRef.current && poolMatRef.current) {
      poolRef.current.visible = glow > 0.02;
      poolMatRef.current.opacity = glow * 0.72;
    }

    const overview = state.cameraMode === "overview" || !state.started;
    if (glow <= 0.02 || overview) {
      for (let i = 0; i < ACTIVE_POINT_LIGHTS; i++) {
        const l = lightsRef.current[i];
        if (l) l.intensity = 0;
      }
      return;
    }

    // Snap 3 recycled warm PointLights to the 3 nearest lamps around the camera
    const { nearestIdx, nearestDist } = scratch;
    for (let k = 0; k < ACTIVE_POINT_LIGHTS; k++) {
      nearestIdx[k] = -1;
      nearestDist[k] = Infinity;
    }
    const camPos = camera.position;
    const positions = placements.bulbPositions;
    for (let i = 0; i < positions.length; i++) {
      const d2 = camPos.distanceToSquared(positions[i]);
      if (d2 >= nearestDist[ACTIVE_POINT_LIGHTS - 1]) continue;
      let slot = ACTIVE_POINT_LIGHTS - 1;
      while (slot > 0 && d2 < nearestDist[slot - 1]) {
        nearestDist[slot] = nearestDist[slot - 1];
        nearestIdx[slot] = nearestIdx[slot - 1];
        slot--;
      }
      nearestDist[slot] = d2;
      nearestIdx[slot] = i;
    }

    for (let k = 0; k < ACTIVE_POINT_LIGHTS; k++) {
      const l = lightsRef.current[k];
      const idx = nearestIdx[k];
      if (!l) continue;
      if (idx >= 0 && nearestDist[k] < 48 * 48) {
        l.position.copy(positions[idx]);
        l.intensity = glow * 14;
      } else {
        l.intensity = 0;
      }
    }
  });

  const count = LAMP_SPOTS.length;

  return (
    <group name="CampusNightLamps">
      <instancedMesh
        ref={poleRef}
        args={[undefined, undefined, count]}
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.075, 0.12, POLE_HEIGHT, 7]} />
        <meshStandardMaterial color="#2b3038" roughness={0.62} metalness={0.35} />
      </instancedMesh>

      <instancedMesh
        ref={capRef}
        args={[undefined, undefined, count]}
        frustumCulled={false}
      >
        <coneGeometry args={[0.38, 0.22, 8]} />
        <meshStandardMaterial color="#22272e" roughness={0.55} metalness={0.4} />
      </instancedMesh>

      <instancedMesh
        ref={bulbRef}
        args={[undefined, undefined, count]}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.24, 10, 8]} />
        <meshStandardMaterial
          ref={bulbMatRef}
          color="#dce3ea"
          emissive="#ffbe5c"
          emissiveIntensity={0}
          roughness={0.25}
        />
      </instancedMesh>

      <instancedMesh
        ref={poolRef}
        args={[undefined, undefined, count]}
        frustumCulled={false}
        visible={false}
        renderOrder={1}
      >
        <planeGeometry args={[8.5, 8.5]} />
        <meshBasicMaterial
          ref={poolMatRef}
          map={glowTexture ?? undefined}
          color="#ffca72"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>

      {Array.from({ length: ACTIVE_POINT_LIGHTS }, (_, i) => (
        <pointLight
          key={i}
          ref={(el) => {
            lightsRef.current[i] = el;
          }}
          color="#ffbe6b"
          intensity={0}
          distance={18}
          decay={1.7}
          castShadow={false}
        />
      ))}
    </group>
  );
}
