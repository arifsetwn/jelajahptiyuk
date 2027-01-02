import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { getLocation } from "../data/locations";
import { playerFeet } from "../crowd/routes";
import { cartObstacles } from "../events/schedule";
import { useFishing } from "../fishing/useFishing";
import { live } from "../minimap/live";
import { doors, metres, route, snap } from "../minimap/network";
import { usePhoto } from "../photography/store";
import { useSports } from "../sports/useSports";
import { useExperience } from "../store/useExperience";
import {
  CENTER,
  atHeight,
  surface,
  surfaceFrame,
} from "../worldGeometry";
import {
  GATE_ROBOT_SPOT,
  TOUR_STOPS,
  currentTourStop,
  useTour,
} from "./store";

const GATE_NORMAL = surface(GATE_ROBOT_SPOT.x, GATE_ROBOT_SPOT.z);
const HOVER_HEIGHT = 1.2;
const CRUISE_SPEED = 3.5; // comfortable walking guide speed (m/s)
// Hysteresis prevents rapid start/stop glitching around the threshold
const WAIT_START_DISTANCE = 8.2;
const WAIT_RESUME_DISTANCE = 5.4;
const ARRIVAL_TRIGGER_DISTANCE = 2.2;

export interface AvoidanceResult {
  hoverHeight: number;
  lateralOffset: THREE.Vector3;
}

export function computeObstacleAvoidance(
  robotWorld: THREE.Vector3,
  up: THREE.Vector3,
  largeVehicles: readonly THREE.Vector3[],
  smallVehicles: readonly THREE.Vector3[],
  carts: readonly THREE.Vector3[],
  playerPos: THREE.Vector3,
  outOffset = new THREE.Vector3(),
): AvoidanceResult {
  outOffset.set(0, 0, 0);
  const diff = new THREE.Vector3();

  const applyObstacle = (
    obs: THREE.Vector3,
    radius: number,
    pushScale: number,
  ) => {
    if (obs.lengthSq() < 1e-4) return;
    diff.subVectors(robotWorld, obs).projectOnPlane(up);
    const dist = diff.length();
    if (dist >= radius) return;
    const factor = 1 - dist / radius;
    if (dist > 1e-4) {
      diff.multiplyScalar((factor * pushScale) / dist);
      outOffset.add(diff);
    }
  };

  // Horizontal-only left/right avoidance (never jumps/flies up into the sky)
  for (const v of largeVehicles) applyObstacle(v, 5.2, 3.2);
  for (const v of smallVehicles) applyObstacle(v, 3.4, 2.2);
  for (const c of carts) applyObstacle(c, 2.4, 1.5);
  applyObstacle(playerPos, 1.45, 0.95);

  if (outOffset.length() > 3.2) outOffset.setLength(3.2);

  return { hoverHeight: HOVER_HEIGHT, lateralOffset: outOffset };
}

