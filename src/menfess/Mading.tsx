import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider } from "@react-three/rapier";
import { CanvasTexture, Group, SRGBColorSpace } from "three";
import { worldPoint, worldSurfaceTilt } from "../worldGeometry";
export const boardSpot = worldPoint(-6, 4.6, 0.94);
function sign() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#143263";
  ctx.fillRect(0, 0, 768, 128);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffdf55";
  ctx.font = "bold 75px sans-serif";
  ctx.fillText("MENFESS PTI", 384, 92);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
export function Mading() {
  const texture = useMemo(sign, []);
  useEffect(() => () => texture.dispose(), [texture]);
  const papers = useRef<Group>(null);
  const reduced = useMemo(
    () => matchMedia("(prefers-reduced-motion: reduce)"),
    [],
  );
  useFrame(({ clock, camera }) => {
    if (
      !papers.current ||
      reduced.matches ||
      camera.position.distanceToSquared(boardSpot) > 625
    )
      return;
    papers.current.children.forEach(
      (p, i) =>
        (p.rotation.x = -0.12 - 0.11 * Math.sin(clock.elapsedTime * 2 + i)),
    );
  });
  return (
    <group position={worldPoint(-6, 4.6)} rotation={worldSurfaceTilt(-6, 4.6)}>
      <group rotation={[0, 1.9, 0]}>
        <CuboidCollider args={[1.3, 1.25, 0.16]} position={[0, 1.25, 0]} />
        {[-1, 1].map((x) => (
          <mesh key={x} position={[x, 0.64, 0]} castShadow>
            <boxGeometry args={[0.12, 1.5, 0.12]} />
            <meshStandardMaterial color="#663e28" />
          </mesh>
        ))}
        <mesh position={[0, 1.62, 0]} castShadow>
          <boxGeometry args={[2.6, 1.76, 0.18]} />
          <meshStandardMaterial color="#824e2c" />
        </mesh>
        <mesh position={[0, 1.45, 0.1]}>
          <boxGeometry args={[2.45, 1.23, 0.04]} />
          <meshStandardMaterial color="#d9a369" />
        </mesh>
        <mesh position={[0, 2.26, 0.13]}>
          <planeGeometry args={[2.45, 0.4]} />
          <meshBasicMaterial map={texture} />
        </mesh>
        <group ref={papers}>
          {Array.from({ length: 10 }, (_, i) => (
            <group
              key={i}
              position={[
                ((i % 5) - 2) * 0.47,
                1.97 - Math.floor(i / 5) * 0.56,
                0.14,
              ]}
              rotation={[0, 0, 0.14 * Math.cos(i * 2)]}
            >
              <mesh position={[0, -0.21, 0]}>
                <boxGeometry args={[0.39, 0.43, 0.015]} />
                <meshStandardMaterial
                  color={
                    ["#ffe25b", "#ffabbc", "#89dbfb", "#adeda1", "#e0b9ff"][
                      (i * 3) % 5
                    ]
                  }
                />
              </mesh>
              <mesh position={[0, -0.045, 0.018]}>
                <sphereGeometry args={[0.026, 6, 4]} />
                <meshStandardMaterial color="#b62931" />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
