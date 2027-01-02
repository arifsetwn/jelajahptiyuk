import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as T from "three";
import { PolyforkModel } from "../components/PolyforkModel";
import { VoxelHero } from "../components/VoxelHero";
import { actor, kit } from "../events/assets";
import { deskTop, seatOrigin, seatTop, seatZ, seatedScale } from "./seating";
import { emptyHands, wristPose } from "./hands";
import { modelUrl } from "../modelUrl";
import { useExperience } from "../store/useExperience";
import { Built } from "../street/Market";
import { moodsAfter } from "./game";
import type { Mood } from "./scenarios";
import { useTeaching } from "./useTeaching";

// Urutan kursi sama dengan `students` di scenarios.ts.
const seats = [
  { model: "pupil", x: -2.15, z: 0 },
  { model: "scarf", x: -0.4, z: 0 },
  { model: "hoodie", x: 1.35, z: 0 },
  { model: "scarf", x: -1.25, z: -2 },
  { model: "student", x: 0.5, z: -2 },
  { model: "scarf", x: 2.25, z: -2 },
] as const;
const tints = ["#ffffff", "#ffffff", "#ffffff", "#d9eafa", "#ffffff", "#f8d9cf"];
const emoji: Record<Mood, string> = {
  tenang: "", ngobrol: "💬", bosan: "🥱", bingung: "🤔",
  paham: "💡", senang: "😊", tanya: "✋", cemas: "😟",
};
const calmMoods: readonly Mood[] = ["tenang", "tenang", "tenang", "tenang", "tenang", "tenang"];

function bubble(symbol: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#fffcf5";
    ctx.strokeStyle = "#143263";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(64, 64, 57, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = "66px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(symbol, 64, 70);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function Student({ seat, index, mood }: { seat: (typeof seats)[number]; index: number; mood: Mood }) {
  const source = useGLTF(modelUrl("crowd/" + seat.model));
  const sprite = useRef<T.Sprite>(null);
  const shownAt = useRef(0);
  const rig = useMemo(() => {
    const person = actor(source, "sitting");
    const scale = seatedScale(seat.model);
    person.scene.position.set(0, seatOrigin, seatZ);
    person.scene.scale.setScalar(scale);
    const clip = source.animations.find((a) => a.name === "sitting-talking");
    const talk = clip ? person.mixer.clipAction(clip).play() : null;
    talk?.setEffectiveWeight(0);
    (person.mesh.material as T.MeshStandardMaterial).color.set(tints[index]);
    const bones = ["Head", "Spine1", "RightArm", "RightForeArm", "LeftArm", "LeftForeArm", "LeftHand", "RightHand"].map(
      (name) => person.mesh.skeleton.getBoneByName(name)!,
    );
    const bare = seat.model === "hoodie" ? emptyHands(person.mesh) : null;
    if (bare) person.mesh.geometry = bare;
    const left = wristPose(bones[6], false);
    const right = wristPose(bones[7], true);
    return { ...person, bare, left, right, scale, talk, bones, pose: bones.map((b) => b.quaternion.clone()), raise: 0, nod: 0, tilt: 0 };
  }, [source, index, seat.model]);
  useEffect(
    () => () => {
      rig.mixer.stopAllAction();
      rig.mixer.uncacheRoot(rig.scene);
      rig.bare?.dispose();
      rig.mesh.skeleton.dispose();
      (rig.mesh.material as T.Material).dispose();
    },
    [rig],
  );
  const map = useMemo(() => (emoji[mood] ? bubble(emoji[mood]) : null), [mood]);
  useEffect(() => {
    shownAt.current = 0;
    return () => map?.dispose();
  }, [map]);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const ease = 1 - Math.exp(-7 * dt);
    const time = clock.elapsedTime + index * 1.7;
    // Pulihkan pose klip sebelum menambah gerakan, supaya perubahan tidak menumpuk.
    rig.bones.forEach((b, i) => b.quaternion.copy(rig.pose[i]));
    if (rig.talk) {
      const w = T.MathUtils.lerp(rig.talk.getEffectiveWeight(), mood === "ngobrol" ? 1 : 0, ease);
      rig.talk.setEffectiveWeight(w);
      rig.action.setEffectiveWeight(1 - w);
    }
    rig.mixer.update(dt);
    rig.bones.forEach((b, i) => rig.pose[i].copy(b.quaternion));
    const nod =
      mood === "bosan" ? 0.42 + Math.sin(time * 1.1) * 0.1
      : mood === "cemas" ? 0.32
      : mood === "paham" || mood === "senang" ? Math.sin(time * 4) * 0.07 - 0.03
      : 0;
    rig.nod = T.MathUtils.lerp(rig.nod, nod, ease);
    rig.tilt = T.MathUtils.lerp(
      rig.tilt,
      mood === "bingung" ? 0.24 : mood === "ngobrol" ? (index % 2 ? 0.1 : -0.1) : 0,
      ease,
    );
    rig.raise = T.MathUtils.lerp(rig.raise, mood === "tanya" ? 1 : 0, ease);
    const [head, spine] = rig.bones;
    head.rotateX(rig.nod);
    head.rotateZ(rig.tilt);
    if (mood === "bosan") spine.rotateX(0.08);
    // arm() expects model-local coordinates, while the desk is in room units.
    const wrist = (deskTop + 0.045 - seatOrigin) / rig.scale;
    const reach = (0.36 - seatZ) / rig.scale;
    rig.arm("Left", [0.18 / rig.scale, wrist, reach]);
    rig.arm("Right", [
      T.MathUtils.lerp(-0.13, -0.31, rig.raise) / rig.scale,
      T.MathUtils.lerp(wrist, 1.04, rig.raise),
      T.MathUtils.lerp(reach, 0.17, rig.raise) + Math.sin(Math.PI * rig.raise) * 0.08,
    ]);
    rig.left(0);
    rig.right(rig.raise);
    if (sprite.current) {
      shownAt.current += dt;
      const t = Math.min(1, shownAt.current / 0.25);
      sprite.current.scale.setScalar(0.42 * (t < 1 ? t * (2 - t) * 1.05 : 1));
    }
  });
  return (
    <group position={[seat.x, 0, seat.z]}>
      <primitive object={rig.scene} />
      {map && (
        <sprite ref={sprite} position={index < 3 ? [0.47, 1.48, 0.1] : [0.45, 1.68, 0.1]} scale={0.01} renderOrder={5}>
          <spriteMaterial map={map} depthTest={false} transparent toneMapped={false} />
        </sprite>
      )}
    </group>
  );
}