export function TourRobot() {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const thrusterRef = useRef<THREE.Mesh>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);

  const phase = useTour((s) => s.phase);
  const stopIndex = useTour((s) => s.stopIndex);
  const lastVisitedId = useTour((s) => s.lastVisitedId);
  const arrived = useTour((s) => s.arrived);
  const waitingForPlayer = useTour((s) => s.waitingForPlayer);
  const { startTour, dismissPrompt, beginGuiding } = useTour.getState();

  const started = useExperience((s) => s.started);
  const allVisited = useExperience(
    (s) => s.visitedLocationIds.length >= TOUR_STOPS.length,
  );
  const overview = useExperience((s) => s.cameraMode === "overview");
  const photoMode = usePhoto((s) => s.mode !== "off");
  const fishingActive = useFishing((s) => s.session.phase !== "idle");
  const sportsActive = useSports((s) => s.session.phase !== "idle");
  const showBubble =
    started &&
    !overview &&
    !photoMode &&
    !fishingActive &&
    !sportsActive &&
    phase !== "explaining";

  const nav = useMemo(
    () => ({
      posNormal: GATE_NORMAL.clone(),
      yaw: 0,
      hover: HOVER_HEIGHT,
      sidestep: new THREE.Vector3(),
      avoidScratch: new THREE.Vector3(),
      waiting: false,
      returning: false,
      path: [] as THREE.Vector3[],
      pathStopId: "",
      waypointIdx: 0,
      worldPos: new THREE.Vector3(),
      targetDir: new THREE.Vector3(),
      localDir: new THREE.Vector3(),
      invFrame: new THREE.Quaternion(),
      frame: new THREE.Quaternion(),
    }),
    [],
  );

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const exp = useExperience.getState();
    const tour = useTour.getState();

    // Advance automatically when player closes the location info modal
    if (tour.phase === "explaining" && !exp.activeLocationId) {
      tour.advanceAfterInfo();
    }

    const playerNormal = playerFeet.clone().sub(CENTER).normalize();
    const distToPlayer = metres(nav.posNormal, playerNormal);

    // 1. Idle / Done: return neatly to Gerbang UMS along the A* road network facing forward
    if (tour.phase === "idle" || tour.phase === "done") {
      nav.waiting = false;
      const dGate = metres(nav.posNormal, GATE_NORMAL);
      if (dGate > 0.35) {
        if (nav.pathStopId !== "__GATE__") {
          const homeRoute = route(snap(nav.posNormal), snap(GATE_NORMAL));
          nav.path = [...homeRoute, GATE_NORMAL.clone()];
          nav.pathStopId = "__GATE__";
          nav.waypointIdx = 0;
        }
        nav.returning = true;
        let remaining = 4.2 * dt;
        while (remaining > 0 && nav.waypointIdx < nav.path.length) {
          const target = nav.path[nav.waypointIdx];
          const seg = metres(nav.posNormal, target);
          if (seg <= remaining) {
            nav.posNormal.copy(target);
            remaining -= seg;
            nav.waypointIdx++;
          } else {
            nav.posNormal.lerp(target, remaining / seg).normalize();
            remaining = 0;
          }
        }
      } else {
        nav.posNormal.copy(GATE_NORMAL);
        nav.returning = false;
        nav.path = [];
        nav.pathStopId = "";
        nav.waypointIdx = 0;
      }

      if (
        tour.phase === "idle" &&
        !nav.returning &&
        !tour.promptedAtGate &&
        exp.started &&
        !exp.flying &&
        !exp.mapOpen &&
        !exp.helpOpen &&
        !exp.activeLocationId &&
        exp.cameraMode === "follow" &&
        usePhoto.getState().mode === "off" &&
        useFishing.getState().session.phase === "idle" &&
        useSports.getState().session.phase === "idle" &&
        distToPlayer < 4.2
      ) {
        tour.openPrompt();
      }
    } else {
      nav.returning = false;
    }

    // 1b. Summoning: fly along A* roads to meet the player first before greeting & guiding!
    if (tour.phase === "summoning") {
      nav.waiting = false;
      if (distToPlayer < 4.5) {
        nav.path = [];
        nav.pathStopId = "";
        nav.waypointIdx = 0;
        tour.startTour();
      } else {
        const playerNode = snap(playerNormal);
        const targetKey = `__PLAYER__:${Math.round(playerNode.x * 100)},${Math.round(playerNode.z * 100)}`;
        if (nav.pathStopId !== targetKey) {
          nav.path = [...route(snap(nav.posNormal), playerNode), playerNormal.clone()];
          nav.pathStopId = targetKey;
          nav.waypointIdx = 0;
        }
        let remaining = 6.2 * dt;
        while (remaining > 0 && nav.waypointIdx < nav.path.length) {
          const target = nav.path[nav.waypointIdx];
          const seg = metres(nav.posNormal, target);
          if (seg <= remaining) {
            nav.posNormal.copy(target);
            remaining -= seg;
            nav.waypointIdx++;
          } else {
            nav.posNormal.lerp(target, remaining / seg).normalize();
            remaining = 0;
          }
        }
      }
    }

    // 2. Guiding along A* road network with smooth pacing & hysteresis
    if (tour.phase === "guiding") {
      const stopId = TOUR_STOPS[tour.stopIndex];
      const goal = stopId ? doors.get(stopId) : undefined;
      if (stopId && goal) {
        if (nav.pathStopId !== stopId) {
          nav.path = route(snap(nav.posNormal), goal);
          nav.pathStopId = stopId;
          nav.waypointIdx = 0;
          nav.waiting = false;
        }

        const atGoal =
          nav.waypointIdx >= nav.path.length ||
          metres(nav.posNormal, goal) < 0.75;

        if (!atGoal) {
          if (nav.waiting) {
            if (distToPlayer <= WAIT_RESUME_DISTANCE) nav.waiting = false;
          } else if (distToPlayer >= WAIT_START_DISTANCE) {
            nav.waiting = true;
          }
          tour.setRobotStatus(false, nav.waiting);

          if (!nav.waiting) {
            let remaining = CRUISE_SPEED * dt;
            while (remaining > 0 && nav.waypointIdx < nav.path.length) {
              const target = nav.path[nav.waypointIdx];
              const seg = metres(nav.posNormal, target);
              if (seg <= remaining) {
                nav.posNormal.copy(target);
                remaining -= seg;
                nav.waypointIdx++;
              } else {
                const t = remaining / seg;
                nav.posNormal.lerp(target, t).normalize();
                remaining = 0;
              }
            }
          }
        } else {
          nav.waiting = false;
          tour.setRobotStatus(true, false);
          if (
            distToPlayer < ARRIVAL_TRIGGER_DISTANCE &&
            !exp.activeLocationId &&
            !exp.mapOpen &&
            !exp.helpOpen
          ) {
            tour.triggerStopInfo();
          }
        }
      }
    }

    // 3. Position & orient 3D robot smoothly on the curved globe with obstacle avoidance
    const root = rootRef.current;
    if (!root) return;
    const t = clock.elapsedTime;
    const bob = Math.sin(t * 2.8) * 0.08;
    nav.worldPos.copy(atHeight(nav.posNormal, HOVER_HEIGHT));

    const { hoverHeight, lateralOffset } = computeObstacleAvoidance(
      nav.worldPos,
      nav.posNormal,
      [live.bus, live.blueBus, live.train, live.parade],
      [live.car, live.motor, live.becak, live.bread],
      cartObstacles,
      playerFeet,
      nav.avoidScratch,
    );
    const smoothAvoid = 1 - Math.exp(-8 * dt);
    nav.hover = THREE.MathUtils.lerp(nav.hover, hoverHeight, smoothAvoid);
    nav.sidestep.lerp(lateralOffset, smoothAvoid);

    nav.worldPos
      .copy(atHeight(nav.posNormal, nav.hover + bob))
      .add(nav.sidestep);
    nav.frame.copy(surfaceFrame(nav.posNormal));
    root.position.copy(nav.worldPos);
    root.quaternion.copy(nav.frame);

    const moving =
      (tour.phase === "guiding" && !tour.arrived && !nav.waiting) ||
      tour.phase === "summoning" ||
      nav.returning;
    const lookTarget =
      moving && nav.waypointIdx < nav.path.length
        ? nav.path[nav.waypointIdx]
        : playerNormal;

    nav.invFrame.copy(nav.frame).invert();
    nav.targetDir
      .subVectors(lookTarget, nav.posNormal)
      .projectOnPlane(nav.posNormal);
    if (nav.targetDir.lengthSq() > 1e-6) {
      nav.localDir.copy(nav.targetDir).normalize().applyQuaternion(nav.invFrame);
      const desiredYaw = Math.atan2(nav.localDir.x, nav.localDir.z);
      let deltaYaw = desiredYaw - nav.yaw;
      while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
      while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
      nav.yaw += deltaYaw * (1 - Math.exp(-6 * dt));
    }

    if (bodyRef.current) {
      bodyRef.current.rotation.y = nav.yaw;
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(
        bodyRef.current.rotation.x,
        moving ? 0.14 : 0,
        1 - Math.exp(-6 * dt),
      );
    }

    const waving =
      !nav.returning &&
      tour.phase !== "summoning" &&
      (tour.phase === "idle" ||
        tour.phase === "prompt" ||
        tour.phase === "intro" ||
        tour.phase === "celebrating" ||
        tour.arrived ||
        nav.waiting);
    if (rightArmRef.current) {
      const targetArm = waving
        ? -2.15 + Math.sin(t * 6.5) * 0.3
        : -0.22 + Math.sin(t * 2.5) * 0.06;
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(
        rightArmRef.current.rotation.z,
        targetArm,
        1 - Math.exp(-10 * dt),
      );
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.z = 0.22 - Math.sin(t * 2.5) * 0.06;
    }
    if (thrusterRef.current) {
      const pulse = 0.9 + Math.sin(t * 10) * 0.1;
      thrusterRef.current.scale.set(pulse, 1, pulse);
    }

    if (bubbleRef.current) {
      const maxDist =
        tour.phase === "idle" ? 5.8 : tour.phase === "prompt" ? 8.5 : 22;
      const visible = !nav.returning && distToPlayer < maxDist;
      bubbleRef.current.style.display = visible ? "" : "none";
    }
  });

  const stop = currentTourStop(stopIndex);
  const lastStop = getLocation(lastVisitedId);

  return (
    <group ref={rootRef} name="RoboPTI_TourGuide">
      <group ref={bodyRef}>
        <mesh position={[0, 0, 0]} castShadow>
          <boxGeometry args={[0.62, 0.56, 0.5]} />
          <meshStandardMaterial color="#f4f7ff" roughness={0.35} metalness={0.12} />
        </mesh>

        <mesh position={[0, -0.02, 0.26]}>
          <boxGeometry args={[0.42, 0.24, 0.04]} />
          <meshStandardMaterial color="#1d4db7" roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.17, 0.255]}>
          <boxGeometry args={[0.52, 0.08, 0.04]} />
          <meshStandardMaterial color="#ffda41" roughness={0.3} />
        </mesh>

        <mesh position={[0, 0.52, 0]} castShadow>
          <boxGeometry args={[0.72, 0.46, 0.56]} />
          <meshStandardMaterial color="#1d4db7" roughness={0.32} metalness={0.15} />
        </mesh>

        <mesh position={[0, 0.52, 0.285]}>
          <boxGeometry args={[0.56, 0.3, 0.03]} />
          <meshStandardMaterial color="#0b1526" roughness={0.15} metalness={0.4} />
        </mesh>

        {[-0.13, 0.13].map((x) => (
          <mesh key={x} position={[x, 0.54, 0.305]}>
            <boxGeometry args={[0.11, 0.11, 0.02]} />
            <meshStandardMaterial
              color="#7cf7ff"
              emissive="#4ee8ff"
              emissiveIntensity={1.6}
            />
          </mesh>
        ))}

        <mesh position={[0, 0.43, 0.305]}>
          <boxGeometry args={[0.14, 0.035, 0.02]} />
          <meshStandardMaterial
            color="#ffda41"
            emissive="#ffda41"
            emissiveIntensity={1.1}
          />
        </mesh>

        <mesh position={[0, 0.85, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.22, 8]} />
          <meshStandardMaterial color="#9aa8c4" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.99, 0]}>
          <sphereGeometry args={[0.075, 10, 8]} />
          <meshStandardMaterial
            color="#ffda41"
            emissive="#ffca28"
            emissiveIntensity={1.4}
          />
        </mesh>

        <mesh ref={leftArmRef} position={[-0.42, 0.04, 0]} castShadow>
          <boxGeometry args={[0.16, 0.36, 0.16]} />
          <meshStandardMaterial color="#ffda41" roughness={0.35} />
        </mesh>
        <mesh ref={rightArmRef} position={[0.42, 0.04, 0]} castShadow>
          <boxGeometry args={[0.16, 0.36, 0.16]} />
          <meshStandardMaterial color="#ffda41" roughness={0.35} />
        </mesh>

        <mesh ref={thrusterRef} position={[0, -0.38, 0]}>
          <cylinderGeometry args={[0.24, 0.14, 0.14, 12]} />
          <meshStandardMaterial
            color="#6ef2ff"
            emissive="#3adfff"
            emissiveIntensity={1.5}
          />
        </mesh>
      </group>

      {showBubble && (
        <Html
          center
          distanceFactor={phase === "prompt" || phase === "intro" ? 10 : 12}
          position={[0, phase === "prompt" || phase === "intro" ? 1.75 : 1.38, 0]}
          style={{
            pointerEvents:
              phase === "prompt" || phase === "intro" ? "auto" : "none",
          }}
        >
          {phase === "prompt" ? (
            <div ref={bubbleRef} className="tour-speech-bubble tour-speech-intro">
              <p>
                {allVisited ? (
                  <>
                    <strong>Wah, semua 15 stempel sudah lengkap!</strong> Mau
                    keliling santai lagi bareng RoboPTI?
                  </>
                ) : (
                  <>
                    <strong>Hai! Aku RoboPTI</strong> — mau eksplorasi sendiri
                    atau mau aku pandu keliling kampus?
                  </>
                )}
              </p>
              <div className="tour-speech-actions">
                <button
                  type="button"
                  className="tour-speech-cta"
                  onClick={startTour}
                >
                  {allVisited ? "Keliling Lagi" : "Ikuti Tur"}
                </button>
                <button
                  type="button"
                  className="tour-speech-secondary"
                  onClick={dismissPrompt}
                >
                  Sendiri aja
                </button>
              </div>
            </div>
          ) : phase === "intro" && stop ? (
            <div ref={bubbleRef} className="tour-speech-bubble tour-speech-intro">
              <p>
                {allVisited ? (
                  <>
                    <strong>Siap, Ahli UMS!</strong> Yuk jalan-jalan santai lagi
                    ikuti aku ke <strong>{stop.mapLabel}</strong>!
                  </>
                ) : (
                  <>
                    <strong>Asyik!</strong> Ikuti aku &amp; garis oranye ke{" "}
                    <strong>{stop.mapLabel}</strong> ya — nanti aku jelaskan
                    infonya dan kamu langsung dapat stempel!
                  </>
                )}
              </p>
              <button
                type="button"
                className="tour-speech-cta"
                onClick={beginGuiding}
              >
                Yuk jalan! →
              </button>
            </div>
          ) : (
            <div ref={bubbleRef} className="tour-speech-bubble" style={{ display: "none" }}>
              {phase === "idle"
                ? "Hai! Aku RoboPTI"
                : phase === "summoning"
                  ? "Sebentar, aku ke sana!"
                  : phase === "celebrating"
                    ? allVisited
                      ? `Seru di ${lastStop?.mapLabel ?? "lokasi"}! ✨ Lanjut ke ${stop?.mapLabel ?? "tujuan"} ya!`
                      : `Stempel ${lastStop?.mapLabel ?? "lokasi"} aman! ✨ Lanjut ke ${stop?.mapLabel ?? "tujuan"} ya!`
                    : phase === "guiding"
                      ? arrived
                        ? `Sampai di ${stop?.mapLabel ?? "tujuan"}! Dekati aku ya`
                        : waitingForPlayer
                          ? `Sini, ikuti aku ke ${stop?.mapLabel ?? "tujuan"}!`
                          : `Menuju ${stop?.mapLabel ?? "tujuan"}...`
                      : "Tur selesai! Keren!"}
            </div>
          )}
        </Html>
      )}
    </group>
  );
}
