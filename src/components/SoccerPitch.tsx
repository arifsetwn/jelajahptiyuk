import {useFrame} from "@react-three/fiber";
import {netMotion} from "../sports/flight";
import {useRef} from "react";
import type {Mesh} from "three";
import { Facade } from "./landmarkGeometry";
import { useMemo, useEffect } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

export const goalZ = 5.18;

function pitchTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 948;
  canvas.height = 1408;
  const c = canvas.getContext("2d")!;
  c.translate(canvas.width / 2, canvas.height / 2);
  c.scale(canvas.width / 7.4, canvas.height / 11);
  const edge = 3.43;
  c.fillStyle = "#237548";
  c.fillRect(-3.7, -5.5, 7.4, 11);
  for (let i = 0; i < 10; i++) {
    c.fillStyle = i % 2 ? "#409e59" : "#369253";
    c.fillRect(-edge, -goalZ + (i * goalZ) / 5, edge * 2, goalZ / 5 + 0.01);
  }
  c.strokeStyle = c.fillStyle = "#fffef0";
  c.lineWidth = 0.072;
  function arc(x: number, z: number, r: number, start = 0, end = 2 * Math.PI) {
    c.beginPath();
    c.arc(x, z, r, start, end);
    if (r < 0.1) c.fill();
    else c.stroke();
  }
  c.strokeRect(-edge, -goalZ, edge * 2, goalZ * 2);
  c.beginPath();
  c.moveTo(-edge, 0);
  c.lineTo(edge, 0);
  c.stroke();
  arc(0, 0, 1);
  arc(0, 0, 0.09);
  for (let i = 0; i < 2; i++) {
    c.strokeRect(-2.23, -goalZ, 4.46, 1.82);
    c.strokeRect(-1.63, -goalZ, 3.26, 0.65);
    const spot = -goalZ + 1.2;
    arc(0, spot, 0.085);
    const angle = Math.asin(0.62);
    arc(0, spot, 1, angle, Math.PI - angle);
    arc(-edge, -goalZ, 0.28, 0, Math.PI / 2);
    arc(edge, -goalZ, 0.28, Math.PI / 2, Math.PI);
    c.rotate(Math.PI);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function SoccerPitch() {
  const map = useMemo(pitchTexture, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <>
      <mesh position={[0, -0.36, 0]}>
        <boxGeometry args={[7.4, 0.9, 11]} />
        <meshStandardMaterial color="#387647" />
      </mesh>
      <mesh
        position={[0, 0.1, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[7.4, 11]} />
        <meshStandardMaterial map={map} roughness={1} />
      </mesh>
    </>
  );
}

function buildGoal() {
  const m = new Facade();
  const post = "#ffffff",
    net = "#c6dfda";
  for (const x of [-1.5, 1.5]) {
    m.box([x, 0.6, 0], 0.075, 1.2, 0.075, post);
    m.beam([x, 1.2, 0], [x, 0, -0.32], 0.038, post);
  }
  m.box([0, 1.2, 0], 3.075, 0.075, 0.075, post);
  m.box([0, 0.02, -0.32], 3, 0.04, 0.04, post);
  for (let i = -9; i <= 9; i++)
    m.beam([i * 0.15, 0, -0.32], [i * 0.15, 1.2, 0], 0.012, net);
  for (let i = 1; i < 8; i++)
    m.box([0, i * 0.15, -0.32 + i * 0.04], 3, 0.012, 0.012, net);
  return m.finish();
}

export function SoccerGoal({
  z,
  rotationY = 0,
}: {
  z: number;
  rotationY?: number;
}) {
  const goal = useMemo(buildGoal, []);
  const net=useRef<Mesh>(null);
  useFrame(()=>{if(net.current&&z<0)net.current.scale.z=1+netMotion("soccer")*.85});
  return (
    <mesh
      position={[0, 0.1, z]}
      rotation={[0, rotationY, 0]}
      ref={net} geometry={goal}
      castShadow
    >
      <meshStandardMaterial vertexColors />
    </mesh>
  );
}
