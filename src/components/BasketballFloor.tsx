import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

// Draw in court metres. The texture is on the floor itself so thin lines
// remain visible at overview distance without competing depth layers.
function floorTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 896;
  canvas.height = 1408;
  const c = canvas.getContext("2d")!;
  c.scale(128, 128);
  c.translate(3.5, 5.5);
  c.fillStyle = "#183f68";
  c.fillRect(-3.5, -5.5, 7, 11);
  c.fillStyle = "#3186b8";
  c.fillRect(-3.2, -5.15, 6.4, 10.3);
  c.strokeStyle = "#fff8df";
  c.lineWidth = 0.075;
  function arc(x: number, z: number, r: number, start = 0, end = Math.PI * 2) {
    c.beginPath();
    c.arc(x, z, r, start, end);
    c.stroke();
  }
  for (let i = 0; i < 2; i++) {
    c.save();
    c.rotate(i * Math.PI);
    c.fillStyle = "#d86138";
    c.fillRect(-1, -5.15, 2, 2.28);
    c.strokeRect(-1, -5.15, 2, 2.28);
    arc(0, -2.87, 0.79, 0, Math.PI);
    c.setLineDash([0.15, 0.12]);
    arc(0, -2.87, 0.79, Math.PI, 2 * Math.PI);
    c.setLineDash([]);
    arc(0, -4.37, 0.53, 0, Math.PI);
    arc(0, -4.37, 2.69, 0, Math.PI);
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(side * 2.69, -5.15);
      c.lineTo(side * 2.69, -4.37);
      for (const y of [-4.5, -4.08, -3.66]) {
        c.moveTo(side, y);
        c.lineTo(side * 1.18, y);
      }
      c.stroke();
    }
    c.restore();
  }
  c.strokeRect(-3.2, -5.15, 6.4, 10.3);
  c.fillStyle = "#174876";
  arc(0, 0, 0.77);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(-3.2, 0);
  c.lineTo(3.2, 0);
  c.stroke();
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export function BasketballFloor() {
  const map = useMemo(floorTexture, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <>
      <mesh position={[0, -0.36, 0]}>
        <boxGeometry args={[7, 0.9, 11]} />
        <meshStandardMaterial color="#546876" />
      </mesh>
      <mesh
        position={[0, 0.1, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[7, 11]} />
        <meshStandardMaterial map={map} roughness={0.9} />
      </mesh>
    </>
  );
}
