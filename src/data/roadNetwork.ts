import { Vector3 } from "three";
import { surface, HALF_CIRCLE, WORLD_RADIUS } from "../worldGeometry";
import { locations } from "./locations";

export const gateZ = 31.5;
const turnZ = 27.5;
export const nodes = {
  nw: [0, -64],
  west: [0, -34],
  book: [0, -5],
  gate: [0, 48],
  leftNorth: [-41, -64],
  leftWest: [-41, -34],
  leftBook: [-41, -12],
  facultyNorth: [-20, -12],
  facultySouth: [-20, turnZ],
  facultyEntry: [0, turnZ],
  leftGate: [-41, 48],
  ne: [36, -64],
  east: [36, -34],
  lake: [36, -5],
  south: [36, 48],
  market: [0, 19],
  palace: [36, 19],
  mosque: [36, -26],
  lodge: [0, -26],
} as const;
export type NodeId = keyof typeof nodes;
export const soloLoop: NodeId[] = ["market", "palace", "mosque", "lodge"];
// Closed through-service across both charts. Repeat connectors to avoid U-turns.
export const busLoop: NodeId[] = [
  "nw", "ne", "east", "lake", "south", "gate", "leftGate", "leftBook",
  "leftWest", "leftNorth", "leftGate", "gate", "facultyEntry", "book",
  "west", "nw", "market", "palace", "mosque", "lodge", "gate", "south",
  "mosque", "lodge", "market", "palace", "ne", "nw", "leftNorth", "leftWest", "west", "east",
  "lake", "book", "facultyNorth", "leftBook", "leftWest", "leftNorth",
];
export const campusLoop: NodeId[] = [
  "nw",
  "ne",
  "east",
  "lake",
  "south",
  "gate",
  "leftGate",
  "leftBook",
  "leftWest",
  "leftNorth",
];
export const tour: NodeId[] = [
  "gate",
  "facultyEntry",
  "book",
  "west",
  "nw",
  "market",
  "lodge",
];
export const soloPlots = [
  {
    model: "pasar",
    name: "Pasar Gede",
    x: 11.35,
    z: 4.6,
    w: 12,
    d: 8,
    h: 6,
    road: 19,
  },
  {
    model: "keraton",
    name: "Keraton Surakarta",
    x: 24.45,
    z: 4.1,
    w: 11.8,
    d: 8.8,
    h: 6,
    road: 19,
  },
  {
    model: "agung",
    name: "Masjid Agung Surakarta",
    x: 23.6,
    z: -11.25,
    w: 11,
    d: 9.2,
    h: 8,
    road: -26,
  },
  {
    model: "loji",
    name: "Loji Gandrung",
    x: 11,
    z: -13,
    w: 11,
    d: 7,
    h: 6.2,
    road: -26,
  },
  {
    model: "pura",
    name: "Pura Mangkunegaran",
    x: 24,
    z: -42,
    w: 12,
    d: 9,
    h: 6.4,
    road: -26,
  },
  {
    model: "manahan",
    name: "Stadion Manahan",
    x: -23,
    z: 0,
    w: 21,
    d: 26,
    h: 6.2,
    road: nodes.leftGate[0],
  },
] as const;

export const stadiumScale = 2;
export const statueNormal = surface(...nodes.market, true);
export function soloYaw(site: (typeof soloPlots)[number]) {
  return site.model === "manahan"
    ? -Math.PI / 2
    : site.road < site.z
      ? Math.PI
      : 0;
}

export const loopEdges = (loop: NodeId[]) =>
  loop.map((a, i): [NodeId, NodeId] => [a, loop[(i + 1) % loop.length]]);
