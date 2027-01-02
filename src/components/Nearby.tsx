import { useFrame } from "@react-three/fiber";
import { Suspense, useState, type ReactNode } from "react";
import type { Vector3 } from "three";
import { useExperience } from "../store/useExperience";

// Keep visited scenery mounted so a camera turn never reloads an asset.
export function Nearby({ at, radius = 32, children, fallback = null }: {
  at: Vector3; radius?: number; children: ReactNode; fallback?: ReactNode;
}) {
  const [seen, setSeen] = useState(false);
  useFrame(({ camera }) => {
    if (seen) return;
    const { started, flying } = useExperience.getState();
    if ((started || flying) && camera.position.distanceToSquared(at) < radius ** 2)
      setSeen(true);
  });
  return seen ? <Suspense fallback={fallback}>{children}</Suspense> : fallback;
}
