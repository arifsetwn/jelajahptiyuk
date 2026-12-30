import { dockDrop, floatDrop, groundY } from "../lake";
import { FishModel, fishUrl } from "./FishModel";
import { useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useRef } from "react";
import { Html, Line } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PolyforkModel } from "../components/PolyforkModel";
import { LAKE_ORIGIN, LAKE_ROTATION } from "./geometry";
import { FISH, reelProgress } from "./game";
import { gameNow } from "../minigames/time";
import { useFishing, reel } from "./useFishing";

const rodTip = new THREE.Vector3(-0.3, 3.1 + dockDrop, 5.8);
const fishStart = new THREE.Vector3(0, 0.08 + floatDrop, 4.8);

const fishPosition = new THREE.Vector3();
const lineDirection = new THREE.Vector3();
const lineMiddle = new THREE.Vector3();
const upAxis = new THREE.Vector3(0, 1, 0);

export function FishingSpot({ showLabel = true }: { showLabel?: boolean }) {
  const label = useRef<HTMLDivElement>(null);
  useFrame(({ camera }) => {
    if (label.current)
      label.current.style.display =
        camera.position.distanceTo(LAKE_ORIGIN) < 28 ? "" : "none";
  });
  const phase = useFishing((s) => s.session.phase);
  const fishId = useFishing((s) => s.session.fishId);
  useEffect(() => {
    if (fishId) useGLTF.preload(fishUrl(fishId));
  }, [fishId]);
  const bend = useRef(0),
    last = useRef(gameNow());
  const reelStartedAt = useFishing((s) => s.session.reelStartedAt);
  const bobber = useRef<THREE.Group>(null);
  const caughtFish = useRef<THREE.Group>(null);
  const fishingLine = useRef<THREE.Mesh>(null);
  const rod = useRef<THREE.Group>(null);
  const ripple = useRef<THREE.Mesh>(null);
  const landed = useFishing(
    (s) => s.session.phase === "result" && s.session.result?.caught,
  );
  useFrame(() => {
    const now = gameNow(),
      clock = now / 1000;
    const manual = useFishing.getState().session.manual;
    const pull =
      phase === "reeling"
        ? manual
          ? reel.tension
          : 0.54 + 0.14 * Math.sin(clock * 10)
        : landed
          ? 0.14
          : 0;
    const tension = (bend.current = THREE.MathUtils.damp(
      bend.current,
      pull,
      10,
      Math.max(0, now - last.current) / 1000,
    ));
    last.current = now;
    rodTip.y = 3.1 + dockDrop - tension * 0.68;
    rod.current?.children.forEach((segment, i) => {
      const t = i / 8,
        u = (i + 1) / 8;
      lineDirection.set(
        0.18 / 8,
        1.84 / 8 - 0.68 * tension * (u * u - t * t),
        -1.48 / 8,
      );
      segment.position
        .set(
          -0.48 + 0.18 * t,
          1.26 + dockDrop + 1.84 * t - 0.68 * tension * t * t,
          7.28 - 1.48 * t,
        )
        .addScaledVector(lineDirection, 0.5);
      segment.scale.y = lineDirection.length() + 0.01;
      segment.quaternion.setFromUnitVectors(upAxis, lineDirection.normalize());
    });
    if (bobber.current)
      bobber.current.position.y =
        floatDrop +
        0.15 +
        Math.sin(clock * (phase === "timing" ? 18 : 3)) *
          (phase === "timing" ? 0.12 : 0.025);
    if (
      (phase === "reeling" || landed) &&
      reelStartedAt !== undefined &&
      caughtFish.current &&
      fishingLine.current
    ) {
      const progress = landed
        ? 1
        : manual
          ? reel.progress
          : reelProgress(now - reelStartedAt);
      const lift = THREE.MathUtils.smoothstep(progress, 0.62, 1);
      const fight = Math.sin(Math.PI * progress);
      const swing = Math.sin(clock * 5);
      const x =
        -0.84 * progress +
        0.31 * fight * Math.sin(clock * 8) +
        0.08 * lift * swing;
      const z = 4.8 + 1.38 * progress + 0.09 * fight * Math.cos(clock * 10);
      const water = groundY(x, z) + 0.12;
      fishPosition.set(
        x,
        THREE.MathUtils.lerp(
          water + 0.06 * Math.sin(clock * 14),
          1.95 + dockDrop + 0.04 * Math.sin(clock * 6),
          lift,
        ),
        z,
      );
      if (ripple.current) {
        ripple.current.position.set(x, water + 0.023, z);
        ripple.current.scale.setScalar(
          (0.85 + 0.19 * Math.sin(clock * 11)) * (1 - lift),
        );
      }
      caughtFish.current.position.copy(fishPosition);
      caughtFish.current.rotation.set(
        -0.16 - 1.29 * lift + 0.11 * swing,
        1.12 * lift -
          0.42 +
          0.53 * fight * Math.cos(clock * 8) +
          0.28 * lift * swing,
        0.14 * Math.sin(clock * 9),
        "YXZ",
      );
      lineDirection.subVectors(fishPosition, rodTip);
      lineMiddle.addVectors(rodTip, fishPosition).multiplyScalar(0.5);
      fishingLine.current.position.copy(lineMiddle);
      fishingLine.current.scale.set(1, lineDirection.length(), 1);
      fishingLine.current.quaternion.setFromUnitVectors(
        upAxis,
        lineDirection.normalize(),
      );
    }
  });
  const fish = FISH.find((item) => item.id === fishId);
  return (
    <group position={LAKE_ORIGIN} quaternion={LAKE_ROTATION}>
      {phase === "idle" && (
        <PolyforkModel
          id="propped-fishing-rod-072978"
          position={[-0.95, 0.3 + dockDrop, 8.35]}
          rotation={[0, 0.6, 0]}
        />
      )}
      <mesh visible={phase === "idle"} position={[-1.1, 1.1 + dockDrop, 8.8]}>
        <cylinderGeometry args={[0.045, 0.045, 2, 6]} />
        <meshStandardMaterial color="#765038" />
      </mesh>
      {showLabel && phase === "idle" && (
        <Html
          position={[-1.1, 2.3 + dockDrop, 8.8]}
          center
          distanceFactor={14}
          style={{ pointerEvents: "none" }}
        >
          <div ref={label} className="world-label">
            🎣 Spot mancing
          </div>
        </Html>
      )}
      {phase !== "idle" && (
        <>
          <group ref={rod}>
            {Array.from({ length: 8 }, (_, i) => (
              <mesh key={i}>
                <cylinderGeometry args={[0.022, 0.025, 1, 6]} />
                <meshStandardMaterial color={i % 2 ? "#634129" : "#b36c38"} />
              </mesh>
            ))}
          </group>
          {(phase === "waiting" || phase === "timing") && (
            <>
              <Line
                points={[
                  [-0.3, 3.1 + dockDrop, 5.8],
                  [0, 0.18 + floatDrop, 4.8],
                ]}
                color="#e9eee1"
                lineWidth={1}
              />
              <group ref={bobber} position={[0, 0.15 + floatDrop, 4.8]}>
                <mesh>
                  <sphereGeometry args={[0.12, 8, 6]} />
                  <meshStandardMaterial color="#e96848" />
                </mesh>
                <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry
                    args={[
                      phase === "timing" ? 0.35 : 0.22,
                      phase === "timing" ? 0.4 : 0.25,
                      24,
                    ]}
                  />
                  <meshBasicMaterial
                    color="#e1f4ee"
                    transparent
                    opacity={0.7}
                  />
                </mesh>
              </group>
            </>
          )}
          {(phase === "reeling" || landed) && fish && (
            <>
              {!landed && (
                <mesh ref={ripple} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.29, 0.32, 24]} />
                  <meshBasicMaterial
                    color="#dbfafa"
                    transparent
                    opacity={0.65}
                  />
                </mesh>
              )}
              <mesh ref={fishingLine}>
                <cylinderGeometry args={[0.008, 0.008, 1, 5]} />
                <meshBasicMaterial color="#eef5ec" />
              </mesh>
              <group ref={caughtFish} position={fishStart}>
                <Suspense fallback={null}>
                  <FishModel
                    color={fish.color}
                    id={fish.id}
                    landed={!!landed}
                  />
                </Suspense>
              </group>
            </>
          )}
        </>
      )}
    </group>
  );
}
