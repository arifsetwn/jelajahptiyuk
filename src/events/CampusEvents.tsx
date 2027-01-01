import { speakers, voices } from "../street/dialogue";
import { live } from "../minimap/live";
import { track, usePhoto } from "../photography/store";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as T from "three";
import { playerFeet, roles } from "../crowd/routes";
import { useExperience } from "../store/useExperience";
import { useFishing } from "../fishing/useFishing";
import { useSports } from "../sports/useSports";
import { worldPoint, worldSurfaceTilt } from "../worldGeometry";
import { bakso, graduate, photoWall } from "./assets";
import { cartPose, cartX, cartObstacles, photoPose, stage } from "./schedule";

// Match Crowd's loader key to reuse the campus GLBs.
const urls = roles.map(
  (id) => import.meta.env.BASE_URL + "models/crowd/" + id + ".glb",
);
const styles = ["visitor", "scarf", "lecturer", "hoodie"] as const;

function bowlSound() {
  let context: AudioContext | undefined,
    source: AudioBufferSourceNode | undefined;
  let pan: StereoPannerNode, gain: GainNode, clip: AudioBuffer | undefined;
  let streetGain: GainNode | undefined;
  let nextCall = 0;
  const unlock = () => {
    if (!window.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      streetGain = context.createGain();
      streetGain.connect(context.destination);
      pan = context.createStereoPanner();
      gain = context.createGain();
      gain.gain.value = 0;
      pan.connect(gain).connect(context.destination);
      const ctx = context;
      fetch(import.meta.env.BASE_URL + "audio/mangkuk-bakso.wav")
        .then((r) => r.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => {
          clip = buffer;
        })
        .catch(() => {});
    }
    if (context.state === "suspended") void context.resume().catch(() => {});
  };
  function silence() {
    source?.stop();
    source = undefined;
  }
  function hidden() {
    if (document.hidden) silence();
  }
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
  document.addEventListener("visibilitychange", hidden);
  return {
    street(enabled: boolean, sinceBowl: number) {
      const ctx = context;
      if (!ctx || !streetGain || ctx.state !== "running") return;
      const train = playerFeet.distanceTo(live.parade),
        bike = playerFeet.distanceTo(live.bread);
      const d = Math.min(train, bike),
        now = ctx.currentTime;
      const audible = enabled && sinceBowl > 2 && d < 15;
      streetGain.gain.setTargetAtTime(
        audible ? 0.12 * (1 - d / 15) ** 2 : 0,
        now,
        0.03,
      );
      if (!audible || now < nextCall) return;
      nextCall = now + 10;
      const bell = train < bike;
      const notes = bell ? [880, 1175] : [523, 659, 784, 659, 880];
      for (const [i, hz] of notes.entries()) {
        const tone = ctx.createOscillator(),
          env = ctx.createGain();
        const t = now + i * (bell ? 0.32 : 0.17),
          duration = bell ? 0.63 : 0.23;
        tone.type = bell ? "sine" : "triangle";
        tone.frequency.value = hz;
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(1, t + 0.012);
        env.gain.exponentialRampToValueAtTime(0.001, t + duration);
        tone.connect(env).connect(streetGain);
        tone.start(t);
        tone.stop(t + duration);
      }
    },
    get ready() {
      return context?.state === "running" && !!clip;
    },
    play() {
      if (!context || context.state !== "running" || !clip) return;
      silence();
      source = context.createBufferSource();
      source.buffer = clip;
      source.connect(pan);
      source.start();
    },
    mix(enabled: boolean, distance: number, direction: number) {
      if (!source || !context) return;
      if (!enabled || distance > 20) {
        silence();
        return;
      }
      gain.gain.setTargetAtTime(
        0.85 * (1 - distance / 20) ** 2,
        context.currentTime,
        0.035,
      );
      pan.pan.value = T.MathUtils.clamp(direction, -1, 1);
    },
    dispose() {
      silence();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      document.removeEventListener("visibilitychange", hidden);
      void context?.close();
    },
  };
}

