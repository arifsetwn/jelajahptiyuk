import { Html } from "@react-three/drei";
import { playerFeet } from "../crowd/routes";
import { usePhoto } from "../photography/store";
import { useState, useEffect, useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, Quaternion, Vector3 } from "three";
import { useExperience } from "../store/useExperience";
import { VoxelHero } from "../components/VoxelHero";
import { HERO_OFFSET, HERO_SCALE } from "../data/assetMetrics";
import { CENTER } from "../worldGeometry";
import { reactions, connectWorld, useLive, type Peer } from "./live";

export function NameTag({ peer }: { peer?: Peer }) {
  const local = useLive((s) => (peer ? undefined : s.reaction));
  const hidden = usePhoto((s) => s.mode !== "off");
  const overview = useExperience((s) => s.cameraMode === "overview");
  const reaction = peer ? peer.reaction : local;
  if (hidden || overview || (!peer && reaction === undefined)) return null;
  return (
    <Html
      center
      position={[0, 1.28, 0]}
      zIndexRange={[4, 1]}
      style={{ pointerEvents: "none" }}
    >
      <div className="peer-tag">
        {reaction !== undefined && <strong>{reactions[reaction][0]}</strong>}
        {peer?.avatar.name}
        {peer?.afk ? " · AFK" : ""}
      </div>
    </Html>
  );
}
function Visitor({ peer }: { peer: Peer }) {
  const root = useRef<Group>(null),
    body = useRef<Group>(null);
  const leftArm = useRef<Group>(null),
    rightArm = useRef<Group>(null),
    leftLeg = useRef<Group>(null),
    rightLeg = useRef<Group>(null);
  const motion = useMemo(
    () => ({
      target: new Vector3(),
      rotation: new Quaternion(),
      phase: 0,
      swing: 0,
      ready: false,
    }),
    [],
  );
  useFrame(({ clock, camera }, dt) => {
    const p = peer.pose,
      g = root.current;
    if (!g || !p) return;
    motion.target.fromArray(p as number[]);
    motion.rotation.fromArray(p as number[], 3);
    const blend = motion.ready ? 1 - Math.exp(-dt / 0.11) : 1;
    motion.ready = true;
    g.position
      .lerp(motion.target, blend)
      .sub(CENTER)
      .setLength(motion.target.distanceTo(CENTER))
      .add(CENTER);
    g.quaternion.slerp(motion.rotation, blend);
    g.visible = camera.position.distanceToSquared(g.position) < 55 ** 2;
    if (!g.visible) return;
    body.current!.rotation.x +=
      ((peer.afk ? 0.16 : 0) - body.current!.rotation.x) * blend;
    const moving =
      !peer.afk && p[7] && performance.now() - (peer.at ?? 0) < 420;
    if (moving) motion.phase += dt * 12;
    motion.swing +=
      ((moving ? Math.sin(motion.phase) * 0.62 : 0) - motion.swing) *
      Math.min(1, dt * 16);
    leftArm.current!.rotation.x = rightLeg.current!.rotation.x = -motion.swing;
    rightArm.current!.rotation.x = leftLeg.current!.rotation.x = motion.swing;
    body.current!.position.y =
      HERO_OFFSET +
      (moving
        ? Math.abs(motion.swing) * 0.08
        : Math.sin(clock.elapsedTime * 2.4) * 0.009);
  });
  return (
    <group ref={root} visible={false} dispose={null}>
      <NameTag peer={peer} />
      <group ref={body} scale={HERO_SCALE}>
        <VoxelHero
          avatar={peer.avatar}
          leftArm={leftArm}
          rightArm={rightArm}
          leftLeg={leftLeg}
          rightLeg={rightLeg}
        />
      </group>
    </group>
  );
}
export function Multiplayer() {
  const started = useExperience((s) => s.started);
  const peers = useLive((s) => s.peers);
  useEffect(() => {
    if (started) return connectWorld();
  }, [started]);
  const light = useExperience((s) => s.quality === "light");
  const [near, setNear] = useState<string[]>([]);
  useEffect(() => {
    if (!peers.length) {
      setNear([]);
      return;
    }
    function update() {
      const next = peers
        .flatMap(({ pose, id }) => {
          if (!pose) return [];
          const d =
            (pose[0] - playerFeet.x) ** 2 +
            (pose[1] - playerFeet.y) ** 2 +
            (pose[2] - playerFeet.z) ** 2;
          return d < 22 ** 2 ? [{ id, d }] : [];
        })
        .sort((a, b) => a.d - b.d)
        .slice(0, light ? 6 : 12)
        .map((p) => p.id)
        .sort();
      setNear((old) =>
        old.length === next.length && old.every((id, i) => id === next[i])
          ? old
          : next,
      );
    }
    update();
    const timer = setInterval(update, 350);
    return () => clearInterval(timer);
  }, [peers, light]);
  return peers
    .filter((p) => near.includes(p.id))
    .map((peer) => <Visitor key={peer.id} peer={peer} />);
}
