import { Nearby } from "./Nearby";
import { Seller,Liwet } from "../street/Market";
import {useFrame} from "@react-three/fiber";
import {useRef} from "react";
import {netMotion} from "../sports/flight";
import {Basketball} from "../sports/SportsScene";
import {Resident} from "../crowd/Crowd";
import type {Role} from "../crowd/routes";
import { SoccerPitch, SoccerGoal, goalZ } from "./SoccerPitch";
import { BasketballFloor } from "./BasketballFloor";
import { Groves } from "./Groves";
import { canteen, coffee, gateZ, kiosks, westProps } from "../data/roadNetwork";
import {locationModels} from "./landmarkGeometry";
import {Landmark} from "./Landmark";
import { RoundedBox } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import type { CampusLocation } from "../types";
import { worldSurfaceTilt, worldPoint } from "../worldGeometry";
import { courtOrigin, courtRotation } from "../sports/geometry";
import { useSports } from "../sports/useSports";
import { PolyforkModel, type PolyforkModelId } from "./PolyforkModel";


function Box({
  position,
  scale,
  color,
  radius = 0.12,
}: {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  radius?: number;
}) {
  return (
    <RoundedBox position={position} args={scale} radius={radius} smoothness={1} castShadow receiveShadow>
      <meshStandardMaterial color={color} flatShading roughness={0.85} />
    </RoundedBox>
  );
}

export function CampusOneGate() {
  return (
    <group position={worldPoint(0, gateZ)} rotation={worldSurfaceTilt(0, gateZ)}>
      <Landmark id="gate" />
    </group>
  );
}

