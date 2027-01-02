import { Encounters } from "../mystery/Encounters";
import { stage } from "../events/schedule";
import { reached } from "../loading";
import { Nearby } from "./Nearby";
import { LAKE_ORIGIN } from "../fishing/geometry";
import { lazy } from "react";
import { Multiplayer } from "../avatar/Multiplayer";
import {Mading} from "../menfess/Mading";
import {PhotoCamera} from "../photography/Camera";
import { FrameBudget } from "./frameBudget";
import {usePhoto} from "../photography/store";
import { podiumHull } from "./walidahSteps";
import { WalidahGrounds } from "./WalidahGrounds";
import {Crowd} from "../crowd/Crowd";
import { lakeFence } from "../lake";
import { BuildingMaterials, SurfaceMaterial } from "./SurfaceMaterial";
import { MorningLight } from "./MorningLight";
import { NightLamps } from "./NightLamps";
import { DEFAULT_TIME_OF_DAY, createDaylightSample, sampleDaylight } from "./dayCycle";
import { ContactShadows } from "./ContactShadows";
import { benchmark, legacySurfaces } from "../data/visualMode";
import { VisualRoute } from "./VisualRoute";
import { BataraKresna } from "./BataraKresna";

import { locationModels } from "./landmarkGeometry";
import { Landmark } from "./Landmark";
import { useFishing } from "../fishing/useFishing";
const FishingSpot = lazy(() => import("../fishing/FishingSpot").then(m => ({default: m.FishingSpot})));
import { SportsScene } from "../sports/SportsScene";
import { useSports } from "../sports/useSports";
import { useTeaching } from "../teaching/useTeaching";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import {
  CuboidCollider,
  TrimeshCollider,
  ConvexHullCollider,
  Physics,
  RigidBody,
} from "@react-three/rapier";
import { Suspense, useMemo, useRef, useEffect, useState } from "react";
import * as THREE from "three";
import { locations } from "../data/locations";
import { useExperience } from "../store/useExperience";
import {
  worldSurfaceTilt,
  worldPoint,
  CENTER,
  surface,
  WORLD_RADIUS,
} from "../worldGeometry";
import { roadGeometry } from "./curvedRoad";
import { Terrain } from "./Terrain";
import { GlobeDistrict } from "./GlobeDistrict";
import {
  busStop,
  canteen,
  gateZ,
  footprints,
  entrances,
  riverZ,
} from "../data/roadNetwork";
import {
  CampusBuilding,
  CampusOneGate,
  CampusSportsCourts,
  CampusStreetStalls,
  CampusTrees,
  STREET_STALLS,
} from "./CampusBuildings";
const CampusLife = lazy(() => import("./CampusLife").then(m => ({default: m.CampusLife})));
const CampusBusStop = lazy(() => import("./CampusLife").then(m => ({default: m.CampusBusStop})));
import { CampusRiver } from "./CampusRiver";
import { Player } from "./Player";
import { TourRobot } from "../tour/TourRobot";
import { SceneReady } from "./SceneReady";

