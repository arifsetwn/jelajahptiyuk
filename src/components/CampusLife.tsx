import { modelUrl } from "../modelUrl";
import { playerFeet } from "../crowd/routes";
import { roadDriver } from "../street/routes";
import { speakers, voices } from "../street/dialogue";
import {StreetTraffic} from "../street/StreetTraffic";
import { actor } from "../events/assets";
import { useGLTF } from "@react-three/drei";
import { Suspense, useEffect } from "react";
import { CampusEvents } from "../events/CampusEvents";
import { CampusAnimals } from "./CampusAnimals";
import {live} from "../minimap/live";
import {Resident} from "../crowd/Crowd";
import {courtOrigin,courtRotation} from "../sports/geometry";
import { Detailed } from "@react-three/drei";
import { waterLevel } from "./riverGeometry";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import { useCallback, useMemo, useRef } from "react";
import * as THREE from "three";
import { worldSurfaceTilt, worldPoint } from "../worldGeometry";
import { useSports } from '../sports/useSports';
import { PolyforkModel } from "./PolyforkModel";

import { busStop, riverZ, roadHeight, busLoop, campusLoop, routeSegments, tour, vehiclePose } from '../data/roadNetwork';
import { atHeight } from '../worldGeometry';

const busRoute = routeSegments(busLoop);
const busLength = busRoute.reduce((total, edge) => total + edge.length, 0);
const localRoute=routeSegments(campusLoop);
const soloRoute=routeSegments(tour);

function drive(route:typeof busRoute, distance:number) {
  const {normal,forward}=vehiclePose(route,distance);
  const right=normal.clone().cross(forward).normalize();
  const rotation=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,normal,forward));
  return {position:atHeight(normal,roadHeight),rotation};
}

function Bird({ radius, height, speed, phase }: { radius: number; height: number; speed: number; phase: number }) {
  const bird = useRef<THREE.Group>(null);
  const leftWing = useRef<THREE.Mesh>(null);
  const rightWing = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const group = bird.current;
    if (!group) return;
    const angle = clock.elapsedTime * speed + phase;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius * 0.65;
    group.position.set(x, height + Math.sin(angle * 2) * 0.7, z);
    group.rotation.y = angle + Math.PI / 2;
    const flap = Math.sin(clock.elapsedTime * 8 + phase) * 0.58;
    if (leftWing.current) leftWing.current.rotation.z = 0.25 + flap;
    if (rightWing.current) rightWing.current.rotation.z = -0.25 - flap;
  });

  return (
    <group ref={bird} scale={0.42}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <coneGeometry args={[0.22, 0.75, 6]} />
        <meshStandardMaterial color="#f5f0df" flatShading />
      </mesh>
      <mesh ref={leftWing} position={[-0.42, 0, 0]} rotation={[0, 0, 0.25]} castShadow>
        <boxGeometry args={[0.85, 0.06, 0.3]} />
        <meshStandardMaterial color="#e7e2d3" flatShading />
      </mesh>
      <mesh ref={rightWing} position={[0.42, 0, 0]} rotation={[0, 0, -0.25]} castShadow>
        <boxGeometry args={[0.85, 0.06, 0.3]} />
        <meshStandardMaterial color="#e7e2d3" flatShading />
      </mesh>
    </group>
  );
}

const AIRPLANE_HEADING = Math.atan2(144, 18);

function Airplane() {
  const plane = useRef<THREE.Group>(null);
  const propeller = useRef<THREE.Object3D | null>(null);

  const onSceneReady = useCallback((scene: THREE.Object3D) => {
    propeller.current = scene.getObjectByName("propeller") ?? null;
    const gearNose = scene.getObjectByName("gear-nose");
    if (gearNose) gearNose.rotation.x = Math.PI / 2;
    const gearMainL = scene.getObjectByName("gear-main-l");
    if (gearMainL) gearMainL.rotation.z = -1.48;
    const gearMainR = scene.getObjectByName("gear-main-r");
    if (gearMainR) gearMainR.rotation.z = 1.48;
  }, []);

  useFrame(({ clock }, delta) => {
    if (!plane.current) return;
    const progress = (clock.elapsedTime % 36) / 36;
    plane.current.position.set(-72 + progress * 144, 14 + Math.sin(progress * Math.PI) * 1.8, -25 + progress * 18);
    plane.current.rotation.z = Math.sin(progress * Math.PI * 2) * 0.04;
    if (propeller.current) propeller.current.rotation.z += delta * 24;
  });

  return (
    <group ref={plane} rotation={[0, AIRPLANE_HEADING, 0]}>
      <PolyforkModel
        id="single-engine-light-aircraft-24478f"
        receiveShadow={false}
        onSceneReady={onSceneReady}
      />
    </group>
  );
}