function room() {
  const k = kit(new T.Group());
  const wall = "#f2e8d2", trim = "#c99a5b", navy = "#1f4b8f", wood = "#d6a566", leg = "#56657c";
  k.box([0, -0.05, -1], [9, 0.1, 9], "#d8c3a0");
  for (let i = -4; i <= 4; i++) k.box([i, 0.002, -1], [0.02, 0.005, 9], "#c4ab84");
  k.box([0, 1.7, -4.3], [9, 3.4, 0.12], wall);
  k.box([0, 0.5, -4.22], [9, 1, 0.05], "#cfdcec");
  k.box([0, 1.02, -4.2], [9, 0.07, 0.08], trim);
  for (const s of [-1, 1]) {
    k.box([s * 4.4, 1.7, -1], [0.12, 3.4, 9], wall);
    k.box([s * 4.32, 0.5, -1], [0.05, 1, 9], "#cfdcec");
    k.box([s * 4.3, 1.02, -1], [0.08, 0.07, 9], trim);
    for (const z of [-2.9, -0.4]) {
      k.box([s * 4.32, 1.95, z], [0.06, 1.3, 1.7], "#ffffff");
      k.box([s * 4.28, 1.95, z], [0.05, 1.12, 1.5], "#a6dcf4");
      k.box([s * 4.25, 1.95, z], [0.04, 1.12, 0.05], "#ffffff");
    }
  }
  // Rak buku dan tanaman mengisi sudut belakang.
  k.box([3.35, 0.75, -4], [1.3, 1.5, 0.42], wood);
  for (let shelf = 0; shelf < 2; shelf++)
    for (let i = 0; i < 9; i++)
      k.box([2.84 + i * 0.128, 0.5 + shelf * 0.62, -3.79], [0.1, 0.38 - (i % 3) * 0.05, 0.07],
        ["#c8463c", "#2f6fb5", "#e0a72e", "#3a8f62"][(i + shelf) % 4]);
  k.tube([-3.6, 0.22, -3.8], 0.24, 0.18, 0.44, "#b6562f");
  for (let i = 0; i < 6; i++)
    k.oval([-3.6 + Math.sin(i) * 0.2, 0.8 + (i % 3) * 0.2, -3.8 + Math.cos(i) * 0.16], [0.2, 0.3, 0.2], i % 2 ? "#2f8a57" : "#47a56c");
  for (const { x, z } of seats) {
    k.box([x, deskTop - 0.03, z + 0.62], [1.28, 0.06, 0.62], wood);
    k.box([x, 0.5, z + 0.88], [1.2, 0.36, 0.035], navy);
    for (const s of [-1, 1]) {
      k.box([x + s * 0.57, 0.35, z + 0.4], [0.05, 0.7, 0.05], leg);
      k.box([x + s * 0.57, 0.35, z + 0.86], [0.05, 0.7, 0.05], leg);
    }
    k.box([x, seatTop - 0.025, z - 0.06], [0.48, 0.05, 0.46], navy);
    k.box([x, 0.76, z - 0.3], [0.48, 0.42, 0.04], navy);
    for (const a of [-1, 1]) for (const b of [-1, 1])
      k.box([x + a * 0.2, 0.19, z - 0.06 + b * 0.19], [0.04, 0.38, 0.04], leg);
  }
  k.label([0, 2.42, -4.22], 4.2, 0.42, "LAB MICROTEACHING", navy, "#ffda56");
  k.label([0, 2.06, -4.22], 2.7, 0.24, "PTI UMS", wall, navy);
  return k.finish();
}

