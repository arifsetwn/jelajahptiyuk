import { preview } from "../mystery/rules";
import {NameTag} from "../avatar/Multiplayer";
import { useLive,publish } from "../avatar/live";
import {useAvatar} from "../avatar/profile";
import {boardSpot} from "../menfess/Mading";
import {usePhoto} from "../photography/store";
import {CameraReward} from "../photography/Camera";
import {gameNow} from "../minigames/time";
import {BASKET_OFFSETS} from "../sports/game";
import {live} from "../minimap/live";
import {PlanetPreview} from "./planetSites";
import { PlanetCamera } from "./planetCamera";
import {playerFeet} from "../crowd/routes";
import { LAKE_ROTATION } from "../fishing/geometry";
import { courtRotation } from "../sports/geometry";
import { useFishing } from "../fishing/useFishing";
import {
  FISHING_STAND,
  FISHING_FLOAT,
  FISHING_ROTATION,
  FISHING_BODY,
} from "../fishing/geometry";
import { useSports } from "../sports/useSports";
import { teachingActive, useTeaching } from "../teaching/useTeaching";
import {
  courtOrigin,
  sportBody,
  sportPrompt,
  sportRotation,
} from "../sports/geometry";
import {
  CapsuleCollider,
  RigidBody,
  useBeforePhysicsStep,
  type RapierRigidBody,
} from "@react-three/rapier";
import { screenMovement } from "./followCamera";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { locations } from "../data/locations";
import { campusPreview, useExperience } from "../store/useExperience";
import {
  atHeight,
  surface,
  surfaceFrame,
  CENTER,
  UP,
  WORLD_RADIUS,
} from "../worldGeometry";
import { BODY_HEIGHT, HERO_OFFSET, HERO_SCALE } from "../data/assetMetrics";
import { entrances, roadHeight } from "../data/roadNetwork";
import { useGlobeCamera } from "./useGlobeCamera";
import { VoxelHero } from "./VoxelHero";

const doors = entrances.map(({ id, x, z }) => ({
  id, point: atHeight(surface(x, z), BODY_HEIGHT),
}));
const prompts = (["basket", "soccer"] as const).map(kind => ({
  kind, point: sportPrompt(kind),
}));
const MOVE_SPEED = 4.8;
const SITI_WALIDAH_ID = locations.find(
  (location) => location.kind === "siti-walidah",
)?.id;
const testSpawn = preview === "pocong" ? surface(-24,-11) :
  preview === "kuntilanak" ? surface(-12,26.3) : null;