const oldBusDecals = new Set(["Name", "Big", "Mark", "MarkD", "Tour", "Stripe"]);

function CampusBus({ phase = 0 }: { phase?: number }) {
  const paint = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#d61927", roughness: 0.42, metalness: 0.12,
  }), []);
  const lettering = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.font = "italic 900 106px Arial, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("BST Solo", 250, 69, 465);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
  useEffect(() => () => {
    paint.dispose();
    lettering.dispose();
  }, [paint, lettering]);
  const bus = useRef<RapierRigidBody>(null);
  const wheelGroups = useRef<THREE.Object3D[]>([]);
  const onSceneReady = useCallback((scene: THREE.Object3D) => {
    // Modify the instance only, leaving the cached GLB materials intact.
    scene.traverse((mesh) => {
      if (!(mesh instanceof THREE.Mesh)) return;
      const name = mesh.material.name;
      if (oldBusDecals.has(name)) mesh.visible = false;
      if (name === "Paint" || name === "White") mesh.material = paint;
    });
    wheelGroups.current = ["WheelFrontL", "WheelFrontR", "WheelRearL", "WheelRearR"]
      .map((name) => scene.getObjectByName(name))
      .filter((node): node is THREE.Object3D => Boolean(node));
  }, [paint]);

  const advance = useMemo(() => roadDriver(d => drive(busRoute, d + phase * busLength), 5, 1.37, 4), [phase]);
  useFrame((_, delta) => {
    if (!bus.current) return;
    const { pose, step } = advance(playerFeet, delta);
    live[phase ? "blueBus" : "bus"].copy(pose.position);
    bus.current.setNextKinematicTranslation(pose.position);
    bus.current.setNextKinematicRotation(pose.rotation);
    wheelGroups.current.forEach((wheel) => {
      wheel.rotation.x += step / .37;
    });
  });

  return (
    <RigidBody ref={bus} type="kinematicPosition" colliders={false} position={[-19, 0, -17]}>
      <CuboidCollider args={[1.37, 1.5, 4]} position={[0, 1.5, 0]} />
      <PolyforkModel
        id="bus-putih"
        onSceneReady={onSceneReady}
      />
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.949, 0.85, 0]} rotation-y={side * Math.PI / 2}>
          <planeGeometry args={[2.42, 0.605]} />
          <meshBasicMaterial map={lettering} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </RigidBody>
  );
}

