import { Vector3 } from "three";
import { WORLD_RADIUS, surface } from "../worldGeometry";

export const roles = [
  "student",
  "hoodie",
  "scarf",
  "lecturer",
  "guard",
  "nurse",
  "visitor",
  "tourist",
  "shopper",
  "vendor",
  "runner",
  "pupil",
] as const;
export type Role = (typeof roles)[number];
export type Pose =
  | "Idle"
  | "Walk"
  | "Run"
  | "talking"
  | "agree"
  | "interact"
  | "arms-folded"
  | "phone-call"
  | "sitting"
  | "sitting-talking";
type Point = [number, number];
type Route = {
  name: string;
  points: Point[];
  people: Role[];
  stop: Pose;
  solo?: boolean;
  pair?: boolean;
  run?: boolean;
  face?: number;
};
const students: Role[] = ["student", "scarf", "hoodie", "lecturer"];
const visitors: Role[] = ["tourist", "visitor", "shopper", "pupil"];
// Walking lanes are in the same arc-length charts as the campus and Solo.
export const routes: Route[] = [
  {
    name: "Jembatan UMS",
    points: [
      [-3.86, 45],
      [-3.86, 38],
      [-3.86, 33.8],
    ],
    people: students,
    stop: "talking",
    pair: true,
  },
  {
    name: "Gerbang",
    points: [
      [3.82, 44],
      [3.82, 33.5],
    ],
    people: ["guard", "student", "scarf", "visitor"],
    stop: "arms-folded",
    face: -1.57,
  },
  {
    name: "Griya Mahasiswa",
    points: [
      [-3.9, 24],
      [-3.9, 15.5],
    ],
    people: students,
    stop: "phone-call",
    pair: true,
  },
  {
    name: "Masjid Fadhlurrahman",
    points: [
      [-3.9, 14],
      [-3.9, 6.5],
    ],
    people: ["scarf", "student", "visitor", "hoodie"],
    stop: "agree",
    face: -1.57,
  },
  {
    name: "Prodi PTI",
    points: [
      [-3.9, 5],
      [-3.9, -2],
    ],
    people: ["lecturer", "hoodie", "student", "scarf"],
    stop: "talking",
    pair: true,
  },
  {
    name: "Gedung C",
    points: [
      [-18.12, -6],
      [-18.12, 5.7],
    ],
    people: students,
    stop: "talking",
    face: -1.57,
  },
  {
    name: "Auditorium",
    points: [
      [-18.12, 7.4],
      [-18.12, 17.6],
    ],
    people: ["lecturer", "student", "scarf", "visitor"],
    stop: "phone-call",
    face: -1.57,
  },
  {
    name: "Gedung E",
    points: [
      [-18.12, 19],
      [-18.12, 25],
    ],
    people: students,
    stop: "agree",
    face: -1.57,
  },
  {
    name: "Gedung B",
    points: [
      [-35, -17.25],
      [-24, -16.65],
    ],
    people: students,
    stop: "talking",
    pair: true,
  },
  {
    name: "Halte",
    points: [
      [-18.4, -17.6],
      [-15.4, -17.6],
      [-14.55, -16.15],
    ],
    people: ["student", "hoodie", "scarf", "visitor"],
    stop: "phone-call",
    face: 0,
  },
  {
    name: "UMS Store",
    points: [
      [-12, -14.3],
      [-6.2, -12.3],
    ],
    people: ["shopper", "student", "pupil", "scarf"],
    stop: "interact",
    face: Math.PI,
  },
  {
    name: "Siti Walidah",
    points: [
      [3.87, 5],
      [3.87, 15],
      [3.87, 24],
    ],
    people: ["student", "lecturer", "visitor", "scarf"],
    stop: "talking",
    pair: true,
  },
  {
    name: "Danau",
    points: [
      [32.15, 4],
      [32.15, 13],
      [32.15, 23],
    ],
    people: visitors,
    stop: "phone-call",
    face: -1.57,
  },
  {
    name: "Kantin",
    points: [
      [18, -10.1],
      [24, -10.4],
      [29, -10.65],
    ],
    people: ["shopper", "student", "scarf", "hoodie"],
    stop: "interact",
    face: Math.PI,
  },
  {
    name: "Perpustakaan",
    points: [
      [17.55, -20.7],
      [17.55, -12],
    ],
    people: students,
    stop: "talking",
    pair: true,
  },
  {
    name: "Masjid Kampus 2",
    points: [
      [3.9, -10.8],
      [3.9, -20],
    ],
    people: ["visitor", "scarf", "lecturer", "student"],
    stop: "agree",
    face: 1.57,
  },
  {
    name: "MMC",
    points: [
      [5.8, -29.95],
      [13, -29.85],
      [20, -29.4],
    ],
    people: students,
    stop: "phone-call",
    pair: true,
  },
  {
    name: "Edutorium",
    points: [
      [-21, -39],
      [-13, -38.3],
      [-6.5, -38],
    ],
    people: ["student", "visitor", "scarf", "lecturer"],
    stop: "talking",
    pair: true,
  },
  {
    name: "RS UMS",
    points: [
      [3.9, -41],
      [3.9, -55],
    ],
    people: ["nurse", "visitor", "nurse", "scarf"],
    stop: "phone-call",
    face: 1.57,
  },
  {
    name: "Taman belajar",
    points: [
      [9, -38],
      [17, -38.45],
      [27, -39.45],
    ],
    people: students,
    stop: "agree",
    pair: true,
  },
  {
    name: "Olahraga",
    points: [
      [5, -68],
      [14, -68.4],
      [22, -69],
    ],
    people: ["runner", "student", "runner", "hoodie"],
    stop: "Idle",
    run: true,
  },
  {
    name: "Pasar Gede",
    points: [
      [6, 14.9],
      [11, 14.75],
      [16.8, 14.4],
    ],
    people: visitors,
    stop: "interact",
    solo: true,
    face: Math.PI,
  },
  {
    name: "Keraton",
    points: [
      [18.5, 14.3],
      [24, 14],
      [30, 13],
    ],
    people: visitors,
    stop: "talking",
    solo: true,
    pair: true,
  },
  {
    name: "Masjid Agung",
    points: [
      [18, -21.5],
      [24, -20.8],
      [29, -20],
    ],
    people: ["scarf", "visitor", "student", "lecturer"],
    stop: "agree",
    solo: true,
    face: 0,
  },
  {
    name: "Loji Gandrung",
    points: [
      [6, -22],
      [16, -21.6],
    ],
    people: visitors,
    stop: "talking",
    solo: true,
    pair: true,
  },
  {
    name: "Mangkunegaran",
    points: [
      [17, -30.5],
      [24, -31.3],
      [30, -32.1],
    ],
    people: visitors,
    stop: "phone-call",
    solo: true,
    face: Math.PI,
  },
  {
    name: "Manahan",
    points: [
      [-37, -14],
      [-37, 0],
      [-37, 15],
    ],
    people: ["runner", "hoodie", "runner", "student"],
    stop: "Idle",
    run: true,
    solo: true,
  },
  {
    name: "Slamet Riyadi",
    points: [
      [3.9, 12],
      [3.9, 3],
      [3.9, -5],
    ],
    people: visitors,
    stop: "phone-call",
    solo: true,
    face: -1.57,
  },
  {
    name: "Koridor Solo",
    points: [
      [32.1, -16],
      [32.1, -5],
      [32.1, 8],
    ],
    people: visitors,
    stop: "agree",
    solo: true,
    pair: true,
  },
  {
    name: "Pedagang pasar",
    points: [
      [7.3, 10.2],
      [15.6, 10.4],
    ],
    people: ["vendor", "shopper", "vendor", "visitor"],
    stop: "interact",
    solo: true,
    face: Math.PI,
  },
];

