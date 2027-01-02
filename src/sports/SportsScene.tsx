import { modelUrl } from "../modelUrl";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as T from "three";
import { PolyforkModel } from "../components/PolyforkModel";
import { Resident } from "../crowd/Crowd";
import { roles } from "../crowd/routes";
import { useExperience } from "../store/useExperience";
import { gameNow } from "../minigames/time";
import { courtOrigin, courtRotation } from "./geometry";
import { useSports } from "./useSports";
import { lanes, charge, targetPower, tolerance } from "./game";
import { laneX, trajectory, contact } from "./flight";
import { actor } from "../events/assets";

const urls = roles.map(
  (id) => modelUrl("crowd/" + id),
);
function Keeper() {
  const models = useGLTF(urls);
  const source = models[roles.indexOf("runner")];
  const keeper = useMemo(() => {
    const rig = actor(source, "Idle");
    const geo = (rig.mesh.geometry = rig.mesh.geometry.clone());
    const { color, position } = geo.attributes;
    const shirt = new T.Color("#ffb920"),
      shorts = new T.Color("#173659");
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      if (y < 0.51 || y > 1.35) continue;
      const c = y < 0.82 ? shorts : shirt;
      color.setXYZ(i, c.r, c.g, c.b);
    }
    for (const side of ["Left", "Right"]) {
      const glove = new T.Mesh(
        new T.SphereGeometry(0.087, 9, 7),
        new T.MeshStandardMaterial({ color: "#fff5d1" }),
      );
      glove.name = "glove";
      rig.mesh.skeleton.getBoneByName(side + "Hand")!.add(glove);
    }
    return rig;
  }, [source]);
  useEffect(
    () => () => {
      keeper.mixer.stopAllAction();
      keeper.mesh.skeleton.dispose();
      keeper.mesh.geometry.dispose();
      (keeper.mesh.material as T.Material).dispose();
      keeper.scene.traverse((n) => {
        if (n.name === "glove" && n instanceof T.Mesh) {
          n.geometry.dispose();
          n.material.dispose();
        }
      });
    },
    [keeper],
  );
  const ref = useRef<T.Group>(null);
  useFrame(() => {
    const s = useSports.getState().session;
    const now = gameNow(),
      dir = laneX(s.keeper);
    const lunge =
      s.phase === "shooting"
        ? Math.sin(
            Math.PI *
              Math.min(
                1,
                Math.max(0, ((now - s.shotStartedAt) / 900 - 0.36) / 0.7),
              ),
          )
        : 0;
    const lean = T.MathUtils.clamp((now - s.meterStartedAt - 250) / 450, 0, 1);
    const obj = ref.current!;
    obj.position.set(
      dir * (0.31 * lean + 0.48 * lunge),
      0.11 + Math.abs(dir) * 0.19 * lunge,
      -4.86,
    );
    obj.rotation.z = -dir * (0.1 * lean + 0.65 * lunge);
    keeper.mixer.setTime(now / 1000);
    for (const side of [-1, 1])
      keeper.arm(side === 1 ? "Left" : "Right", [
        side * (0.48 - 0.28 * lunge),
        1.05 + 0.2 * lunge,
        0.29,
      ]);
  });
  return (
    <group ref={ref} scale={0.68}>
      <primitive object={keeper.scene} />
    </group>
  );
}
export function Basketball() {
  return (
    <group>
      <mesh castShadow>
        <sphereGeometry args={[0.152, 24, 16]} />
        <meshStandardMaterial color="#ec6d23" roughness={0.87} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          rotation={[i === 3 ? Math.PI / 2 : 0, (i * Math.PI) / 3, 0]}
        >
          <torusGeometry args={[0.152, 0.005, 4, 32]} />
          <meshStandardMaterial color="#46231b" />
        </mesh>
      ))}
    </group>
  );
}
function Match({ basket }: { basket: boolean }) {
  const ball = useRef<T.Group>(null),
    guide = useRef<T.Group>(null),
    crowd = useRef<T.Group>(null);
  const detail = useExperience((s) => s.quality === "detail");
  const lane = useSports((s) => s.session.lane);
  const aiming = useSports((s) => s.session.phase === "aiming");
  const kind = basket ? "basket" : "soccer";
  useFrame(() => {
    const s = useSports.getState().session,
      now = gameNow();
    const t =
      s.phase === "shooting"
        ? Math.min(1, (now - s.shotStartedAt) / (basket ? 1200 : 900))
        : 0;
    const b = ball.current!;
    b.visible = !["summary", "feedback"].includes(s.phase);
    const [x, y, z] = trajectory(basket, s.attempt, s.outcome, t);
    b.position.set(x, y, z);
    b.rotation.x = -t * 12;
    if (guide.current) {
      const power = charge(now - s.meterStartedAt),
        target = targetPower(s.attempt);
      guide.current.visible = s.phase === "timing" || s.phase === "ready";
      guide.current.children.forEach((dot, i) => {
        const f = (i + 1) / 13;
        const [a, h, d] = trajectory(
          true,
          s.attempt,
          null,
          0.12 + f * (contact - 0.12),
        );
        const error = s.phase === "timing" ? power - target : 0;
        dot.position.set(a, h + error * f * 2, d - error * f * 3);
        ((dot as T.Mesh).material as T.MeshBasicMaterial).color.set(
          Math.abs(error) < tolerance(s.assist) ? "#ffdd50" : "#ffffff",
        );
      });
    }
    if (crowd.current)
      crowd.current.position.y =
        s.outcome?.scored && s.phase === "feedback"
          ? 0.15 * Math.abs(Math.sin(now * 0.012))
          : 0;
  });
  return (
    <group position={courtOrigin(kind)} quaternion={courtRotation(kind)}>
      <group ref={ball}>
        {basket ? (
          <Basketball />
        ) : (
          <PolyforkModel id="match-ball-0e675d" position={[0, -0.11, 0]} />
        )}
      </group>
      {basket ? (
        <group ref={guide}>
          {Array.from({ length: 12 }, (_, i) => (
            <mesh key={i}>
              <sphereGeometry args={[0.04, 7, 5]} />
              <meshBasicMaterial />
            </mesh>
          ))}
        </group>
      ) : (
        <>
          <Keeper />
          {aiming &&
            lanes.map((l) => (
              <mesh key={l} position={[laneX(l), 0.72, -5.1]}>
                <ringGeometry args={[0.152, lane === l ? 0.218 : 0.17, 32]} />
                <meshBasicMaterial color={lane === l ? "#ffdc4a" : "#ffffff"} />
              </mesh>
            ))}
        </>
      )}
      {detail && (
        <group ref={crowd}>
          {[-1, 1].map((s) => (
            <group key={s} position={[4.58 * s, -0.38, -1]}>
              <Resident
                role={s === 1 ? "student" : "scarf"}
                pose="Idle"
                yaw={-s * 1.57}
              />
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
export function SportsScene() {
  const kind = useSports((s) => s.session.kind);
  return kind ? <Match key={kind} basket={kind === "basket"} /> : null;
}
