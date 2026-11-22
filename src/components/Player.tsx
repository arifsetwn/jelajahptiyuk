import { useFishing } from "../fishing/useFishing";
import { FISHING_STAND, FISHING_FLOAT, FISHING_ROTATION, FISHING_BODY } from "../fishing/geometry";
import { useSports } from '../sports/useSports';
import { courtOrigin, sportBody, sportPrompt, sportRotation } from '../sports/geometry';
import { CapsuleCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { locations } from "../data/locations";
import { useExperience } from "../store/useExperience";
import { worldSurfaceY } from "../worldGeometry";
import { VoxelHero } from "./VoxelHero";

const MOVE_SPEED = 7.4;
const SITI_WALIDAH_ID = locations.find((location) => location.kind === "siti-walidah")?.id;
const PLAYER_SPAWN = { x: -19, y: worldSurfaceY(-19, 42) + 1.2, z: 42 };

export function Player() {
  const body = useRef<RapierRigidBody>(null);
  const character = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const wasActivity = useRef(false);
  const returnPosition = useRef<THREE.Vector3 | null>(null);
  const returnRotation = useRef(new THREE.Quaternion());
  const walkPhase = useRef(0);
  const isMoving = useRef(false);
  const keys = useRef<Record<string, boolean>>({});
  const lastNearby = useRef<string | null>(null);
  const cameraInitialized = useRef(false);
  const { camera, size } = useThree();
  const cameraTarget = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      keys.current[event.code] = true;
      if (useExperience.getState().started && ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"].includes(event.code)) {
        event.preventDefault();
      }
      if ((event.code === "KeyE" || event.code === "Space") && !event.repeat) {
        const state = useExperience.getState();
        if (useFishing.getState().session.phase !== "idle" || useSports.getState().session.phase !== "idle") return;
        const sport = useSports.getState().nearby;
        if (state.started && sport && !state.activeLocationId && !state.mapOpen && !state.helpOpen && !state.completionOpen) {
          event.preventDefault(); keys.current = {}; state.setMoveInput({ x: 0, z: 0 }); useSports.getState().start(sport); return;
        }
        if (state.started && useFishing.getState().nearby && !state.activeLocationId && !state.mapOpen && !state.helpOpen && !state.completionOpen) {
          event.preventDefault(); keys.current = {}; state.setMoveInput({ x: 0, z: 0 }); useFishing.getState().start(); return;
        }
        if (state.nearbyLocationId && !state.activeLocationId && !state.mapOpen && !state.helpOpen) {
          event.preventDefault();
          state.openLocation(state.nearbyLocationId);
        }
      }
      if (event.code === "KeyM" && !event.repeat) {
        const state = useExperience.getState();
        if (state.started && !state.activeLocationId) state.setMapOpen(!state.mapOpen);
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      keys.current[event.code] = false;
    };
    const clearKeys = () => { keys.current = {}; };
    window.addEventListener("blur", clearKeys);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("blur", clearKeys);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  // Apply input before Rapier steps, including the first step after starting.
  useBeforePhysicsStep(() => {
    const rigidBody = body.current;
    if (!rigidBody) return;

    const state = useExperience.getState();
    const position = rigidBody.translation();
    const sportSession = useSports.getState().session;
    if (useFishing.getState().session.phase !== "idle" || (sportSession.phase !== 'idle' && sportSession.kind)) {
      if (!wasActivity.current) {
        returnPosition.current = new THREE.Vector3(position.x, position.y, position.z);
        returnRotation.current.copy(rigidBody.rotation());
      }
      wasActivity.current = true;
      keys.current = {};
      isMoving.current = false;
      rigidBody.setTranslation(sportSession.kind && sportSession.phase !== 'idle' ? sportBody(sportSession.kind, sportSession.attempt) : FISHING_BODY, true);
      rigidBody.setRotation(sportSession.kind && sportSession.phase !== 'idle' ? sportRotation(sportSession.kind) : FISHING_ROTATION, true);
      rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
      return;
    }
    if (wasActivity.current) {
      wasActivity.current = false; keys.current = {};
      state.setMoveInput({ x: 0, z: 0 });
      if (returnPosition.current) rigidBody.setTranslation(returnPosition.current, true);
      rigidBody.setRotation(returnRotation.current, true);
      rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
      return;
    }
    const paused = !state.started || Boolean(state.activeLocationId || state.mapOpen || state.helpOpen || state.completionOpen);

    let x = 0;
    let z = 0;
    if (!paused) {
      x = Number(Boolean(keys.current.KeyD || keys.current.ArrowRight)) - Number(Boolean(keys.current.KeyA || keys.current.ArrowLeft));
      z = Number(Boolean(keys.current.KeyS || keys.current.ArrowDown)) - Number(Boolean(keys.current.KeyW || keys.current.ArrowUp));
      x += state.moveInput.x;
      z += state.moveInput.z;
    }

    const length = Math.hypot(x, z);
    isMoving.current = length > 0.08;
    if (length > 0.08) {
      x /= Math.max(1, length);
      z /= Math.max(1, length);
      rigidBody.setLinvel({ x: x * MOVE_SPEED, y: 0, z: z * MOVE_SPEED }, true);
      rigidBody.setRotation({ x: 0, y: Math.sin(Math.atan2(x, z) / 2), z: 0, w: Math.cos(Math.atan2(x, z) / 2) }, true);
    } else {
      rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }

    const surfaceY = worldSurfaceY(position.x, position.z) + 1.2;
    if (Math.abs(position.y - surfaceY) > 0.015) {
      rigidBody.setTranslation({ x: position.x, y: surfaceY, z: position.z }, true);
    }

    if (Math.hypot(position.x, position.z) > 48.5 || position.y < -26) {
      rigidBody.setTranslation(PLAYER_SPAWN, true);
      rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }
  });

  useFrame((_, delta) => {
    const rigidBody = body.current;
    if (!rigidBody) return;
    const state = useExperience.getState();
    const position = rigidBody.translation();

    const animationSpeed = 1 - Math.pow(0.0001, delta);
    if (isMoving.current) walkPhase.current += delta * 9;
    const swing = isMoving.current ? Math.sin(walkPhase.current) * 0.62 : 0;
    const oppositeSwing = -swing;
    const fishingPhase = useFishing.getState().session.phase;
    const fishing = fishingPhase !== "idle";
    const sportSession = useSports.getState().session;
    const sportsActive = sportSession.phase !== 'idle' && sportSession.kind;
    const shooting = sportSession.phase === 'shooting';
    if (leftArm.current) leftArm.current.rotation.x = THREE.MathUtils.lerp(leftArm.current.rotation.x, oppositeSwing, animationSpeed);
    if (rightArm.current) {
      const reelPull = fishingPhase === "reeling" ? Math.sin(performance.now() * 0.014) * 0.16 : 0;
      rightArm.current.rotation.x = THREE.MathUtils.lerp(rightArm.current.rotation.x, fishing ? -1.05 + reelPull : sportsActive && sportSession.kind === 'basket' ? shooting ? -2 : -.5 : swing, animationSpeed);
    }
    if (leftLeg.current) leftLeg.current.rotation.x = THREE.MathUtils.lerp(leftLeg.current.rotation.x, swing, animationSpeed);
    if (rightLeg.current) rightLeg.current.rotation.x = THREE.MathUtils.lerp(rightLeg.current.rotation.x, shooting && sportSession.kind === 'soccer' ? -.8 : oppositeSwing, animationSpeed);
    if (character.current) {
      const bob = isMoving.current ? Math.abs(Math.sin(walkPhase.current * 2)) * 0.045 : 0;
      character.current.position.y = THREE.MathUtils.lerp(character.current.position.y, -0.5 + bob, animationSpeed);
      character.current.rotation.z = THREE.MathUtils.lerp(
        character.current.rotation.z,
        isMoving.current ? Math.sin(walkPhase.current) * 0.025 : 0,
        animationSpeed,
      );
    }

    useFishing.getState().setNearby(Math.hypot(position.x - FISHING_STAND.x, position.z - FISHING_STAND.z) < 3);
    let nearestSport: 'basket' | 'soccer' | null = null;
    let nearestSportDistance = 3.8;
    for (const kind of ['basket', 'soccer'] as const) {
      const prompt = sportPrompt(kind);
      const distance = Math.hypot(position.x - prompt.x, position.z - prompt.z);
      if (distance < nearestSportDistance) { nearestSportDistance = distance; nearestSport = kind; }
    }
    // Keep the approach spot selected while the player is placed on the court.
    if (!sportsActive) useSports.getState().setNearby(nearestSport);
    let nearestId: string | null = null;
    let nearestDistance = 5.5;
    for (const location of locations) {
      const interactionZ = location.position[2] + (location.kind === "edutorium" ? 7.8 : location.kind === "lakeside" ? 8 : location.kind === "siti-walidah" ? 9.4 : location.kind === "hospital" ? 4.7 : location.kind === "pti-office" ? 3 : location.kind === "medical-center" ? 3 : 0);
      const distance = Math.hypot(position.x - location.position[0], position.z - interactionZ);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestId = location.id;
      }
    }
    if (nearestId !== lastNearby.current) {
      lastNearby.current = nearestId;
      state.setNearbyLocation(nearestId);
    }

    if (sportsActive) {
      const origin = courtOrigin(sportSession.kind!);
      const portrait = size.width / size.height < .82;
      cameraTarget.set(origin.x + (portrait ? 3 : 8), origin.y + (portrait ? 8 : 9), origin.z + (portrait ? 15 : 11));
      lookTarget.set(origin.x, origin.y + 1.2, origin.z - 1.8);
    } else if (fishing) {
      cameraTarget.set(FISHING_STAND.x - 8, FISHING_STAND.y + 10, FISHING_STAND.z + 11);
      lookTarget.copy(FISHING_FLOAT).lerp(FISHING_STAND, .45);
      lookTarget.y += size.width < 600 ? -.5 : 1.5;
      // Leave room for the bottom panel in portrait and the right panel in landscape.
      if (size.height < 500 && size.width > size.height) {
        lookTarget.x += 3;
        lookTarget.z += 2.2;
      }
    } else if (state.cameraMode === "overview") {
      cameraTarget.set(0, 78, 76);
      lookTarget.set(0, -6, 0);
    } else {
      const framingTallLandmark = nearestId === SITI_WALIDAH_ID;
      const narrowViewport = size.width / size.height < 0.82;
      const heightOffset = state.cameraHeight + (narrowViewport ? 3 : 0) + (framingTallLandmark ? 4 : 0);
      const distanceZ = narrowViewport
        ? (framingTallLandmark ? 25 : 21)
        : (framingTallLandmark ? 21 : 17);
      const offsetX = narrowViewport
        ? (framingTallLandmark ? 4 : 2)
        : (framingTallLandmark ? 7 : 5);

      cameraTarget.set(
        position.x + offsetX,
        position.y + heightOffset,
        position.z + distanceZ,
      );
      lookTarget.set(
        position.x,
        position.y + (framingTallLandmark ? 2.8 : 1.3),
        position.z - (narrowViewport ? 2 : 3.5),
      );
    }

    if (!cameraInitialized.current) {
      camera.position.copy(cameraTarget);
      camera.lookAt(lookTarget);
      cameraInitialized.current = true;
    } else {
      camera.position.lerp(cameraTarget, 1 - Math.pow(0.001, delta));
      camera.lookAt(lookTarget);
    }
  });

  return (
    <RigidBody
      ref={body}
      position={[PLAYER_SPAWN.x, PLAYER_SPAWN.y, PLAYER_SPAWN.z]}
      rotation={[0, Math.PI, 0]}
      colliders={false}
      enabledRotations={[false, true, false]}
      linearDamping={8}
      angularDamping={8}
      canSleep={false}
      gravityScale={0}
    >
      <CapsuleCollider args={[0.42, 0.38]} position={[0, 0.12, 0]} />
      <group ref={character} position={[0, -0.5, 0]}>
        <VoxelHero leftArm={leftArm} rightArm={rightArm} leftLeg={leftLeg} rightLeg={rightLeg} />
      </group>
    </RigidBody>
  );
}