export const edges: [NodeId, NodeId][] = [
  ...loopEdges(campusLoop),
  ...loopEdges(tour),
  ...loopEdges(soloLoop).slice(0, 3),
  // Complete both latitude rings across the far side of the globe.
  ["leftGate", "leftNorth"],
  ["ne", "palace"],
  ["south", "mosque"],
  ["leftWest", "west"],
  ["west", "east"],
  ["leftBook", "facultyNorth"],
  ["facultyNorth", "book"],
  ["facultyNorth", "facultySouth"],
  ["facultySouth", "facultyEntry"],
  ["book", "lake"],
];
export function isCampusLane(a: NodeId, b: NodeId) {
  return a === "facultySouth" || b === "facultySouth";
}
export function nodeNormal(id: NodeId) {
  const [x, z] = nodes[id];
  return surface(x, z, soloLoop.includes(id));
}
function deltaZ(a: NodeId, b: NodeId) {
  const d =
    nodes[b][1] -
    nodes[a][1] +
    (Number(soloLoop.includes(b)) - Number(soloLoop.includes(a))) * HALF_CIRCLE;
  return d - Math.round(d / (2 * HALF_CIRCLE)) * 2 * HALF_CIRCLE;
}
export function roadPoint(a: NodeId, b: NodeId, t: number) {
  const [x, z] = nodes[a];
  return surface(
    x + (nodes[b][0] - x) * t,
    z + deltaZ(a, b) * t,
    soloLoop.includes(a),
  );
}
export function roadLength(a: NodeId, b: NodeId) {
  const x = nodes[a][0];
  const dx = nodes[b][0] - x,
    dz = deltaZ(a, b);
  if (!dx || !dz) return Math.hypot(dx, dz * Math.cos(x / WORLD_RADIUS));
  // The diagonal street changes latitude, so its longitudinal scale varies.
  let distance = 0;
  for (let i = 0; i < 32; i++) {
    const midX = x + (dx * (i + 0.5)) / 32;
    distance += Math.hypot(dx, dz * Math.cos(midX / WORLD_RADIUS)) / 32;
  }
  return distance;
}
export function routeSegments(loop: NodeId[]) {
  return loopEdges(loop).map(([a, b]) => ({ a, b, length: roadLength(a, b) }));
}

type Route = ReturnType<typeof routeSegments>;

function lanePoint(edge: Route[number], s: number, lane: number) {
  const { a, b, length } = edge;
  const t = s / length;
  const normal = roadPoint(a, b, t);
  const left = roadPoint(a, b, t + 0.0001)
    .cross(normal)
    .normalize();
  return normal.addScaledVector(left, lane / WORLD_RADIUS).normalize();
}

// Blend the extensions of both lanes around a junction. Vehicles never jump
// sideways when their heading changes by 90 degrees.
function sampleRoute(route: Route, distance: number, lane: number) {
  const total = route.reduce((sum, e) => sum + e.length, 0);
  let s = ((distance % total) + total) % total;
  const bend = 4;
  for (let i = 0; i < route.length; i++) {
    const edge = route[i];
    if (s < edge.length) {
      if (s >= bend && s <= edge.length - bend) return lanePoint(edge, s, lane);
      const j = s < bend ? i : (i + 1) % route.length;
      const prev = route[(j + route.length - 1) % route.length],
        next = route[j];
      const t = ((s < bend ? s : s - edge.length) + bend) / (2 * bend);
      const a = lanePoint(prev, prev.length - bend, lane),
        b = lanePoint(next, bend, lane);
      const middle = lanePoint(prev, prev.length, lane)
        .add(lanePoint(next, 0, lane))
        .sub(nodeNormal(next.a));
      return a
        .multiplyScalar((1 - t) ** 2)
        .addScaledVector(middle, 2 * t * (1 - t))
        .addScaledVector(b, t * t)
        .normalize();
    }
    s -= edge.length;
  }
  return lanePoint(route[0], 0, lane);
}

// Ease the through lane around the central island, including the heading sample.
function trafficPoint(route: Route, distance: number, lane: number) {
  const n = sampleRoute(route, distance, lane);
  const gap = n.distanceTo(statueNormal) * WORLD_RADIUS;
  if (gap < 8) {
    const blend = Math.min(1, (8 - gap) / 5);
    n.x +=
      (Math.sign(n.x || 1) * 1.95 * blend * blend * (3 - 2 * blend)) /
      WORLD_RADIUS;
    n.normalize();
  }
  return n;
}

export function vehiclePose(route: Route, distance: number, lane = 1.45) {
  const normal = trafficPoint(route, distance, lane);
  const forward = trafficPoint(route, distance + 0.05, lane)
    .sub(normal)
    .projectOnPlane(normal)
    .normalize();
  return { normal, forward };
}