export function CampusBusStop() {
  const signTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle = "#f5c83d";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#173456";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "900 92px Arial, sans-serif";
      context.fillText("HALTE UMS", canvas.width / 2, canvas.height / 2, 440);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
  const { x, z } = busStop;

  return (
    <group position={worldPoint(x,z)} rotation={worldSurfaceTilt(x, z)}>
      <PolyforkModel id="halte-bis" />
      <group position={[0.45, 0.02, 0.9]}><Resident role="pupil" pose="arms-folded" yaw={-0.4} /></group>
      <group position={[-0.55, 0.02, 1.12]}><Resident role="visitor" pose="Idle" yaw={-0.6} /></group>
      <mesh position={[0, 2.19, 0.32]} castShadow>
        <boxGeometry args={[1.65, 0.48, 0.045]} />
        <meshStandardMaterial color="#173456" />
      </mesh>
      <mesh position={[0, 2.19, 0.344]}>
        <planeGeometry args={[1.61, 0.44]} />
        <meshBasicMaterial map={signTexture} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Cloud({ base, speed, scale = 1 }: { base: [number, number, number]; speed: number; scale?: number }) {
  const cloud = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!cloud.current) return;
    cloud.current.position.x = ((base[0] + clock.elapsedTime * speed + 58) % 116) - 58;
  });
  return (
    <group ref={cloud} position={base} scale={scale}>
      {[[-1.2, 0, 0], [-0.35, 0.35, 0], [0.55, 0.15, 0], [1.25, -0.05, 0]].map(([x, y, z], index) => (
        <mesh key={index} position={[x, y, z]} scale={[1.25, 0.72, 0.8]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color="#f6fbfd" transparent opacity={0.82} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

// All three meshes share a material and texture. Only the selected mesh draws.
function OjolRider() {
  const { scene } = useGLTF(modelUrl("riders/pengemudi-ojol"));
  const levels = useMemo(() => ["Rider4400", "Rider1200", "Rider280"].map(
    name => scene.getObjectByName(name)!.clone()
  ), [scene]);
  const next = useRef(0);
  const point = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, clock }) => {
    if (clock.elapsedTime < next.current) return;
    next.current = clock.elapsedTime + .25;
    const d = camera.position.distanceToSquared(levels[0].getWorldPosition(point));
    const index = d < 225 ? 0 : d < 900 ? 1 : d < 2025 ? 2 : -1;
    for (let i = 0; i < levels.length; i++) {
      levels[i].visible = i === index;
      levels[i].castShadow = i === 0 && index === 0;
    }
  });
  return <group dispose={null}>
    {levels.map(level => <primitive key={level.name} object={level} />)}
  </group>;
}

function GojekMotor() {
  const motor = useRef<THREE.Group>(null);
  const wheelGroups = useRef<THREE.Object3D[]>([]);

  const onSceneReady = useCallback((scene: THREE.Object3D) => {
    wheelGroups.current = ["WheelFront", "WheelRear"]
      .map((name) => scene.getObjectByName(name))
      .filter((node): node is THREE.Object3D => Boolean(node));
  }, []);

  const lean = useRef(0);
  const previous = useMemo(() => new THREE.Quaternion(), []);
  const turn = useMemo(() => new THREE.Quaternion(), []);
  const initialized = useRef(false);
  const advance = useMemo(() => roadDriver(d => drive(localRoute, d), 6, .48, 1), []);
  useFrame((_, delta) => {
    if (!motor.current) return;
    const { pose, step } = advance(playerFeet, delta);
    live.motor.copy(pose.position);
    motor.current.position.copy(pose.position);
    const yaw = initialized.current
      ? turn.copy(previous).invert().multiply(pose.rotation).y * 2 : 0;
    previous.copy(pose.rotation);
    initialized.current = true;
    const bank = step > 0 ? THREE.MathUtils.clamp(-yaw * .16 / Math.max(.001, delta), -.14, .14) : 0;
    lean.current = THREE.MathUtils.damp(lean.current, bank, 8, delta);
    motor.current.quaternion.copy(pose.rotation);
    motor.current.rotateZ(lean.current);
    wheelGroups.current.forEach((wheel) => {
      wheel.rotation.x += step / .243;
    });
  });

  return (
    <group ref={motor}>
      <PolyforkModel
        id="motor-matic-ramping"
        tint="#d8f5e5"
        onSceneReady={onSceneReady}
      />
      <OjolRider />
    </group>
  );
}

function GardenStudents() {
  const x = 9.6;
  const z = -41.6;
  return (
    <group position={worldPoint(x,z)} rotation={worldSurfaceTilt(x, z)}>
      <PolyforkModel id="bangku-kayu" />
      <group position={[-0.65, 0.42, -0.02]} rotation={[0, 0.2, 0]}><Resident role="hoodie" pose="sitting-talking" /></group>
      <group position={[0.65, 0.42, -0.02]} rotation={[0, -0.2, 0]}><Resident role="scarf" /></group>
    </group>
  );
}

function StudentBoat() {
  const boat = useRef<THREE.Group>(null);
  const paddles = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!boat.current) return;
    const cycle = (Math.sin(clock.elapsedTime * 0.22) + 1) / 2;
    const x = THREE.MathUtils.lerp(8, 24, cycle);
    const z=riverZ(x);
    boat.current.position.copy(worldPoint(x,z,waterLevel+.01+Math.sin(clock.elapsedTime*1.7)*.035));
    boat.current.rotation.set(...worldSurfaceTilt(x,z)); boat.current.rotateY(Math.cos(clock.elapsedTime*.22)>=0?Math.PI/2:-Math.PI/2);
    if (paddles.current) paddles.current.rotation.z = Math.sin(clock.elapsedTime * 2.3) * 0.48;
  });
  return (
    <group ref={boat}>
      <PolyforkModel id="wooden-rowboat-916981" />
      <group position={[0, 0.34, -0.25]}><Resident role="visitor" /></group>
      <group ref={paddles} position={[0, 0.85, 0.05]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.035, 0.035, 3.2, 7]} /><meshStandardMaterial color="#dfc38a" /></mesh>
        {[-1.62, 1.62].map((x) => <mesh key={x} position={[x, 0, 0]} castShadow><boxGeometry args={[0.5, 0.12, 0.28]} /><meshStandardMaterial color="#d7a24c" /></mesh>)}
      </group>
    </group>
  );
}

