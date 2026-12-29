import { Vector3 } from "three";
import {
  edges,
  roadLength,
  roadPoint,
  isCampusLane,
  entrances,
  footpaths,
} from "../data/roadNetwork";
import { surface, WORLD_RADIUS } from "../worldGeometry";

export const metres = (a: Vector3, b: Vector3) => a.angleTo(b) * WORLD_RADIUS;
export const roads = edges.map(([a, b]) => {
  const steps = Math.ceil(roadLength(a, b) / 1.25);
  return {
    lane: isCampusLane(a, b),
    points: Array.from({ length: steps + 1 }, (_, i) =>
      roadPoint(a, b, i / steps),
    ),
  };
});
const graph = new Map<Vector3, Map<Vector3, number>>();
const vertices = new Map<string, Vector3>();
function vertex(p: Vector3) {
  const key = p
    .toArray()
    .map((v) => Math.round(v * 1e6))
    .join(",");
  if (!vertices.has(key)) {
    vertices.set(key, p);
    graph.set(p, new Map());
  }
  return vertices.get(key)!;
}
function connect(a: Vector3, b: Vector3) {
  const d = metres(a, b);
  graph.get(a)!.set(b, d);
  graph.get(b)!.set(a, d);
}
for (const road of roads) {
  const chain = road.points.map(vertex);
  chain.slice(1).forEach((p, i) => connect(chain[i], p));
}
const streets = [...graph.keys()];
function closest(from: Vector3, points: Vector3[]) {
  return points.reduce((best, p) => (from.dot(p) > from.dot(best) ? p : best));
}
export const doors = new Map<string, Vector3>();
export const paths = footpaths.map((f) => {
  const start = surface(f.endX, f.endZ, f.solo);
  const entry = entrances.find((e) => e.id === f.id);
  const end = surface(entry?.x ?? f.x, entry?.z ?? f.z, f.solo);
  const steps = Math.max(1, Math.ceil(metres(start, end)));
  let prev = closest(start, streets);
  const points = [prev];
  for (let i = 1; i <= steps; i++) {
    const p = vertex(
      start
        .clone()
        .lerp(end, i / steps)
        .normalize(),
    );
    connect(prev, p);
    points.push(p);
    prev = p;
  }
  if (entry) doors.set(entry.id, prev);
  return points;
});
const all = [...graph.keys()];
export const snap = (p: Vector3) => closest(p, all);
// A* on the globe. Great-circle distance is a lower bound for every walk.
export function route(start: Vector3, goal: Vector3) {
  const open = new Set([start]),
    parent = new Map<Vector3, Vector3>();
  const cost = new Map([[start, 0]]),
    score = new Map([[start, metres(start, goal)]]);
  while (open.size) {
    let current = start,
      min = Infinity;
    for (const p of open)
      if (score.get(p)! < min) {
        current = p;
        min = score.get(p)!;
      }
    if (current === goal) {
      const result = [current];
      while (parent.has(current)) {
        current = parent.get(current)!;
        result.push(current);
      }
      return result.reverse();
    }
    open.delete(current);
    for (const [p, d] of graph.get(current)!) {
      const next = cost.get(current)! + d;
      if (next >= (cost.get(p) ?? Infinity)) continue;
      parent.set(p, current);
      cost.set(p, next);
      score.set(p, next + metres(p, goal));
      open.add(p);
    }
  }
  return [];
}
