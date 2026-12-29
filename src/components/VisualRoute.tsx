import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Vector3 } from "three";
import { surface, atHeight, surfaceFrame } from "../worldGeometry";
import { useExperience } from "../store/useExperience";

const stops = [
  [0, 32, 0, 4, 11, 1.9],
  [12, 15, 3, 6, 19, 3.5],
  [26, 10, -5, 6, 14, 0.8],
  [11, 6, -4, 4, 15, 2.3],
  [-23, 0, -22, 16, 5, 2],
].map(([x, z, dx, h, dz, y], i) => {
  const n = surface(x, z, i >= 3),
    frame = surfaceFrame(n);
  return {
    eye: new Vector3(dx, h, dz).applyQuaternion(frame).add(atHeight(n)),
    target: atHeight(n, y),
    up: n,
  };
});
export function VisualRoute() {
  const ready = useRef(0);
  useFrame(({ camera, gl }) => {
    if (!useExperience.getState().assetsLoaded) return;
    const now = performance.now();
    if (!ready.current) ready.current = now;
    const seconds = (now - ready.current) / 1000 - 6;
    const index = seconds < 0 ? 0 : Math.floor(seconds / 12) % 5;
    const stop = stops[index];
    camera.up.copy(stop.up);
    camera.position.copy(stop.eye);
    if (seconds >= 0 && seconds < 60)
      camera.position.lerp(
        stop.target,
        0.15 * (1 - Math.cos((seconds * Math.PI) / 6)),
      );
    camera.lookAt(stop.target);
    const { calls, triangles } = gl.info.render;
    const canvas = gl.domElement;
    const stats = {
      now,
      ready: ready.current,
      seconds,
      index,
      calls,
      triangles,
      textures: gl.info.memory.textures,
    };
    canvas.dispatchEvent(
      new CustomEvent("visual-frame", { detail: stats, bubbles: true }),
    );
  });
  return null;
}