function SoccerPlayers() {
  const sportsActive = useSports(s => s.session.kind === 'soccer' && s.session.phase !== 'idle');
  const ball = useRef<THREE.Group>(null);
  const runnerA = useRef<THREE.Group>(null);
  const runnerB = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const sway = Math.sin(clock.elapsedTime * 1.35);
    if (ball.current) {
      ball.current.position.set(sway * 1.7, 0.3 + Math.abs(Math.sin(clock.elapsedTime * 2.7)) * 0.16, 0.8);
      ball.current.rotation.z = -sway * 2.4;
    }
    if (runnerA.current) runnerA.current.position.x = sway * 0.8 - 1.25;
    if (runnerB.current) runnerB.current.position.x = sway * 0.8 + 1.25;
  });
  if (sportsActive) return null;
  return (
    <group position={courtOrigin("soccer")} quaternion={courtRotation("soccer")}>
      <group ref={runnerA} position={[-1.25, 0, 0.8]} rotation={[0, 1.57, 0]}><Resident role="runner" pose="Idle" /></group>
      <group ref={runnerB} position={[1.25, 0, 0.8]} rotation={[0, -1.57, 0]}><Resident role="student" pose="Idle" /></group>
      <group ref={ball} position={[0, 0.3, 0.8]}>
        <PolyforkModel id="match-ball-0e675d" position={[0, -0.11, 0]} />
      </group>
    </group>
  );
}

function CampusCar() {
  const car = useRef<RapierRigidBody>(null);
  const wheelGroups = useRef<THREE.Object3D[]>([]);

  const onSceneReady = useCallback((scene: THREE.Object3D) => {
    wheelGroups.current = ["WheelFrontL", "WheelFrontR", "WheelRearL", "WheelRearR"]
      .map((name) => scene.getObjectByName(name))
      .filter((node): node is THREE.Object3D => Boolean(node));
  }, []);

  const advance = useMemo(() => roadDriver(d => drive(soloRoute, d + 15), 9, .87, 2.2), []);
  useFrame((_, delta) => {
    if (!car.current) return;
    const { pose, step } = advance(playerFeet, delta);
    live.car.copy(pose.position);
    car.current.setNextKinematicTranslation(pose.position);
    car.current.setNextKinematicRotation(pose.rotation);
    wheelGroups.current.forEach((wheel) => {
      wheel.rotation.x += step / .264;
    });
  });
  return (
    <RigidBody ref={car} type="kinematicPosition" colliders={false} position={[0, 0, 8.4]}>
      <CuboidCollider args={[0.87, 0.66, 2.2]} position={[0, 0.66, 0]} />
      <Detailed distances={[0, 28]} hysteresis={.12}>
        <group>
          <PolyforkModel id="mobil-lcgc" onSceneReady={onSceneReady} />
          {[-1,1].map(s => <group key={s}>
            <mesh position={[s*.56,.48,2.185]}>
              <boxGeometry args={[.29,.081,.042]}/>
              <meshStandardMaterial color="#fff4d2" emissive="#efd099" emissiveIntensity={.65}/>
            </mesh>
            <mesh position={[s*.56,.53,-2.185]}>
              <boxGeometry args={[.29,.092,.042]}/><meshStandardMaterial color="#ae2926"/>
            </mesh>
          </group>)}
        </group>
        <group>
          <mesh position-y={.47}><boxGeometry args={[1.7,.69,4.4]}/><meshLambertMaterial color="#8d9ba5"/></mesh>
          <mesh position-y={1.02}><boxGeometry args={[1.53,.53,2.45]}/><meshLambertMaterial color="#32495a"/></mesh>
        </group>
      </Detailed>
    </RigidBody>
  );
}

const becakSpeed = 3;
const crankAngle = (time: number) => time * becakSpeed / (0.346 * 2.25);