export const playerFeet = new Vector3();
export const budgets = { light: 10, detail: 24 };
export function population(detail: boolean) {
  return routes.flatMap((route, i) => {
    const lengths = route.points.slice(1).map(([x, z], k) => {
      const [a, b] = route.points[k];
      return Math.hypot(x - a, (z - b) * Math.cos((a + x) / 2 / WORLD_RADIUS));
    });
    const length = lengths.reduce((a, b) => a + b, 0);
    const speed = route.run ? 2.5 : 1.05 + ((i * 17) % 9) * 0.047;
    const wait = route.run ? 0.35 : 1.7 + ((i * 13) % 7) * 0.41;
    const half = length / speed + wait;
    return route.people.slice(0, detail ? 4 : 2).map((role, k) => ({
      id: 4 * i + k,
      role,
      route,
      lengths,
      length,
      half,
      speed,
      wait,
      phase:
        ((i * 0.618 +
          (route.pair
            ? Math.floor(k / 2) + 0.07 * (k % 2)
            : [0, 1, 0.5, 1.5][k])) %
          2) *
        half,
      pos: new Vector3(),
      yaw: 0,
      pose: "Idle" as Pose,
      distance: 0,
    }));
  });
}
export type Walker = ReturnType<typeof population>[number];
export function sample(w: Walker, time: number) {
  const { route, half, speed, length, lengths, id } = w;
  const cycle = (time + w.phase) % (2 * half),
    forward = cycle < half;
  const progress = (cycle % half) * speed;
  const stopped = progress >= length;
  let d = forward ? Math.min(progress, length) : Math.max(0, length - progress);
  let i = 0;
  while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++];
  const [x, z] = route.points[i],
    [ex, ez] = route.points[i + 1];
  const t = d / lengths[i],
    lat = x + (ex - x) * t,
    cos = Math.cos(lat / WORLD_RADIUS);
  const heading = Math.atan2(ex - x, (ez - z) * cos);
  // Opposing groups use staggered lanes when passing.
  const lane = route.pair ? (id % 2 ? -0.45 : 0.45) : 0;
  const crossing = Math.min(1, progress, Math.max(0, length - progress));
  const side = lane + crossing * (forward ? 1 : -1) * (route.pair ? 0.19 : 0.37);
  const nx = lat + side * Math.cos(heading),
    nz = z + (ez - z) * t - (side * Math.sin(heading)) / cos;
  w.pos.copy(surface(nx, nz, route.solo)).multiplyScalar(WORLD_RADIUS + 0.075);
  w.pos.y -= WORLD_RADIUS;
  w.yaw = heading + (forward ? 0 : Math.PI);
  w.pose = route.run ? "Run" : "Walk";
  if (stopped) {
    w.pose =
      route.stop === "talking"
        ? id % 2 === 1
          ? "agree"
          : "talking"
        : route.stop === "agree"
          ? "agree"
          : "Idle";
    w.yaw =
      route.face ??
      (route.pair
        ? heading + ((id % 2 ? 1 : -1) * Math.PI) / 2
        : w.yaw + Math.PI);
  }
  return w;
}