function ILoveFkipLandmark() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1400;
    canvas.height = 280;
    const context = canvas.getContext("2d");
    if (context) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.textAlign = "left";
      context.textBaseline = "middle";
      context.font = "900 230px Arial, sans-serif";
      context.fillStyle = "#c92032";
      context.fillText("I", 22, 142);

      context.beginPath();
      context.moveTo(205, 237);
      context.bezierCurveTo(35, 120, 95, 25, 205, 82);
      context.bezierCurveTo(315, 25, 375, 120, 205, 237);
      context.fill();

      context.fillStyle = "#f8f8f3";
      context.fillText("FKIP", 355, 142);
      context.fillStyle = "#c92032";
      context.fillText("UMS", 850, 142);
    }
    const landmarkTexture = new THREE.CanvasTexture(canvas);
    landmarkTexture.colorSpace = THREE.SRGBColorSpace;
    landmarkTexture.anisotropy = 4;
    return landmarkTexture;
  }, []);

  return (
    <group position={[-1.95, 0, 3.4]} scale={0.42}>
      <Box position={[0, 0.16, 0]} scale={[7.6, 0.32, 0.7]} color="#4d555b" radius={0.04} />
      {[-3.35, -2.05, -0.65, 0.75, 2.15, 3.35].map((x) => (
        <mesh key={x} position={[x, 0.92, -0.05]} castShadow>
          <cylinderGeometry args={[0.045, 0.055, 1.5, 6]} />
          <meshStandardMaterial color="#30383e" roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 1.38, 0.08]} castShadow>
        <planeGeometry args={[7.4, 1.48]} />
        <meshBasicMaterial map={texture} transparent alphaTest={0.05} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function StudyTable({ x, students }: { x: number; students: [Role, Role, Role] }) {
  return (
    <group position={[x, 0.14, 6.35]}>
      <PolyforkModel id="seminar-table-3c1cf6" />
      <group position={[-0.75, 0.4, 0.9]}><Resident role={students[0]} yaw={Math.PI} /></group>
      <group position={[0.75, 0.4, 0.9]}><Resident role={students[1]} yaw={Math.PI} /></group>
      <group position={[0, 0.4, -0.9]}><Resident role={students[2]} yaw={0} /></group>
      {[-0.72, 0.05, 0.72].map((laptopX, index) => (
        <PolyforkModel
          key={laptopX}
          id="laptop-e775ba"
          position={[laptopX, 0.76, index === 1 ? -0.2 : 0.2]}
          rotation={[0, index === 1 ? 0 : Math.PI, 0]}
        />
      ))}
    </group>
  );
}

function OutdoorCoworkingSpace() {
  return (
    <group position={[0, 0, -6.35]}>
      <Box position={[0, 0.07, 6.35]} scale={[7.7, 0.14, 3.8]} color="#d9d1bc" radius={0.1} />
      {[-2.4, 0, 2.4].map((x) => (
        <PolyforkModel
          key={`pergola-bay-${x}`}
          id="pergola-bay-module-1ad452"
          position={[x, 0.14, 6.35]}
        />
      ))}
      <StudyTable x={-2} students={["student", "scarf", "hoodie"]} />
      <StudyTable x={2} students={["pupil", "lecturer", "visitor"]} />
      {[-0.9, 0, 0.9].map((x) => (
        <PolyforkModel
          key={`coworking-planter-${x}`}
          id="campus-planter-box-10970a"
          position={[x, 0.14, 8.05]}
        />
      ))}
    </group>
  );
}

type StreetStallKind = "liwet" | "tea" | "angkringan" | "coffee" | "batik";

export const STREET_STALLS: Array<{
  kind: StreetStallKind;
  label: string;
  position: [number, number, number];
  rotation: number;
}> = [
  { kind: "liwet", label: "NASI LIWET", position: [...kiosks.liwet], rotation: Math.PI },
  { kind: "tea", label: "ES TEH SOLO", position: [...kiosks.tea], rotation: Math.PI },
  { kind: "angkringan", label: "ANGKRINGAN", position: [...kiosks.angkringan], rotation: Math.PI },
  { kind: "coffee", label: "ES KOPI", position: [coffee.x, 0, coffee.z], rotation: coffee.yaw },
  { kind: "batik", label: "KULINER NUSANTARA", position: [...kiosks.batik], rotation: 0 },
];

function StallSign({ label, color, board }: { label: string; color: string; board: Board }) {
  const [x, y, z, width, height] = board;
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle = color;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.strokeStyle = "#f8e8b5";
      context.lineWidth = 10;
      context.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
      context.fillStyle = "#fff9e9";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "800 54px Arial, sans-serif";
      context.fillText(label, canvas.width / 2, canvas.height / 2, 440);
    }
    const sign = new THREE.CanvasTexture(canvas);
    sign.colorSpace = THREE.SRGBColorSpace;
    return sign;
  }, [color, label]);

  return (
    <mesh position={[x, y, z + 0.012]}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

// Calibrated Gambar_Papan mesh centres and sizes in metres.
type Board = [x: number, y: number, z: number, width: number, height: number];
const STALL_MODELS: Record<Exclude<StreetStallKind,"liwet">, { id: PolyforkModelId; board: Board }> = {
  coffee: { id: "stand-kopi-susu", board: [0, 2.3, 0.43, 1.32, 0.3] },
  angkringan: { id: "angkringan-jogja", board: [0, 1.67, 0.77, 1.05, 0.22] },
  tea: { id: "gerobak-es-teh", board: [0, 1.685, 0.37, 1.4, 0.19] },
  batik: { id: "stand-bazar-bambu", board: [-0.045, 1.435, 1.26, 1.33, 0.23] },
};

export function StreetStall({ kind, label }: { kind: StreetStallKind; label: string }) {
  if(kind==="liwet") return <Liwet/>;
  const theme = kind === "tea" ? "#19967b" : kind === "coffee" ? "#704637" : kind === "batik" ? "#315d88" : "#9b4e36";
  const model = STALL_MODELS[kind];

  return (
    <group>
      <PolyforkModel id={model.id} />
      {kind !== "batik" && <group position={kind==="coffee"?[0,0,coffee.sellerZ]:kind==="tea"?[-.24,0,-.44]:[.38,0,-.43]}>
        <Seller role={kind==="tea"?"scarf":kind==="coffee"?"visitor":"vendor"}/>
      </group>}
      <StallSign label={label} color={theme} board={model.board} />
    </group>
  );
}

export function CampusStreetStalls() {
  const localProps: { id: PolyforkModelId; x: number; z: number; rot: number }[] = [
    ...westProps,
    { id: "gerobak-gorengan", x: -6.4, z: 22.5, rot: Math.PI / 2 },
    { id: "mobil-ambulans", x: 16.8, z: -42.4, rot: 0 },
    { id: "pohon-kelapa", x: 21.5, z: 14.5, rot: 1.1 },
    { id: "kucing-oren", x: -6.8, z: 3.4, rot: 0.9 },
  ];

  return (
    <group>
      {STREET_STALLS.map((stall) => {
        const [x, , z] = stall.position;
        return (
          <group key={stall.kind} position={worldPoint(x,z)} rotation={worldSurfaceTilt(x, z)}>
            <group rotation={[0, stall.rotation, 0]}>
              <Nearby at={worldPoint(x,z)}><StreetStall kind={stall.kind} label={stall.label} /></Nearby>
            </group>
          </group>
        );
      })}
      {localProps.map((item) => (
        <group
          key={`${item.id}-${item.x}-${item.z}`}
          position={worldPoint(item.x, item.z)}
          rotation={worldSurfaceTilt(item.x, item.z)}
        >
          <group rotation={[0, item.rot, 0]}>
            <Nearby at={worldPoint(item.x,item.z)}><PolyforkModel id={item.id} /></Nearby>
          </group>
        </group>
      ))}
    </group>
  );
}

export function CampusBuilding({ location }: { location: CampusLocation }) {
  let building: React.ReactNode;

  const model=locationModels[location.kind];
  if(model) {
    building = <>
      <Landmark id={model}/>
      {model==="c" && <ILoveFkipLandmark/>}
    </>;
  }
  return (
    <group
      position={worldPoint(location.position[0],location.position[2])}
      rotation={worldSurfaceTilt(location.position[0], location.position[2])}
    >
      <group rotation={[0, location.rotation ?? 0, 0]}>{building}</group>
    </group>
  );
}


function BasketballHoop({ z, rotationY = 0 }: { z: number; rotationY?: number }) {
  const net=useRef<THREE.Object3D|null>(null);
  useFrame(()=>{
    if(!net.current||z>0)return;
    const stretch=netMotion("basket")*.26;
    net.current.scale.y=1+stretch;
    net.current.position.y=-2.39*stretch;
  });
  return (
    <group position={[0, 0.1, z]} rotation={[0, rotationY, 0]}>
      <PolyforkModel id="yard-basketball-post-b71ee3" onSceneReady={obj=>{net.current=obj.getObjectByName("net-mesh")??null}}/>
    </group>
  );
}

export function CampusSportsCourts() {
  const activeKind = useSports(s => s.session.phase === 'idle' ? null : s.session.kind);
  return (
    <group>
      <group position={courtOrigin("soccer")} quaternion={courtRotation("soccer")}>
        <SoccerPitch />
        <SoccerGoal z={-goalZ} />
        {activeKind!=="soccer"&&<SoccerGoal z={goalZ} rotationY={Math.PI} />}
        {activeKind !== 'soccer' && (
          <Nearby at={courtOrigin("soccer")}><PolyforkModel id="match-ball-0e675d" position={[0.3, 0.1, 1.2]} /></Nearby>
        )}
      </group>

      <group position={courtOrigin("basket")} quaternion={courtRotation("basket")}>
        <BasketballFloor />
        <Nearby at={courtOrigin("basket")}>
        <BasketballHoop z={-4.72} />
        {activeKind!=="basket"&&<BasketballHoop z={4.72} rotationY={Math.PI} />}
        </Nearby>
        {activeKind !== 'basket' && <group position={[-.8,.255,-.6]}><Basketball/></group>}
      </group>
    </group>
  );
}

export function CampusTrees() {
  return <>
    <Groves />
    <group position={worldPoint(canteen.x, canteen.z)} rotation={worldSurfaceTilt(canteen.x, canteen.z)}>
      <group rotation={[0, canteen.yaw, 0]}>
        <mesh position={[0,-.45,0]}><boxGeometry args={[7.2,1,5.8]}/><meshStandardMaterial color="#ad9779"/></mesh>
        <Landmark id="kantin"/>
      </group>
    </group>
    <group position={worldPoint(24,-48)} rotation={worldSurfaceTilt(24,-48)}>
      <Nearby at={worldPoint(24,-48)}><OutdoorCoworkingSpace/></Nearby>
    </group>
  </>;
}