function CampusRoads() {
  const roads = useMemo(roadGeometry, []);
  return (
    <>
      <mesh geometry={roads.pavement} renderOrder={-1} receiveShadow>
        {legacySurfaces ? (
          <meshStandardMaterial color="#dfcfad" side={THREE.DoubleSide} />
        ) : (
          <SurfaceMaterial kind="paving" color="#e4daca" />
        )}
      </mesh>
      <mesh geometry={roads.asphalt} renderOrder={-2} receiveShadow>
        {legacySurfaces ? (
          <meshStandardMaterial color="#626b78" side={THREE.DoubleSide} />
        ) : (
          <SurfaceMaterial kind="asphalt" color="#747982" />
        )}
      </mesh>
      <mesh geometry={roads.paint}>
        <meshBasicMaterial color="#fff2bc" side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}

const originalLighting =
  benchmark &&
  new URLSearchParams(location.search).get("lighting") === "original";
function GradientSky() {
  const sample = useMemo(createDaylightSample, []);
  const uniforms = useMemo(
    () => {
      const s = useExperience.getState();
      const atDefaultMorning = Math.abs(s.timeOfDay - DEFAULT_TIME_OF_DAY) < 0.05;
      return {
        intro: { value: s.started || !atDefaultMorning ? 0 : 1 },
        starStrength: { value: 0 },
        horizonColor: {
          value: new THREE.Color(originalLighting ? "#c7ebf4" : "#e6efeb"),
        },
        middleColor: {
          value: new THREE.Color(originalLighting ? "#86cbed" : "#b1d6eb"),
        },
        zenithColor: {
          value: new THREE.Color(originalLighting ? "#3b9dde" : "#699fd0"),
        },
      };
    },
    [],
  );

  useFrame((_,dt)=>{
    const s=useExperience.getState();
    const atDefaultMorning = Math.abs(s.timeOfDay - DEFAULT_TIME_OF_DAY) < 0.05;
    if (!atDefaultMorning) {
      uniforms.intro.value = 0;
    } else {
      uniforms.intro.value = Math.max(0, uniforms.intro.value - (s.started || s.flying ? dt : 0));
    }
    if (!originalLighting) {
      const day = sampleDaylight(s.timeOfDay, sample);
      uniforms.horizonColor.value.copy(day.horizonColor);
      uniforms.middleColor.value.copy(day.middleColor);
      uniforms.zenithColor.value.copy(day.zenithColor);
      uniforms.starStrength.value = day.starStrength;
    }
  });
  return (
    <mesh frustumCulled={false} renderOrder={1000}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        depthWrite={false}
        fog={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vDirection;
          void main() {
            vDirection = position;
            gl_Position = vec4(position.xy, 1.0, 1.0);
          }
        `}
        fragmentShader={`
          uniform float intro;
          uniform float starStrength;
          uniform vec3 horizonColor;
          uniform vec3 middleColor;
          uniform vec3 zenithColor;
          varying vec3 vDirection;
          float starHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }
          void main() {
            float height = clamp(vDirection.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 lowerSky = mix(horizonColor, middleColor, smoothstep(0.38, 0.68, height));
            vec3 sky = mix(lowerSky, zenithColor, smoothstep(0.62, 1.0, height));
            if (starStrength > 0.01) {
              vec2 uv = vDirection.xy * 0.5 + 0.5;
              vec2 grid1 = floor(uv * vec2(150.0, 95.0));
              float h1 = starHash(grid1);
              float star1 = step(0.991, h1) * smoothstep(0.32, 0.82, height);
              vec2 grid2 = floor((uv + vec2(0.37, 0.19)) * vec2(240.0, 150.0));
              float h2 = starHash(grid2);
              float star2 = step(0.995, h2) * smoothstep(0.40, 0.90, height) * 0.65;
              float stars = star1 * (0.55 + 0.45 * fract(h1 * 73.1)) + star2;
              sky += vec3(0.94, 0.96, 1.0) * stars * starStrength;
            }
            vec3 morning = mix(vec3(.88,.975,1.),vec3(.12,.52,.96),smoothstep(.02,1.1,height));
            gl_FragColor = vec4(mix(sky,morning,intro), 1.0);
            ${originalLighting ? "" : "#include <colorspace_fragment>"}
          }
        `}
      />
    </mesh>
  );
}

function RiverBankColliders() {
  return (
    <>
      {[-1, 1].flatMap((side) =>
        Array.from({ length: 10 }, (_, i) => {
          const x = side * (6.25 + i * 2.5);
          return (
            <CuboidCollider
              key={x}
              args={[1.3, 0.8, 1.55 * Math.cos(x / WORLD_RADIUS)]}
              position={worldPoint(x, riverZ(x), 0.7)}
              rotation={worldSurfaceTilt(x, riverZ(x))}
            />
          );
        }),
      )}
    </>
  );
}

function LocationMarker({
  id,
  position,
  accent,
  label,
}: {
  id: string;
  position: [number, number, number];
  accent: string;
  label: string;
}) {
  const fishingActive = useFishing((s) => s.session.phase !== "idle");
  const sportsActive = useSports((s) => s.session.phase !== "idle");
  const active = useExperience((s) => s.nearbyLocationId === id);
  const marker = useRef<THREE.Group>(null);
  const visited = useExperience((state) =>
    state.visitedLocationIds.includes(id),
  );
  const markerZ = position[2];
  const markerBase = worldPoint(position[0], markerZ);
  const labelRef = useRef<HTMLDivElement>(null);
  useFrame(({ clock, camera }) => {
    const facing =
      camera.position.clone().sub(CENTER).dot(surface(position[0], markerZ)) >
      WORLD_RADIUS;
    if (labelRef.current)
      labelRef.current.style.display =
        facing && camera.position.distanceTo(markerBase) < 36 ? "" : "none";
    if (marker.current)
      marker.current.position.y =
        1.9 + Math.sin(clock.elapsedTime * 2 + position[0]) * 0.18;
  });

  if (active) return null;
  return (
    <group
      position={markerBase}
      rotation={worldSurfaceTilt(position[0], markerZ)}
      visible={!fishingActive && !sportsActive}
    >
      <group ref={marker} position={[0, 1.9, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.58, 0.13, 8, 20]} />
          <meshStandardMaterial
            color={visited ? "#4e9b72" : accent}
            emissive={visited ? "#214b36" : accent}
            emissiveIntensity={0.18}
          />
        </mesh>
        <mesh position={[0, -0.72, 0]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.23, 0.52, 8]} />
          <meshStandardMaterial color={visited ? "#4e9b72" : accent} />
        </mesh>
        {!fishingActive && !sportsActive && (
          <Html
            center
            distanceFactor={13}
            position={[0, 0.85, 0]}
            style={{ pointerEvents: "none" }}
          >
            <div
              ref={labelRef}
              className={`world-label ${visited ? "is-visited" : ""}`}
            >
              <span>{visited ? "✓" : id.replace("L", "")}</span>
              {label}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}

function BuildingLOD({ location }: { location: (typeof locations)[number] }) {
  const [visited, setVisited] = useState(false);
  const detail = useRef<THREE.Group>(null);
  const distant = useRef<THREE.Group>(null);
  const [x, , z] = location.position;
  const model = locationModels[location.kind];
  const half = footprints.find((f) => f.id === location.id)?.half;
  const center = useMemo(() => worldPoint(x, z), [x, z]);
  useFrame(({ camera }) => {
    if (!distant.current) return;
    if (!visited) {
      if (useExperience.getState().assetsLoaded && camera.position.distanceToSquared(center) < 44 ** 2) setVisited(true);
      return;
    }
    if (!detail.current) return;
    const { started, cameraMode, quality } = useExperience.getState();
    const distance = camera.position.distanceToSquared(center);
    const simplified = !started && quality === "light" && !!model && distance > 55 ** 2;
    const range = model === "walidah" ? 42 : 30;
    const near = (!started && !simplified) || cameraMode === "overview" ||
      distance < (range + (detail.current.visible ? 3 : 0)) ** 2;
    detail.current.visible = near;
    distant.current.visible = !near && (simplified || distance < 62**2);
  });
  if (!half) return <CampusBuilding location={location} />;
  return (
    <>
      {visited && <group ref={detail}>
        <CampusBuilding location={location} />
      </group>}
      <group ref={distant} position={center} rotation={worldSurfaceTilt(x, z)}>
        <group rotation={[0, location.rotation ?? 0, 0]}>
          {model ? (
            <Landmark id={model} far />
          ) : (
            <>
              {" "}
              <mesh
                position={[0, half[1] - 0.12, 0]}
                scale={[2 * half[0], 2 * half[1] + 0.24, 2 * half[2]]}
              >
                <boxGeometry />
                <meshStandardMaterial color="#f7e9cb" />
              </mesh>
              <mesh
                position={[0, 2 * half[1], 0]}
                scale={[2 * half[0] + 0.3, 0.55, 2 * half[2] + 0.3]}
              >
                <boxGeometry />
                <meshStandardMaterial color={location.accent} />
              </mesh>
            </>
          )}
        </group>
      </group>
    </>
  );
}

// The preview covers the canvas. Skip drawing incomplete geometry while
// leaving the physics loop and React commits active.
function HoldRender() {
  useFrame(() => {}, 1);
  return null;
}

function World() {
  // Commit the static colliders before mounting the player. Yield between
  // layers so the DOM can paint progress while procedural geometry is built.
  const [layer, setLayer] = useState(0);
  useEffect(() => {
    if (layer === 0) reached(55);
    if (layer === 1) reached(70);
    if (layer >= 2) return;
    const frame = requestAnimationFrame(() => setLayer(layer + 1));
    return () => cancelAnimationFrame(frame);
  }, [layer]);
  const playing = useExperience(s => s.started || s.flying);
  const overview = useExperience((s) => s.cameraMode === "overview");
  const takingPhoto=usePhoto(s=>s.mode!=="off");
  const playingSport=useSports(s=>s.session.phase!=="idle"); const fishingNow=useFishing(s=>s.session.phase!=="idle"); const labels = useExperience(s=>s.started) && !overview && !playingSport && !fishingNow && !takingPhoto;
  const light = useExperience((s) => s.quality === "light");
  return (
    <>
      <color attach="background" args={["#b9def0"]} />
      {layer < 2 && <HoldRender />}
      <GradientSky />
      {labels && (
        <fog
          attach="fog"
          args={originalLighting ? ["#b9def0", 35, 62] : ["#d6e7ec", 22, 58]}
        />
      )}
      {originalLighting ? (
        <>
          <ambientLight intensity={1.65} />
          <directionalLight
            position={[-18, 28, 16]}
            intensity={2.5}
            color="#fff1c7"
            castShadow={!overview}
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-56}
            shadow-camera-right={56}
            shadow-camera-top={56}
            shadow-camera-bottom={-56}
          />
          <hemisphereLight args={["#cfeeff", "#6c8e62", 1.1]} />
        </>
      ) : (
        light && <ContactShadows />
      )}
      <RigidBody type="fixed" colliders={false}>
        <group position={worldPoint(...stage)} rotation={worldSurfaceTilt(...stage)}>
          <CuboidCollider position={[0, 0.9, 1.78]} args={[3.92, 1.55, 2.2]} />
        </group>
        <Mading />
        <Terrain />
        <CampusRoads />
        <GlobeDistrict />
        <CampusRiver />
        <RiverBankColliders />

        <group
          position={worldPoint(0, gateZ)}
          rotation={worldSurfaceTilt(0, gateZ)}
        >
          {[-4.45, 4.45].map((x) => (
            <CuboidCollider
              key={x}
              args={[1.18, 1.55, 1.3]}
              position={[x, 1.55, 0]}
            />
          ))}
        </group>
        <CuboidCollider
          args={[1.75, 1.2, 0.78]}
          position={worldPoint(busStop.x, busStop.z, 1.2)}
          rotation={worldSurfaceTilt(busStop.x, busStop.z)}
        />
        <group
          position={worldPoint(canteen.x, canteen.z)}
          rotation={worldSurfaceTilt(canteen.x, canteen.z)}
        >
          <CuboidCollider
            args={[3.6, 1.4, 2.6]}
            position={[0, 1.4, 0]}
            rotation={[0, canteen.yaw, 0]}
          />
        </group>
        <CuboidCollider
          args={[3.4, 0.6, 1.4]}
          position={worldPoint(24, -48, 0.6)}
          rotation={worldSurfaceTilt(24, -48)}
        />
        <TrimeshCollider
          args={lakeFence}
          position={worldPoint(26, 10)}
          rotation={worldSurfaceTilt(26, 10)}
        />
        {STREET_STALLS.map((stall) => {
          const [x, , z] = stall.position;
          return (
            <group
              key={stall.kind}
              position={worldPoint(x, z)}
              rotation={worldSurfaceTilt(x, z)}
            >
              <CuboidCollider
                args={[1.08, 1.3, 0.69]}
                position={[0, 1.3, 0]}
                rotation={[0, stall.rotation, 0]}
              />
            </group>
          );
        })}

        {footprints.map(({ id, kind, half, rotation, position: [x, , z] }) => (
          <group
            key={id}
            position={worldPoint(x, z)}
            rotation={worldSurfaceTilt(x, z)}
          >
            {kind !== "siti-walidah" && <mesh
              position={[0, kind === "edutorium" ? -.99 : -.61, 0]}
              rotation={[0, rotation ?? 0, 0]}
              receiveShadow
            >
              <boxGeometry
                args={[half[0] * 2 + 0.5, kind === "edutorium" ? 2 : 1.24, half[2] * 2 + 0.5]}
              />
              <meshStandardMaterial color="#bcaa90" />
            </mesh>}
            {kind === "siti-walidah" ? (
              <ConvexHullCollider args={[podiumHull]} />
            ) : (
              <CuboidCollider
                args={half}
                position={[0, half[1], 0]}
                rotation={[0, rotation ?? 0, 0]}
              />
            )}
          </group>
        ))}
      </RigidBody>

      {layer >= 1 && <>
      {locations.map((location) => (
        <BuildingLOD key={location.id} location={location} />
      ))}
      <WalidahGrounds />
      <CampusOneGate />
      <CampusTrees />
      {!originalLighting && <NightLamps />}
      <BataraKresna />
      </>}
      {layer >= 2 && <>
      <CampusStreetStalls />
      <CampusSportsCourts />
      {playing && <Suspense fallback={null}><SportsScene /></Suspense>}
      <Nearby at={worldPoint(busStop.x, busStop.z)}><CampusBusStop /></Nearby>
      {playing && <Suspense fallback={null}><CampusLife /></Suspense>}
      {labels && (
        <>
          {locations.map((location, index) => (
            <LocationMarker
              key={`marker-${location.id}`}
              id={location.id}
              position={[entrances[index].x, 0, entrances[index].z]}
              accent={location.accent}
              label={location.mapLabel}
            />
          ))}
        </>
      )}
      <Nearby at={LAKE_ORIGIN}><FishingSpot showLabel={labels} /></Nearby>
      <Player />
      <TourRobot />
      <Multiplayer />
      {playing && <Encounters/>}
      <PhotoCamera/>
      <SceneReady />
      </>}
      {benchmark && <VisualRoute />}
      {!originalLighting && <MorningLight />}
    </>
  );
}

function SceneLoader() {
  return (
    <Html center>
      <div className="scene-loader-card" role="status" aria-label="Memuat aset">
        <div className="scene-loader-spinner" />
        <span>Menyiapkan kampus 3D...</span>
      </div>
    </Html>
  );
}

const promoMode = new URLSearchParams(window.location.search).get("promo") === "1";

function ResolutionMonitor({ cap, change }: { cap: number; change: (cap: number) => void }) {
  const budget = useMemo(() => new FrameBudget(), []);
  useFrame((_, dt) => {
    const next = budget.sample(dt, cap);
    if (next !== cap) change(next);
  });
  return null;
}

export function CampusScene() {
  const [cap, setCap] = useState(1.5);
  const photo = usePhoto(s => s.mode !== "off");
  const started=useExperience(s=>s.started);
  const [hidden,setHidden]=useState(document.hidden);
  const [compact,setCompact]=useState(window.innerWidth<800);
  useEffect(()=>{
    const visibility=()=>setHidden(document.hidden);
    const resize=()=>setCompact(window.innerWidth<800);
    document.addEventListener("visibilitychange",visibility);
    window.addEventListener("resize",resize);
    return ()=>{
      document.removeEventListener("visibilitychange",visibility);
      window.removeEventListener("resize",resize);
    }
  },[]);
  const quality = useExperience((state) => state.quality);
  // The classroom covers the campus, so only one scene renders at a time.
  const teaching = useTeaching(s => s.session.phase !== "idle");

  const adaptive = started && quality === "detail" && !benchmark && !promoMode &&
    !photo && window.devicePixelRatio > 1;
  const limit = started ? (adaptive ? cap : 1.5) : compact ? 1.2 : 1.35;

  return (
    <Canvas
      onCreated={() => reached(40)}
      shadows={quality === "detail" ? "percentage" : false}
      frameloop={(hidden&&!benchmark)||teaching?"never":"always"}
      dpr={quality==="detail"?[1,limit]:1}
      camera={{ position: [-14, 7, 59], fov: 44, near: 0.1, far: 5500 }}
      gl={{
        // MSAA is fixed at context creation. Keep quality switches on the same context.
        antialias: false,
        powerPreference: "high-performance",
      }}
    >
      {adaptive && !hidden && <ResolutionMonitor cap={cap} change={setCap} />}
      <Suspense fallback={started?<SceneLoader />:null}>
        <Physics gravity={[0, 0, 0]} timeStep={1 / 60}>
          <BuildingMaterials><Crowd><World /></Crowd></BuildingMaterials>
          {promoMode && <PromoCamera />}
        </Physics>
      </Suspense>
    </Canvas>
  );
}

type PromoShot = { eye: [number,number,number], target: [number,number,number] }
declare global {
  interface Window {
    promoShot?: PromoShot
    promoFrame?: string
  }
}

// Capture the actual WebGL pass before the browser clears its drawing buffer.
function PromoCamera() {
  useFrame(({gl, scene, camera}) => {
    const shot = window.promoShot
    if (shot) {
      camera.position.copy(worldPoint(...shot.eye))
      camera.up.copy(surface(shot.eye[0],shot.eye[1]))
      camera.lookAt(worldPoint(...shot.target))
    }
    gl.render(scene,camera)
    if (window.promoFrame === 'capture') {
      window.promoFrame = gl.domElement.toDataURL('image/jpeg', .95)
    }
  }, 1)
  return null
}