function setup(parent: T.Group, models: ReturnType<typeof useModels>) {
  const cart = bakso(models[roles.indexOf("vendor")]);
  const wall = photoWall();
  wall.position.copy(worldPoint(...stage));
  wall.rotation.set(...worldSurfaceTilt(...stage));
  const platform = new T.Mesh(
    new T.BoxGeometry(7.84, 0.52, 4.4),
    new T.MeshStandardMaterial({ color: "#b6a48c" }),
  );
  platform.position.set(0, -0.26, 1.78);
  platform.receiveShadow = true;
  wall.add(platform);
  const groups = styles.map((role, i) => {
    const model = graduate(i, models[roles.indexOf(role)]);
    model.updateMatrixWorld(true);
    const parts: T.InstancedMesh[] = [];
    model.traverse((node) => {
      if (!(node instanceof T.Mesh)) return;
      const geo = node.geometry.applyMatrix4(node.matrixWorld);
      const batch = new T.InstancedMesh(geo, node.material, 6);
      batch.frustumCulled = false;
      batch.castShadow = true;
      parts.push(batch);
      wall.add(batch);
    });
    return parts;
  });
  parent.add(cart.root, wall);
  const graduatePoint = new T.Vector3(), vendorPoint = new T.Vector3();
  speakers.set("graduation", { point: graduatePoint, voice: voices.graduate, height: 2.05 });
  speakers.set("bakso", { point: vendorPoint, voice: voices.bakso });
  const sound = bowlSound(),
    pose = new T.Object3D(),
    right = new T.Vector3(),
    relative = new T.Vector3();
  let time = 0,
    photoTime = 12,
    lastRing = -30,
    ringTime = Infinity,
    lastHeard = -30,
    wasAudible = false;
  return {
    tick(camera: T.Camera, dt: number) {
      const state = useExperience.getState();
      const active =
        state.started &&
        !state.mapOpen &&
        !state.helpOpen &&
        !state.activeLocationId &&
        !state.completionOpen &&
        !document.hidden &&
        useFishing.getState().session.phase === "idle" &&
        useSports.getState().session.phase === "idle";
      const delta = active ? Math.min(dt, 0.1) : 0;
      const path = cartPose(time);
      const root = cart.root;
      root.position.copy(worldPoint(cartX, path.z, 0.105));
      root.rotation.set(...worldSurfaceTilt(cartX, path.z));
      root.rotateY(path.yaw);
      root.updateMatrix();
      cartObstacles.forEach((p, i) =>
        p.set(0.33 - i * 0.92, 0, 0).applyMatrix4(root.matrix),
      );
      const ahead = relative
        .copy(playerFeet)
        .sub(root.position)
        .applyQuaternion(pose.quaternion.copy(root.quaternion).invert());
      const blocked =
        ahead.x > 0.3 && ahead.x < 1.7 && Math.abs(ahead.z) < 0.75;
      if (!blocked || path.serving) time += delta;
      const d = playerFeet.distanceTo(root.position);
      root.visible = camera.position.distanceToSquared(root.position) < 40 ** 2;
      const audible =
        active &&
        state.soundEnabled &&
        state.cameraMode === "follow" &&
        sound.ready;
      ringTime += delta;
      if (
        active &&
        d < 15 &&
        ((audible && !wasAudible && time - lastHeard >= 12) ||
          (time - lastRing >= 12 && (path.serving || time - lastRing >= 16)))
      ) {
        lastRing = time;
        ringTime = 0;
        if (audible) {
          sound.play();
          lastHeard = time;
        }
      }
      wasAudible = audible;
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      sound.street(
        active && state.soundEnabled && state.cameraMode === "follow",
        ringTime,
      );
      sound.mix(
        audible,
        d,
        relative.copy(root.position).sub(playerFeet).normalize().dot(right),
      );
      track(
        "vendor",
        root.matrix,
        1.35,
        1.7,
        ringTime < (usePhoto.getState().assist ? 1.7 : 0.9),
        -1.34,
      );
      vendorPoint.set(-1.34, 0, 0).applyMatrix4(root.matrix);
      track("bowl", root.matrix, 0.95, 1.65);
      if (root.visible) cart.update(path.distance, ringTime);
      wall.visible = camera.position.distanceToSquared(wall.position) < 48 ** 2;
      if (!wall.visible) return;
      wall.updateMatrix();
      track("wall", wall.matrix, 2.78, 2.6);
      const light = state.quality === "light";
      if (playerFeet.distanceToSquared(wall.position) < 28 ** 2)
        photoTime += delta;
      for (const parts of groups) for (const part of parts) part.count = 0;
      for (let i = 0; i < (light ? 12 : 24); i++) {
        const p = photoPose(i, light, photoTime);
        if (i === (light ? 9 : 20)) graduatePoint.set(p.x, p.y, p.z).applyMatrix4(wall.matrix);
        track("grad" + i, wall.matrix, p.y + 1.42, 1.7, true, p.x, p.z);
        pose.position.set(p.x, p.y, p.z);
        pose.rotation.set(0, p.yaw, p.lean);
        pose.updateMatrix();
        for (const part of groups[i % 4])
          part.setMatrixAt(part.count++, pose.matrix);
      }
      for (const parts of groups)
        for (const part of parts) part.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      speakers.delete("graduation");
      speakers.delete("bakso");
      sound.dispose();
      const shared = models[roles.indexOf("vendor")].scene
        .children[0] as T.SkinnedMesh;
      for (const group of [cart.root, wall]) {
        group.traverse((node) => {
          if (!(node instanceof T.Mesh)) return;
          if (node instanceof T.InstancedMesh) node.dispose();
          if (node instanceof T.SkinnedMesh) node.skeleton.dispose();
          if (node.geometry !== shared.geometry) node.geometry.dispose();
          node.material.map?.dispose();
          node.material.dispose();
        });
        group.removeFromParent();
      }
      cartObstacles.forEach((p) => p.set(0, 0, 0));
    },
  };
}
function useModels() {
  return useGLTF(urls);
}
export function CampusEvents() {
  const models = useModels();
  const parent = useRef<T.Group>(null);
  const events = useRef<ReturnType<typeof setup> | null>(null);
  useEffect(() => {
    const instance = setup(parent.current!, models);
    events.current = instance;
    return () => {
      events.current = null;
      instance.dispose();
    };
  }, [models[0]]);
  useFrame(({ camera }, dt) => events.current?.tick(camera, dt));
  return (
    <>
      <group ref={parent} />
      <RigidBody
        type="fixed"
        colliders={false}
        position={worldPoint(...stage)}
        rotation={worldSurfaceTilt(...stage)}
      >
        <CuboidCollider position={[0, 0.9, 1.78]} args={[3.92, 1.55, 2.2]} />
      </RigidBody>
    </>
  );
}
