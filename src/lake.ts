import { CatmullRomCurve3, Vector3 } from "three";
import { WORLD_RADIUS } from "./worldGeometry";

// Local tangent coordinates. Leave the eastern sidewalk clear, taper
// along the northern road and curve back into the dock at the south.
const curve = new CatmullRomCurve3([
  [0, 6.6], [2.6, 8.2], [4.5, 7.1], [4.45, 3.5],
  [4, 0.8], [4.15, -3], [3.1, -4.45], [-0.6, -5.25],
  [-5.7, -6.2], [-7.2, -4.6], [-6.9, -1.4], [-6.6, 2],
  [-5.5, 5.6], [-3.5, 6.7],
].map(([x,z]) => new Vector3(x,0,z)), true);
export const shore = curve.getSpacedPoints(80).slice(0,-1);
export function groundY(x: number, z: number) {
  return Math.sqrt(WORLD_RADIUS ** 2 - x*x - z*z) - WORLD_RADIUS;
}
export const dockDrop = groundY(0, 7.5) + 0.13;
export const floatDrop = groundY(0, 4.8);

// A closed vertical fence follows the same concave shoreline as the mesh.
const vertices: number[] = [], indices: number[] = [];
shore.forEach(({x,z}, i) => {
  const a = 2*i, b = (a+2) % (shore.length*2);
  vertices.push(x,-2,z, x,2,z);
  indices.push(a,b,a+1, b,b+1,a+1);
});
export const lakeFence: [Float32Array, Uint32Array] = [
  new Float32Array(vertices), new Uint32Array(indices),
];