const startFrame = surfaceFrame(testSpawn ?? surface(0, 42));
if (preview === "kuntilanak") startFrame.multiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.PI/2));
const PLAYER_SPAWN = atHeight(testSpawn ?? surface((Math.random()-.5)*4, 42), BODY_HEIGHT + 0.11);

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
  const scratch = useMemo(() => ({
    normal: new THREE.Vector3(), previous: new THREE.Vector3(),
    direction: new THREE.Vector3(), rotation: new THREE.Quaternion(),
    here: new THREE.Vector3(), aim: new THREE.Vector3(),
  }), []);
  const cameraInitialized = useRef(false);
  const { camera, size, gl } = useThree();
  const focusCampus = useRef(campusPreview);
  const preview=useMemo(()=>new PlanetPreview(),[]);
  const planet = useMemo(() => new PlanetCamera(), []);
  const reduced = useMemo(
    () => window.matchMedia?.("(prefers-reduced-motion: reduce)"),
    [],
  );
  useEffect(() => {
    const canvas = gl?.domElement;
    if (!canvas) return;
    let id: number | undefined,
      x = 0,
      y = 0;
    const down = (e: PointerEvent) => {
      const s = useExperience.getState();
      if (
        s.started ||
        s.flying ||
        s.helpOpen ||
        id !== undefined ||
        e.button !== 0
      )
        return;
      canvas.setPointerCapture(e.pointerId);
      id = e.pointerId;
      x = e.clientX;
      y = e.clientY;
      planet.dragging = true;
      planet.interrupt();
      preview.point(x,y);
    };
    const move = (e: PointerEvent) => {
      const state=useExperience.getState();
      if(state.started||state.flying||state.helpOpen)return;
      if(id===undefined&&e.pointerType==="mouse"){
        preview.point(e.clientX,e.clientY);
        return;
      }
      if (e.pointerId !== id || Math.hypot(e.clientX-x, e.clientY-y) < 3) return;
      preview.clear();
      planet.drag(
        e.clientX - x,
        e.clientY - y,
        Math.min(canvas.clientWidth, canvas.clientHeight),
      );
      x = e.clientX;
      y = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId === id) {
        id = undefined;
        planet.dragging = false;
      }
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("lostpointercapture", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("lostpointercapture", up);
    };
  }, [gl, planet, preview]);

  const globe = useGlobeCamera(gl?.domElement);
  const frame = useRef(startFrame.clone());
  const heading = useRef(Math.PI);
  const cameraTarget = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (teachingActive()) {
        // Like the other mini games, opening the map ends the session.
        if (event.code === "KeyM" && !event.repeat) useExperience.getState().setMapOpen(true);
        return;
      }
      if(useLive.getState().open || useAvatar.getState().editing || usePhoto.getState().mode!=="off" || useExperience.getState().boardOpen)return;
      if (event.code === "Space" && event.target instanceof HTMLButtonElement) return;
      keys.current[event.code] = true;
      if (
        useExperience.getState().started &&
        [
          "KeyW",
          "KeyA",
          "KeyS",
          "KeyD",
          "ArrowUp",
          "ArrowLeft",
          "ArrowDown",
          "ArrowRight",
        ].includes(event.code)
      ) {
        event.preventDefault();
      }
      if ((event.code === "KeyE" || event.code === "Space") && !event.repeat) {
        const state = useExperience.getState();
        if (
          useFishing.getState().session.phase !== "idle" ||
          useSports.getState().session.phase !== "idle"
        )
          return;
        if(state.boardNear && !state.mapOpen && !state.helpOpen && !state.activeLocationId && !state.completionOpen){
          event.preventDefault();
          keys.current = {};
          useExperience.setState({boardOpen:true,moveInput:{x:0,z:0}});
          return;
        }
        const sport = useSports.getState().nearby;
        if (
          state.started &&
          sport &&
          !state.activeLocationId &&
          !state.mapOpen &&
          !state.helpOpen &&
          !state.completionOpen
        ) {
          event.preventDefault();
          keys.current = {};
          state.setMoveInput({ x: 0, z: 0 });
          useSports.getState().start(sport);
          return;
        }
        if (
          state.started &&
          useFishing.getState().nearby &&
          !state.activeLocationId &&
          !state.mapOpen &&
          !state.helpOpen &&
          !state.completionOpen
        ) {
          event.preventDefault();
          keys.current = {};
          state.setMoveInput({ x: 0, z: 0 });
          useFishing.getState().start();
          return;
        }
        if (
          state.nearbyLocationId &&
          !state.activeLocationId &&
          !state.mapOpen &&
          !state.helpOpen
        ) {
          event.preventDefault();
          state.openLocation(state.nearbyLocationId);
        }
      }
      if (event.code === "KeyM" && !event.repeat) {
        const state = useExperience.getState();
        if (state.started && !state.activeLocationId)
          state.setMapOpen(!state.mapOpen);
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      keys.current[event.code] = false;
    };
    const clearKeys = () => {
      keys.current = {};
    };
    // The class overlay swallows keyup events, so drop held keys as it opens.
    const unsubscribe = useTeaching.subscribe((now, before) => {
      if (before.session.phase === "idle" && now.session.phase !== "idle") clearKeys();
    });
    window.addEventListener("blur", clearKeys);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      unsubscribe();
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
    if(usePhoto.getState().mode!=="off"){
 keys.current={};isMoving.current=false;
 rigidBody.setLinvel({x:0,y:0,z:0},true);return;
 }
 const position = rigidBody.translation();
    const sportSession = useSports.getState().session;
    if (
      useFishing.getState().session.phase !== "idle" ||
      (sportSession.phase !== "idle" && sportSession.kind)
    ) {
      if (!wasActivity.current) {
        returnPosition.current = new THREE.Vector3(
          position.x,
          position.y,
          position.z,
        );
        returnRotation.current.copy(rigidBody.rotation());
      }
      wasActivity.current = true;
      keys.current = {};
      isMoving.current = false;
      rigidBody.setTranslation(
        sportSession.kind && sportSession.phase !== "idle"
          ? sportBody(sportSession.kind, sportSession.attempt)
          : FISHING_BODY,
        true,
      );
      rigidBody.setRotation(
        sportSession.kind && sportSession.phase !== "idle"
          ? sportRotation(sportSession.kind)
          : FISHING_ROTATION,
        true,
      );
      rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
      return;
    }
    if (wasActivity.current) {
      cameraInitialized.current = false;
      wasActivity.current = false;
      keys.current = {};
      state.setMoveInput({ x: 0, z: 0 });
      if (returnPosition.current)
        rigidBody.setTranslation(returnPosition.current, true);
      rigidBody.setRotation(returnRotation.current, true);
      rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
      return;
    }
    const paused = useLive.getState().open || useAvatar.getState().editing || state.boardOpen ||
      state.cameraMode === "overview" ||
      !state.started ||
      Boolean(
        state.activeLocationId ||
        state.mapOpen ||
        state.helpOpen ||
        state.completionOpen,
      );

    let x = 0;
    let z = 0;
    if (!paused) {
      x =
        Number(Boolean(keys.current.KeyD || keys.current.ArrowRight)) -
        Number(Boolean(keys.current.KeyA || keys.current.ArrowLeft));
      z =
        Number(Boolean(keys.current.KeyS || keys.current.ArrowDown)) -
        Number(Boolean(keys.current.KeyW || keys.current.ArrowUp));
      x += state.moveInput.x;
      z += state.moveInput.z;
    }

    const length = Math.hypot(x, z);
    isMoving.current = length > 0.08;
    // Reproject the actual post-collision position. Parallel transport avoids
    // a heading flip at either pole and preserves sliding along Rapier walls.
    const normal = scratch.normal.copy(position).sub(CENTER).normalize();
    const previous = scratch.previous.copy(UP).applyQuaternion(frame.current);
    frame.current
      .premultiply(scratch.rotation.setFromUnitVectors(previous, normal))
      .normalize();
    const base = scratch.direction.copy(normal).multiplyScalar(WORLD_RADIUS + BODY_HEIGHT + roadHeight).add(CENTER);
    rigidBody.setTranslation(base, true);
    if (isMoving.current) {
      // Project the rendered camera onto the local surface, even mid-transition.
      const front = scratch.direction.set(0, 0, -1).applyQuaternion(camera.quaternion)
        .applyQuaternion(scratch.rotation.copy(frame.current).invert());
      const yaw = cameraInitialized.current && Math.hypot(front.x, front.z) > 0.001
        ? Math.atan2(-front.x, -front.z) : globe.current.follow.yaw;
      globe.current.follow.stopAutoTurn(yaw);
      ({ x, z } = screenMovement(x, z, yaw));
      heading.current = Math.atan2(x, z);
      // The transported frame already spans the tangent plane.
      const speed = MOVE_SPEED / Math.max(1, length);
      rigidBody.setLinvel(scratch.direction.set(x * speed, 0, z * speed)
        .applyQuaternion(frame.current), true);
    } else rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    rigidBody.setRotation(
      scratch.rotation.setFromAxisAngle(UP, heading.current).premultiply(frame.current),
      true,
    );
  });

  useFrame((_, delta) => {
    const rigidBody = body.current;
    if (!rigidBody) return;
    const state = useExperience.getState();
    const position = rigidBody.translation();
    if(state.started) publish(wasActivity.current && returnPosition.current || position, wasActivity.current ? returnRotation.current : rigidBody.rotation(), isMoving.current);
    playerFeet.set(position.x,position.y,position.z);
    const photo = usePhoto.getState();
    if (character.current)
      character.current.visible = photo.mode === "off" || photo.selfie;
    if (photo.mode !== "off") {
      if (photo.selfie) {
        const poseSpeed = 1 - Math.pow(0.0001, delta);
        const t = gameNow() * 0.0045;
        const wave = photo.pose === "wave";
        const cheer = photo.pose === "cheer";
        if (leftArm.current) {
          leftArm.current.rotation.x = THREE.MathUtils.lerp(
            leftArm.current.rotation.x,
            wave ? -2.35 + Math.sin(t * 1.8) * 0.16 : cheer ? -2.65 + Math.sin(t) * 0.1 : -0.12,
            poseSpeed,
          );
          leftArm.current.rotation.z = THREE.MathUtils.lerp(
            leftArm.current.rotation.z,
            wave ? -0.32 : cheer ? -0.22 : -0.06,
            poseSpeed,
          );
        }
        if (rightArm.current) {
          rightArm.current.rotation.x = THREE.MathUtils.lerp(
            rightArm.current.rotation.x,
            cheer ? -2.65 - Math.sin(t) * 0.1 : wave ? -0.95 : -0.12,
            poseSpeed,
          );
          rightArm.current.rotation.z = THREE.MathUtils.lerp(
            rightArm.current.rotation.z,
            cheer ? 0.22 : wave ? 0.18 : 0.06,
            poseSpeed,
          );
        }
        if (leftLeg.current)
          leftLeg.current.rotation.x = THREE.MathUtils.lerp(leftLeg.current.rotation.x, 0, poseSpeed);
        if (rightLeg.current)
          rightLeg.current.rotation.x = THREE.MathUtils.lerp(rightLeg.current.rotation.x, 0, poseSpeed);
        if (character.current) {
          character.current.position.y = THREE.MathUtils.lerp(
            character.current.position.y,
            HERO_OFFSET + (cheer ? Math.abs(Math.sin(t)) * 0.04 : 0),
            poseSpeed,
          );
          character.current.rotation.z = THREE.MathUtils.lerp(
            character.current.rotation.z,
            wave ? -0.05 : 0,
            poseSpeed,
          );
        }
      }
      return;
    }
    if (leftArm.current) leftArm.current.rotation.z = 0;
    if (rightArm.current) rightArm.current.rotation.z = 0;
    live.facing.set(Math.sin(heading.current),0,Math.cos(heading.current)).applyQuaternion(frame.current);
    camera.getWorldDirection(live.camera);

    const animationSpeed = 1 - Math.pow(0.0001, delta);
    if (isMoving.current) walkPhase.current += delta * 12;
    const swing = isMoving.current ? Math.sin(walkPhase.current) * 0.62 : 0;
    const oppositeSwing = -swing;
    const fishingPhase = useFishing.getState().session.phase;
    const fishing = fishingPhase !== "idle";
    const sportSession = useSports.getState().session;
    const sportsActive = sportSession.phase !== "idle" && sportSession.kind;
    const shooting = sportSession.phase === "shooting";
    const followThrough=shooting?Math.max(0,1-(gameNow()-sportSession.shotStartedAt)/480):0;
    const raising=sportSession.kind==="basket"&&sportSession.phase==="timing";
    if (leftArm.current)
      leftArm.current.rotation.x = THREE.MathUtils.lerp(
        leftArm.current.rotation.x,
        raising?-1.4:followThrough&&sportSession.kind==="basket"?-2.5:oppositeSwing,
        animationSpeed,
      );
    if (rightArm.current) {
      const reelPull =
        fishingPhase === "reeling"
          ? Math.sin(gameNow() * 0.014) * 0.16
          : 0;
      rightArm.current.rotation.x = THREE.MathUtils.lerp(
        rightArm.current.rotation.x,
        fishing
          ? -1.05 + reelPull
          : sportsActive && sportSession.kind === "basket"
            ? raising?-1.4:-.5-2*followThrough
            : swing,
        animationSpeed,
      );
    }
    if (leftLeg.current)
      leftLeg.current.rotation.x = THREE.MathUtils.lerp(
        leftLeg.current.rotation.x,
        swing,
        animationSpeed,
      );
    if (rightLeg.current)
      rightLeg.current.rotation.x = THREE.MathUtils.lerp(
        rightLeg.current.rotation.x,
        shooting && sportSession.kind === "soccer" ? -1.45*followThrough : oppositeSwing,
        animationSpeed,
      );
    if (character.current) {
      const bob = raising?-.08:sportSession.kind==="basket"&&shooting?.16*followThrough:isMoving.current
        ? Math.abs(Math.sin(walkPhase.current * 2)) * 0.045
        : 0;
      character.current.position.y = THREE.MathUtils.lerp(
        character.current.position.y,
        HERO_OFFSET + bob,
        animationSpeed,
      );
      character.current.rotation.z = THREE.MathUtils.lerp(
        character.current.rotation.z,
        isMoving.current ? Math.sin(walkPhase.current) * 0.025 : 0,
        animationSpeed,
      );
    }

    const onCampus = state.cameraMode === "follow";
    const here = scratch.here.copy(position);
    useFishing
      .getState()
      .setNearby(onCampus && here.distanceTo(FISHING_STAND) < 3);
    let nearestSport: "basket" | "soccer" | null = null;
    let nearestSportDistance = 3.8 ** 2;
    for (const {kind, point} of prompts) {
      const distance = here.distanceToSquared(point);
      if (onCampus && distance < nearestSportDistance) {
        nearestSportDistance = distance;
        nearestSport = kind;
      }
    }
    // Keep the approach spot selected while the player is placed on the court.
    if (!sportsActive) useSports.getState().setNearby(nearestSport);
    const boardNear = onCampus && here.distanceTo(boardSpot) < 2.55;
    if (state.boardNear !== boardNear) useExperience.setState({boardNear});
    let nearestId: string | null = null;
    let nearestDistance = 3.8 ** 2;
    if (onCampus) for (const location of doors) {
      const distance = here.distanceToSquared(location.point);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestId = location.id;
      }
    }
    if (nearestId !== lastNearby.current) {
      lastNearby.current = nearestId;
      state.setNearbyLocation(nearestId);
    }

    const view = globe.current;
    const globalView =
      state.cameraMode === "overview" && !sportsActive && !fishing;
    const far = globalView || !state.started ? 5500 : 65;
    // Keep the layered roads separable at globe scale, even on mobile depth buffers.
    const near = !state.started && planet.elapsed < 2.3 ? 4 : 0.1;
    if (camera.far !== far || camera.near !== near) {
      camera.near = near;
      camera.far = far;
      camera.updateProjectionMatrix();
    }
    if (globalView) {
      if (!view.active) {
        view.rotation
          .copy(
            surfaceFrame(
              focusCampus.current ? surface(-20, 11) : surface(0, -56),
            ),
          )
          .multiply(
            new THREE.Quaternion().setFromAxisAngle(
              new THREE.Vector3(1, 0, 0),
              -Math.PI / 2,
            ),
          );
        view.active = true;
        view.zoom = focusCampus.current ? 0.64 : 1;
        focusCampus.current = false;
      }
      const halfAngle = Math.atan(
        Math.tan((22 * Math.PI) / 180) * Math.min(1, size.width / size.height),
      );
      const distance = Math.max(
        WORLD_RADIUS + 13,
        ((WORLD_RADIUS + 14) * view.zoom) / Math.sin(halfAngle),
      );
      camera.position
        .set(0, 0, distance)
        .applyQuaternion(view.rotation)
        .add(CENTER);
      camera.quaternion.copy(view.rotation);
      cameraInitialized.current = false;
      return;
    }
    view.active = false;
    camera.up.copy(UP).applyQuaternion(frame.current);
    if ((sportsActive||fishing)&&camera instanceof THREE.PerspectiveCamera&&camera.view?.enabled)camera.clearViewOffset();
    if (sportsActive) {
      const origin = courtOrigin(sportSession.kind!);
      const portrait = size.width / size.height < 0.82;
      const rotation = courtRotation(sportSession.kind!);
      camera.up.copy(UP).applyQuaternion(rotation);
      const basket=sportSession.kind==="basket";
      const offset=basket?(BASKET_OFFSETS[sportSession.attempt]??0):0;
      const short=size.height<520&&!portrait;
      cameraTarget.set(offset+(portrait?1.85:2.65),basket?3.45:4.45,portrait?10.4:8.5).applyQuaternion(rotation).add(origin);
      lookTarget.set(short?3.6:offset*.27,basket?1.02:-.85,-2.9).applyQuaternion(rotation).add(origin);
    } else if (fishing) {
      camera.up.copy(UP).applyQuaternion(LAKE_ROTATION);
      const short=size.height<520&&size.width>size.height;
      cameraTarget.set(size.width<size.height?-2.35:-3.5,3.6,6.3).applyQuaternion(LAKE_ROTATION).add(FISHING_STAND);
      lookTarget.copy(FISHING_FLOAT).lerp(FISHING_STAND,.31).addScaledVector(camera.up,.84);
      if(short)lookTarget.add(new THREE.Vector3(2.8,0,.5).applyQuaternion(LAKE_ROTATION));
    } else {
      const portrait = size.width / size.height < 0.82;
      const height =
        state.cameraHeight * 0.64 +
        (portrait ? 2 : 0) +
        (nearestId === SITI_WALIDAH_ID ? 3 : 0);
      const orbit = view.follow;
      if (
        state.started &&
        !state.mapOpen &&
        !state.helpOpen &&
        !state.completionOpen
      )
        orbit.update(
          delta,
          isMoving.current,
          view.dragging,
          here,
          frame.current,
          Boolean(state.activeLocationId),
        );
      const radius = (portrait ? 16 : 12) + orbit.framing;
      const dx = Math.sin(orbit.yaw),
        dz = Math.cos(orbit.yaw);
      cameraTarget
        .set(
          dx * radius,
          Math.max(4, height + orbit.lift - 3.5 * orbit.focus + orbit.framing * 0.85),
          dz * radius,
        )
        .applyQuaternion(frame.current)
        .add(position);
      lookTarget
        .set(-3 * dx, orbit.focus, -3 * dz)
        .applyQuaternion(frame.current)
        .add(position);
    }

    if (!state.started) {
      const arrived = planet.update(
        camera as THREE.PerspectiveCamera,
        size.width,
        size.height,
        delta,
        state.flying,
        state.helpOpen,
        !!reduced?.matches,
        cameraTarget,
        lookTarget,
        camera.up,
      );
      if(state.flying||state.helpOpen||!state.assetsLoaded) preview.clear();
      else if(preview.update(camera,size.width,size.height,delta,planet.highlight))planet.interrupt();
      if (arrived) {
        scratch.aim.copy(lookTarget);
        cameraInitialized.current = true;
        state.start();
      }
      return;
    }

    // Filter eye and aim together so physics ticks cannot jerk the camera
    // or bias screen-relative steering when the player strafes.
    const snap = !cameraInitialized.current || reduced?.matches;
    const blend = snap ? 1 : 1 - Math.exp(-10 * delta);
    if (sportsActive || fishing) {
      camera.position.lerp(cameraTarget, snap ? 1 : 1 - Math.pow(0.001, delta));
      scratch.aim.copy(lookTarget);
    } else {
      camera.position.lerp(cameraTarget, blend);
      scratch.aim.lerp(lookTarget, blend);
    }
    camera.lookAt(scratch.aim);
    cameraInitialized.current = true;
  });

  return (
    <RigidBody
      ref={body}
      position={[PLAYER_SPAWN.x, PLAYER_SPAWN.y, PLAYER_SPAWN.z]}
      rotation={[0, Math.PI, 0]}
      colliders={false}
      lockRotations
      ccd
      linearDamping={8}
      angularDamping={8}
      canSleep={false}
      gravityScale={0}
    >
      <NameTag/>
      <CapsuleCollider args={[0.51, 0.34]} />
      <group ref={character} position={[0, HERO_OFFSET, 0]} scale={HERO_SCALE}>
        <CameraReward/>
        <VoxelHero
          leftArm={leftArm}
          rightArm={rightArm}
          leftLeg={leftLeg}
          rightLeg={rightLeg}
        />
      </group>
    </RigidBody>
  );
}
