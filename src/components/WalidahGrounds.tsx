import { addSteps } from "./walidahSteps";
import { useMemo } from "react";
import { DoubleSide, Euler, Vector3 } from "three";
import { worldPoint, worldSurfaceTilt } from "../worldGeometry";
import { riverZ } from "../data/roadNetwork";
import { Facade } from "./landmarkGeometry";
import { Sign } from "./Landmark";

type Point = [number, number, number];

const origin = worldPoint(12, 15);
const tilt = new Euler(...worldSurfaceTilt(12, 15));
export const flagSites = Array.from({ length: 14 }, (_, i) => {
  const x = 6.1 + i * 0.91 + (i >= 7 ? 1 : 0);
  return { x, z: riverZ(x) - 4.1 };
});
export function groundsGeometry() {
  const m = new Facade();
  addSteps(m);
  const v = new Vector3();
  function transform(first: number, base: Vector3, rotation: Euler) {
    for (let j = first; j < m.positions.length; j += 3)
      v.fromArray(m.positions, j)
        .applyEuler(rotation)
        .add(base)
        .toArray(m.positions, j);
  }
  transform(0, origin, tilt);
  // Keep the lawn close to the terrain, leaving the paved approach at z=25 clear.
  const ground = (x: number, z: number): Point =>
    worldPoint(x, z, 0.045).toArray();
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 8; j++) {
      const x = 6.5 + i,
        z = 25.9 + j * 0.9;
      m.quad(
        ground(x, z),
        ground(x, z + 0.9),
        ground(x + 1, z + 0.9),
        ground(x + 1, z),
        i % 2 ? "#81ad58" : "#79a653",
      );
    }
  function pole(x: number, z: number, h: number, colors: string[]) {
    const start = m.positions.length;
    m.box([0, 0.093, 0], 0.31, 0.22, 0.31, "#aeb1a9");
    m.box([0, h / 2, 0], 0.043, h, 0.043, "#c4cbd0");
    m.box([0, h, 0], 0.08, 0.09, 0.08, "#e3bc56");
    const width = h * 0.257;
    const edge = (i: number, j: number): Point => [
      (i * width) / 6,
      h - 0.12 - (j * width * 0.57) / colors.length - 0.11 * Math.sin(i * 0.42),
      0.11 * Math.sin(i * 1.4 + x),
    ];
    colors.forEach((color, j) => {
      for (let i = 0; i < 6; i++)
        m.quad(
          edge(i, j),
          edge(i, j + 1),
          edge(i + 1, j + 1),
          edge(i + 1, j),
          color,
        );
    });
    transform(start, worldPoint(x, z), new Euler(...worldSurfaceTilt(x, z)));
  }
  const palette = ["#cc3039", "#174784", "#efbb35", "#19765e"];
  flagSites.forEach(({ x, z }, i) => pole(x, z, 2.85, [palette[i % 4]]));
  pole(12.5, 29.7, 4.5, ["#e22032", "#fff"]);
  return m.finish();
}
export function WalidahGrounds() {
  const geometry = useMemo(groundsGeometry, []);
  return (
    <group name="Lapangan Siti Walidah">
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial side={DoubleSide} vertexColors roughness={0.82} />
      </mesh>
      <group
        position={worldPoint(12.5, 34)}
        rotation={worldSurfaceTilt(12.5, 34)}
      >
        <mesh position={[0, -0.19, 0]} receiveShadow>
          <boxGeometry args={[12.1, 1, 0.25]} />
          <meshStandardMaterial color="#858782" />
        </mesh>
        <Sign id="riverside" />
      </group>
    </group>
  );
}