function Teacher() {
  const root = useRef<T.Group>(null);
  const leftArm = useRef<T.Group>(null), rightArm = useRef<T.Group>(null);
  const leftLeg = useRef<T.Group>(null), rightLeg = useRef<T.Group>(null);
  const portrait = useThree((s) => s.size.width / s.size.height < 0.82);
  useFrame(({ clock }, delta) => {
    const phase = useTeaching.getState().session.phase;
    const t = clock.elapsedTime, ease = 1 - Math.exp(-6 * Math.min(delta, 0.1));
    const talking = phase === "feedback" || phase === "intro";
    if (rightArm.current)
      rightArm.current.rotation.x = T.MathUtils.lerp(
        rightArm.current.rotation.x, talking ? -1.15 + Math.sin(t * 3.2) * 0.22 : -0.08, ease);
    if (leftArm.current)
      leftArm.current.rotation.x = T.MathUtils.lerp(
        leftArm.current.rotation.x, talking ? -0.45 + Math.sin(t * 2.3) * 0.12 : -0.08, ease);
    if (root.current) root.current.position.y = Math.abs(Math.sin(t * 1.5)) * 0.012;
  });
  return (
    <group position={portrait ? [-1.2, 0, 2.3] : [-3.35, 0, 1]} rotation-y={portrait ? 2.75 : 2.3} scale={portrait ? 0.6 : 0.72}>
      <group ref={root}>
        <VoxelHero leftArm={leftArm} rightArm={rightArm} leftLeg={leftLeg} rightLeg={rightLeg} />
      </group>
    </group>
  );
}

function View() {
  const { camera, size } = useThree();
  useEffect(() => {
    if (!(camera instanceof T.PerspectiveCamera)) return;
    const ratio = size.width / size.height;
    // Sisakan bagian layar yang ditempati kartu pilihan.
    const portrait = ratio < 0.82, short = size.height < 520 && !portrait;
    camera.fov = portrait ? 76 : 42;
    camera.position.set(0, portrait ? 3.5 : 3, portrait ? 6.1 : 6.4);
    camera.lookAt(0, portrait ? 0.6 : 0.95, -1);
    const shiftX = short ? size.width * 0.19 : 0;
    const shiftY = short ? 0 : size.height * (portrait ? 0.23 : 0.15);
    camera.setViewOffset(size.width, size.height, shiftX, shiftY, size.width, size.height);
    camera.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

export default function Classroom() {
  const session = useTeaching((s) => s.session);
  const light = useExperience((s) => s.quality === "light");
  const last = session.answers.at(-1);
  const moods =
    session.phase === "choosing" ? session.rounds[session.index].scenario.moods
    : session.phase === "intro" || !last ? calmMoods
    : moodsAfter(last.choice.quality);
  return (
    <Canvas
      shadows={light ? false : "percentage"}
      dpr={light ? 1 : [1, 1.5]}
      camera={{ position: [0, 3, 6.4], fov: 42, near: 0.1, far: 40 }}
    >
      <color attach="background" args={["#f2e8d2"]} />
      <View />
      <hemisphereLight args={["#ffffff", "#d8b98a", 1.9]} />
      <directionalLight
        position={[3.5, 7, 5]} intensity={2} color="#fff3d8" castShadow={!light}
        shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006}
        shadow-camera-left={-6} shadow-camera-right={6}
        shadow-camera-top={6} shadow-camera-bottom={-6}
      />
      <Built make={room} />
      <Suspense fallback={null}>
        {seats.map((seat, i) => (
          <PolyforkModel key={i} id="laptop-e775ba" position={[seat.x - 0.3, deskTop, seat.z + 0.66]} rotation={[0, Math.PI, 0]} />
        ))}
      </Suspense>
      <Suspense fallback={null}>
        {seats.map((seat, i) => <Student key={i} seat={seat} index={i} mood={moods[i]} />)}
        <Teacher />
      </Suspense>
    </Canvas>
  );
}
