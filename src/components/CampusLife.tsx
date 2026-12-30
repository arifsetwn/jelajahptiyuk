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

const busRoute=routeSegments(busLoop);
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

const BUS_LIVERIES: Record<"red" | "blue", Record<string, string>> = {
  red: {
    "#efeae3": "#d92f32",
    "#eae2dc": "#e5484a",
    "#697544": "#9b1c22",
  },
  blue: {
    "#efeae3": "#2e70bd",
    "#eae2dc": "#4689d6",
    "#697544": "#1c4a82",
  },
};

function CampusBus({ variant = "red", phase = 0 }: { variant?: "red" | "blue"; phase?: number }) {
  const bus = useRef<RapierRigidBody>(null);
  const wheelGroups = useRef<THREE.Object3D[]>([]);
  const onSceneReady = useCallback((scene: THREE.Object3D) => {
    wheelGroups.current = ["wheel-fl", "wheel-fr", "wheel-rl", "wheel-rr"]
      .map((name) => scene.getObjectByName(name))
      .filter((node): node is THREE.Object3D => Boolean(node));
  }, []);

  useFrame(({ clock }, delta) => {
    if (!bus.current) return;
    const pose=drive(busRoute,clock.elapsedTime*5 + phase*122);
    live[phase ? "blueBus" : "bus"].copy(pose.position);
    bus.current.setNextKinematicTranslation(pose.position);
    bus.current.setNextKinematicRotation(pose.rotation);
    wheelGroups.current.forEach((wheel) => {
      wheel.rotation.x += delta * 8;
    });
  });

  return (
    <RigidBody ref={bus} type="kinematicPosition" colliders={false} position={[-19, 0, -17]}>
      <CuboidCollider args={[1.37, 1.5, 4]} position={[0, 1.5, 0]} />
      <PolyforkModel
        id="campus-shuttle-bus-27dcaa"
        recolorMap={BUS_LIVERIES[variant]}
        onSceneReady={onSceneReady}
      />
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
      context.fillText("HALTE UMS", canvas.width / 2, canvas.height / 2);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
  const { x, z } = busStop;

  return (
    <group position={worldPoint(x,z)} rotation={worldSurfaceTilt(x, z)}>
      <PolyforkModel id="bus-shelter-f786b4" />
      <group position={[0.45, 0.02, 0.9]}><Resident role="pupil" pose="arms-folded" yaw={-0.4} /></group>
      <group position={[-0.55, 0.02, 1.12]}><Resident role="visitor" pose="Idle" yaw={-0.6} /></group>
      <mesh position={[0, 3.1, 0.2]} castShadow>
        <planeGeometry args={[2.35, 0.72]} />
        <meshBasicMaterial map={signTexture} toneMapped={false} side={THREE.DoubleSide} />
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

function GojekMotor() {
  const motor = useRef<THREE.Group>(null);
  const wheelGroups = useRef<THREE.Object3D[]>([]);

  const onSceneReady = useCallback((scene: THREE.Object3D) => {
    wheelGroups.current = ["wheel-front", "wheel-rear"]
      .map((name) => scene.getObjectByName(name))
      .filter((node): node is THREE.Object3D => Boolean(node));
  }, []);

  useFrame(({ clock }, delta) => {
    if (!motor.current) return;
    const pose=drive(localRoute,clock.elapsedTime*6);
    live.motor.copy(pose.position);
    motor.current.position.copy(pose.position);
    motor.current.quaternion.copy(pose.rotation);
    wheelGroups.current.forEach((wheel) => {
      wheel.rotation.x += delta * 12;
    });
  });

  return (
    <group ref={motor}>
      <PolyforkModel
        id="rental-scooter-031ee2"
        tint="#d8f5e5"
        onSceneReady={onSceneReady}
      />
      <group position={[0, 0.18, -0.05]} scale={0.78}>
        <mesh position={[0, 1.1, 0]} castShadow>
          <boxGeometry args={[0.48, 0.68, 0.36]} />
          <meshStandardMaterial color="#159c66" flatShading />
        </mesh>
        <mesh position={[0, 1.56, 0.03]} castShadow>
          <sphereGeometry args={[0.25, 10, 7]} />
          <meshStandardMaterial color="#c78d68" flatShading />
        </mesh>
        <mesh position={[0, 1.68, 0.03]} scale={[1.12, 0.62, 1.05]} castShadow>
          <sphereGeometry args={[0.28, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#17a66c" flatShading />
        </mesh>
        {[-0.24, 0.24].map((x) => (
          <mesh key={`gojek-arm-${x}`} position={[x, 1.04, 0.34]} rotation={[0.75, 0, x < 0 ? -0.12 : 0.12]} castShadow>
            <boxGeometry args={[0.13, 0.62, 0.13]} />
            <meshStandardMaterial color="#159c66" flatShading />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function GardenStudents() {
  const x = 10;
  const z = -42;
  return (
    <group position={worldPoint(x,z)} rotation={worldSurfaceTilt(x, z)}>
      <PolyforkModel id="campus-bench-0d6036" />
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
    wheelGroups.current = ["wheel-fl", "wheel-fr", "wheel-rl", "wheel-rr"]
      .map((name) => scene.getObjectByName(name))
      .filter((node): node is THREE.Object3D => Boolean(node));
  }, []);

  useFrame(({ clock }, delta) => {
    if (!car.current) return;
    const pose=drive(soloRoute,clock.elapsedTime*9+15);
    live.car.copy(pose.position);
    car.current.setNextKinematicTranslation(pose.position);
    car.current.setNextKinematicRotation(pose.rotation);
    wheelGroups.current.forEach((wheel) => {
      wheel.rotation.x += delta * (9 / .264);
    });
  });
  return (
    <RigidBody ref={car} type="kinematicPosition" colliders={false} position={[0, 0, 8.4]}>
      <CuboidCollider args={[0.87, 0.66, 2.2]} position={[0, 0.66, 0]} />
      <Detailed distances={[0, 28]} hysteresis={.12}>
        <group>
          <PolyforkModel id="town-car-56eeb6" onSceneReady={onSceneReady} />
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

function BecakWheel({ position, radius = 0.72 }: { position: [number, number, number]; radius?: number }) {
  return (
    <group position={position}>
      <mesh rotation={[0, Math.PI / 2, 0]} castShadow><torusGeometry args={[radius, 0.075, 8, 24]} /><meshStandardMaterial color="#16877d" roughness={0.72} /></mesh>
      <mesh rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.13, 12]} /><meshStandardMaterial color="#54656a" side={THREE.DoubleSide} /></mesh>
      {Array.from({ length: 10 }, (_, index) => (
        <mesh key={index} rotation={[index * Math.PI / 10, 0, 0]}>
          <boxGeometry args={[0.025, radius * 1.72, 0.025]} />
          <meshStandardMaterial color="#d8dedb" metalness={0.25} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function BecakDriver() {
  const vendor = useGLTF(import.meta.env.BASE_URL + "models/crowd/vendor.glb");
  const rig = useMemo(() => actor(vendor, "sitting"), [vendor]);
  const crank = useRef<THREE.Group>(null);
  useEffect(() => {
    rig.action.play();
    rig.mixer.update(.01);
    return () => {
    rig.mixer.stopAllAction();
    rig.mesh.skeleton.dispose();
    (rig.mesh.material as THREE.Material).dispose();
  }}, [rig]);
  useFrame(({ clock, camera }, dt) => {
    if (!crank.current || camera.position.distanceToSquared(live.becak) > 1600) return;
    const angle = clock.elapsedTime * 3 / (0.82 * 0.6);
    crank.current.rotation.x = angle;
    rig.mixer.update(dt);
    for (const s of [-1, 1]) {
      const side = s > 0 ? "Left" : "Right";
      rig.arm(side, [s * .32, .36 / 1.22, .72 / 1.22]);
      rig.arm(side, [s * .21, (-.47 + s * .14 * Math.cos(angle)) / 1.22,
        (.26 + s * .14 * Math.sin(angle)) / 1.22], true);
    }
  });
  return <>
    <group position={[0, 1.27, -1.23]} scale={1.22}><primitive object={rig.scene} /></group>
    <group ref={crank} position={[0, .71, -.87]}>
      {[-1, 1].map(s => <mesh key={s} position={[s * .2, s * .14, 0]}>
        <boxGeometry args={[.32, .055, .08]} /><meshStandardMaterial color="#364452" />
      </mesh>)}
    </group>
  </>;
}

function Becak() {
  const becak = useRef<RapierRigidBody>(null);
  useFrame(({ clock }) => {
    if (!becak.current) return;
    const pose=drive(localRoute,clock.elapsedTime*3+82);
    live.becak.copy(pose.position);
    becak.current.setNextKinematicTranslation(pose.position);
    becak.current.setNextKinematicRotation(pose.rotation);
  });
  return (
    <RigidBody ref={becak} type="kinematicPosition" colliders={false} position={[0, 0, 11.7]}>
      <CuboidCollider args={[0.8, 1.05, 1.25]} position={[0, 1.12, -0.08]} />
      <group scale={0.82}>
      <BecakWheel position={[-0.93, 0.72, 0.65]} />
      <BecakWheel position={[0.93, 0.72, 0.65]} />
      <BecakWheel position={[0, 0.62, -1.45]} radius={0.6} />

      <mesh position={[0, 0.7, 0.55]} castShadow><boxGeometry args={[1.62, 0.88, 1.2]} /><meshStandardMaterial color="#d8d4cc" flatShading /></mesh>
      <mesh position={[0, 0.92, 1.12]} castShadow><boxGeometry args={[1.5, 0.78, 0.12]} /><meshStandardMaterial color="#bfc5c1" flatShading /></mesh>
      <mesh position={[0, 0.54, 0.34]} castShadow><boxGeometry args={[1.28, 0.16, 0.72]} /><meshStandardMaterial color="#f0ede4" /></mesh>
      {[-0.78, 0.78].map((postX) => (
        <group key={postX}>
          <mesh position={[postX, 1.62, 0.02]} castShadow><cylinderGeometry args={[0.04, 0.04, 2.1, 6]} /><meshStandardMaterial color="#237e88" /></mesh>
          <mesh position={[postX, 1.62, 1.02]} castShadow><cylinderGeometry args={[0.04, 0.04, 2.1, 6]} /><meshStandardMaterial color="#237e88" /></mesh>
        </group>
      ))}
      <mesh position={[0, 2.66, 0.48]} rotation={[0.05, 0, 0]} castShadow><boxGeometry args={[1.96, 0.12, 1.75]} /><meshStandardMaterial color="#53aeb0" flatShading /></mesh>

      <mesh position={[0, .68, -.61]} castShadow><boxGeometry args={[.09, .09, 1.68]} /><meshStandardMaterial color="#246a78" /></mesh>
      <mesh position={[0, 1.15, -.51]} castShadow><boxGeometry args={[.08, .96, .08]} /><meshStandardMaterial color="#246a78" /></mesh>
      <mesh position={[0, 1.63, -.51]} castShadow><boxGeometry args={[.92, .065, .065]} /><meshStandardMaterial color="#283e4a" /></mesh>
      <mesh position={[0, .95, -1.23]}><boxGeometry args={[.08, .55, .08]} /><meshStandardMaterial color="#246a78" /></mesh>
      <mesh position={[0, 1.21, -1.23]} castShadow><boxGeometry args={[.42, .12, .32]} /><meshStandardMaterial color="#4a352d" /></mesh>
      <mesh position={[0, .71, -.87]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[.14, .025, 7, 16]} /><meshStandardMaterial color="#d5b148" /></mesh>
      <Suspense fallback={null}><BecakDriver /></Suspense>
      </group>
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
      <CampusAnimals />
      <CampusEvents />
      <Airplane />
      <Cloud base={[-34, 12, -32]} speed={0.38} scale={1.25} />
      <Cloud base={[4, 10.5, -38]} speed={0.28} scale={0.9} />
      <Cloud base={[34, 13, -18]} speed={0.34} scale={1.1} />
      <Cloud base={[-18, 11.5, 22]} speed={0.24} scale={0.78} />
      <CampusBus variant="red" />
      <CampusBus variant="blue" phase={0.5} />
      <GojekMotor />
      <CampusCar />
      <Becak />
      <Suspense fallback={null}><StreetTraffic /></Suspense>
      <GardenStudents />
      <StudentBoat />
      <SoccerPlayers />
      <group position={worldPoint(5.7,29.25)} rotation={worldSurfaceTilt(5.7,29.25)}>
        <Resident role="guard" pose="arms-folded" yaw={-1} />
      </group>
    </group>
  );
}
