import { legacySurfaces } from "../data/visualMode";
import { SurfaceMaterial } from "./SurfaceMaterial";
import { useMemo } from "react";
import { Color, Float32BufferAttribute } from "three";
import { channelTerrain } from "./riverGeometry";
import {
  edges,
  roadLength,
  roadPoint,
  isCampusLane,
} from "../data/roadNetwork";
import { CENTER, WORLD_RADIUS } from "../worldGeometry";

// Deterministic field parcels and scattered groves beyond the campus corridor.

export function Terrain() {
  const land = useMemo(() => {
    const { sphere, banks } = channelTerrain();
    const pos = sphere.getAttribute("position");
    const uv = sphere.getAttribute("uv");
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * 42, uv.getY(i) * 21);
    const colors = [];
    // Sample road margins once in globe coordinates, including the Solo chart.
    const margins = edges.flatMap(([a, b]) => {
      const count = Math.ceil(roadLength(a, b) / 1.5);
      const width = isCampusLane(a, b) ? 2.25 : 4.8;
      return Array.from({ length: count + 1 }, (_, i) => ({
        point: roadPoint(a, b, i / count).multiplyScalar(WORLD_RADIUS),
        width,
      }));
    });
    const soil = new Color("#b7a278");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i),
        y = pos.getY(i);
      if (banks.has(i)) {
        colors.push(...new Color("#906f52").toArray());
        continue;
      }
      const field = new Color("#77975a").lerp(
        new Color("#b3bd78"),
        0.5 +
          0.24 * Math.sin(x * 0.19 + y * 0.09) +
          0.23 * Math.cos(z * 0.23 - x * 0.12),
      );
      let gap = 3;
      for (const { point, width } of margins) {
        if (Math.abs(point.x - x) > width + 3) continue;
        const d2 = (point.x - x) ** 2 + (point.y - y) ** 2 + (point.z - z) ** 2;
        if (d2 < (width + gap) ** 2) gap = Math.sqrt(d2) - width;
      }
      field.lerp(soil, 0.48 * Math.max(0, 1 - Math.max(0, gap) / 2.4));
      colors.push(...field.toArray());
    }
    sphere.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return sphere;
  }, []);
  return (
    <mesh geometry={land} position={CENTER} renderOrder={1} receiveShadow>
      {legacySurfaces ? (
        <meshStandardMaterial vertexColors roughness={1} flatShading />
      ) : (
        <SurfaceMaterial kind="grass" />
      )}
    </mesh>
  );
}