export const riverZ = (x: number) => 36 + Math.sin(Math.abs(x) * 0.085) * 1.55;
// Asphalt is continuous across the channel for players and traffic.
export const roadHeight = 0.106;
// Both rows face east, each towards the street immediately in front.
export function frontageX(id: string) {
  return ["L13", "L06", "L15"].includes(id)
    ? nodes.book[0]
    : nodes.facultyNorth[0];
}
export const facultyDoors: Record<string, number> = {
  L03: 4.8,
  L04: 3.7,
  L05: 6.6,
  L06: 3.7,
  L13: 3.4,
  L15: 3.8,
};
// North of the lake road, both counters face south toward the water.
export const kiosks = {
  liwet: [-11.6, 0, -27.5],
  tea: [-18.2, 0, -26.9],
  angkringan: [-15, 0, -27],
  batik: [-31, 0, -23],
} as const;
// West-side plots. Half extents include the off-centre parking apron and tree canopy.
export const westProps = [
  { id: "gerobak-bakso-mie", x: -15, z: 54.9, rot: -Math.PI / 2, half: [1.06, 0.5, 2.15] },
  { id: "becak", x: -28, z: 58, rot: -Math.PI / 2, half: [0.55, 1.16, 1.67] },
  { id: "pangkalan-ojol", x: -21, z: 57.2, rot: -Math.PI / 2, half: [1.8, 3.68, 1.95] },
  { id: "pohon-beringin", x: -18, z: 77, rot: 0, half: [5.4, 5.1, 8.5] },
] as const;
export const busStop = { x: -17, z: -20 };
export const canteen = { x: 25.9, z: -17.6, yaw: 0 };
export const coffee = { x: 20.1, z: -13.1, yaw: 0, sellerZ: -0.86 };

export const entrances = locations.map(({ id, position: [x, , z] }) => {
  const offsets: Record<string, number> = {
    L01: 5,
    L02: 6,
    L07: 6,
    L09: 4.5,
    L10: 10,
    L11: 9.6,
    L12: 5,
    L14: 4,
  };
  if (id in facultyDoors)
    return {
      id,
      x: x + Math.sign(frontageX(id) - x) * facultyDoors[id],
      z,
    };
  if (id === "L08") return { id, x: canteen.x, z: canteen.z + 5 };
  return { id, x, z: z + offsets[id] };
});

// Half extents for the existing campus models, measured in their local axes.
export const EDU_SCALE = 1.23;
const dimensions: Record<string, [number, number, number]> = {
  "siti-walidah": [6, 4.25, 6],
  bookstore: [3.62, 2.94, 2.31],
  edutorium: [6.6 * EDU_SCALE, 3.1 * EDU_SCALE, 5.1 * EDU_SCALE],
  auditorium: [3.5, 2.6, 5.55],
  hospital: [4.8, 3.6, 3],
  "academic-yellow": [3.5, 3.7, 2.3],
  "academic-red": [3.5, 2.9, 2.3],
  "academic-blue": [3.5, 2.9, 2.3],
  "mosque-classic": [3.5, 3.3, 2.3],
  "student-center": [4.3, 3.35, 2.5],
  "pti-office": [2.6, 1.65, 1.9],
  "medical-center": [2.6, 2.65, 1.9],
  library: [3.5, 2.9, 2.3],
  "mosque-modern": [3.5, 3.1, 2.3],
};
export const footprints = locations
  .filter((l) => l.kind !== "lakeside")
  .map((l) => ({
    ...l,
    half: dimensions[l.kind] ?? ([3.5, 2.6, 2.3] as [number, number, number]),
  }));

export const footpaths = [
  ...entrances.map(({ id, x, z }) => {
    if (id in facultyDoors) {
      const lot = footprints.find((l) => l.id === id)!;
      const endX = frontageX(id);
      const startX =
        lot.position[0] + Math.sign(endX - x) * (lot.half[2] + 0.36);
      return { id, x: startX, z, endX, endZ: z, solo: false };
    }
    if (id === "L07")
      return { id, x, z: z - 2.6, endX: x, endZ: nodes.lake[1], solo: false };
    if (id === "L08")
      return { id, x, z, endX: x, endZ: nodes.lake[1], solo: false };
    if (id === "L01" || id === "L02") {
      const [ax, az] = nodes.facultyNorth;
      const [bx, bz] = nodes.book;
      const endZ = x < ax ? az : az + ((x - ax) * (bz - az)) / (bx - ax);
      return { id, x, z: z - 1.8, endX: x, endZ, solo: false };
    }
    return {
      id,
      x,
      z,
      endX: 0,
      endZ: z,
      solo: false,
    };
  }),
  ...soloPlots.map(({ model, name, x, z, w, d, road }) =>
    model === "manahan"
      ? {
          id: name,
          x: x - w / 2 - 1,
          z,
          endX: road,
          endZ: z,
          solo: true,
        }
      : {
          id: name,
          x,
          z:
            z +
            (Math.sign(road - z) * (d / 2 + 1)) / Math.cos(x / WORLD_RADIUS),
          endX: x,
          endZ: road,
          solo: true,
        },
  ),
];