function BecakDriver({ pedal }: { pedal: { current: number } }) {
  const vendor = useGLTF(modelUrl("crowd/vendor"));
  const rig = useMemo(() => actor(vendor, "sitting"), [vendor]);

  useEffect(() => {
    speakers.set("becak", { point: live.becak, voice: voices.becak, head: rig.mesh.skeleton.getBoneByName("Head") });
    rig.action.play();
    rig.mixer.update(.01);
    return () => {
    speakers.delete("becak");
    rig.mixer.stopAllAction();
    rig.mesh.skeleton.dispose();
    (rig.mesh.material as THREE.Material).dispose();
  }}, [rig]);
  useFrame(({ camera }, dt) => {
    if (camera.position.distanceToSquared(live.becak) > 1600) return;
    const angle = pedal.current;
    rig.mixer.update(dt);
    for (const s of [-1, 1]) {
      const side = s > 0 ? "Left" : "Right";
      rig.arm(side, [s * .28, .075, .24]);
      // Rotate the pedal offset around the GLB crank pivot, allowing for the shoe.
      const y = -.157 * Math.cos(angle) - .095 * Math.sin(angle);
      const z = -.157 * Math.sin(angle) + .095 * Math.cos(angle);
      rig.arm(side, [s * .17, -.59 + s * y, .14 + s * z], true);
    }
  });
  return <group position={[0, .99, -.4]}><primitive object={rig.scene} /></group>;
}

function Becak() {
  const pedal = useRef(0);
  const becak = useRef<RapierRigidBody>(null);
  const parts = useRef<THREE.Object3D[]>([]);
  const bindParts = useCallback((root: THREE.Object3D) => {
    parts.current = ["WheelFrontL", "WheelFrontR", "WheelRear", "Crank"]
      .map(name => root.getObjectByName(name)!);
  }, []);
  const advance = useMemo(() => roadDriver(d => drive(localRoute, d + 82), becakSpeed, .51, 1.15), []);
  useFrame((_, delta) => {
    if (!becak.current) return;
    const { pose, distance } = advance(playerFeet, delta);
    pedal.current = crankAngle(distance / becakSpeed);
    const [left, right, rear, crank] = parts.current;
    if (left && right && rear && crank) {
      left.rotation.x = right.rotation.x = distance / .337;
      rear.rotation.x = distance / .346;
      crank.rotation.x = pedal.current;
    }
    live.becak.copy(pose.position);
    becak.current.setNextKinematicTranslation(pose.position);
    becak.current.setNextKinematicRotation(pose.rotation);
  });
  return (
    <RigidBody ref={becak} type="kinematicPosition" colliders={false} position={[0, 0, 11.7]}>
      <CuboidCollider args={[.51, .93, 1.1]} position={[0, .93, .05]} />
      <Suspense fallback={null}>
        <PolyforkModel id="becak" onSceneReady={bindParts} />
        <BecakDriver pedal={pedal} />
      </Suspense>
    </RigidBody>
  );
}

export function CampusLife() {
  return (
    <group>
      <Bird radius={20} height={9} speed={0.11} phase={0} />
      <Bird radius={21.5} height={9.8} speed={0.105} phase={0.38} />
      <Bird radius={19} height={8.5} speed={0.115} phase={0.76} />
      <Bird radius={22} height={10.4} speed={0.1} phase={1.12} />
      <Suspense fallback={null}><CampusAnimals /></Suspense>
      <Suspense fallback={null}><CampusEvents /></Suspense>
      <Suspense fallback={null}><Airplane /></Suspense>
      <Cloud base={[-34, 12, -32]} speed={0.38} scale={1.25} />
      <Cloud base={[4, 10.5, -38]} speed={0.28} scale={0.9} />
      <Cloud base={[34, 13, -18]} speed={0.34} scale={1.1} />
      <Cloud base={[-18, 11.5, 22]} speed={0.24} scale={0.78} />
      <Suspense fallback={null}><CampusBus /></Suspense>
      <Suspense fallback={null}><CampusBus phase={0.5} /></Suspense>
      <Suspense fallback={null}><GojekMotor /></Suspense>
      <Suspense fallback={null}><CampusCar /></Suspense>
      <Suspense fallback={null}><Becak /></Suspense>
      <Suspense fallback={null}><StreetTraffic /></Suspense>
      <Suspense fallback={null}><GardenStudents /></Suspense>
      <Suspense fallback={null}><StudentBoat /></Suspense>
      <Suspense fallback={null}><SoccerPlayers /></Suspense>
      <group position={worldPoint(5.7,29.25)} rotation={worldSurfaceTilt(5.7,29.25)}>
        <Resident role="guard" pose="arms-folded" yaw={-1} />
      </group>
    </group>
  );
}
