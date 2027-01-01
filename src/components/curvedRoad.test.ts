import { groundY, shore } from "../lake";
import { lakePoint } from "../fishing/geometry";
import { locations } from "../data/locations";
import { OBB } from "three/examples/jsm/math/OBB.js";
import { it, expect } from "vitest";
import { roadGeometry } from "./curvedRoad";
import {
  busStop,
  busLoop,
  isCampusLane,
  gateZ,
  footpaths,
  footprints,
  soloLoop,
  edges,
  nodes,
  roadPoint,
  nodeNormal,
  vehiclePose,
  routeSegments,
  tour,
  soloPlots,
  entrances,
  type NodeId,
} from "../data/roadNetwork";
import { Triangle, Box3, Vector3, Matrix3, Matrix4, Quaternion } from "three";

import {
  UP,
  surfaceFrame,
  surface,
  atHeight,
  CENTER,
  WORLD_RADIUS,
  HALF_CIRCLE,
} from "../worldGeometry";

it("closes both outer roads for one full turn without gaps or reversals", () => {
  const rings: NodeId[][] = [
    ["leftNorth", "leftWest", "leftBook", "leftGate"],
    ["ne", "east", "lake", "south", "mosque", "palace"],
  ];
  for (const ring of rings) {
    let total = 0;
    for (const { a, b, length } of routeSegments(ring)) {
      expect(
        edges.some(([u, v]) => (u === a && v === b) || (u === b && v === a)),
      ).toBe(true);
      const start = nodeNormal(a);
      const next = roadPoint(a, b, 0.01);
      expect(start.y * next.z - start.z * next.y).toBeGreaterThan(0);
      total += length;
    }
    const radius = WORLD_RADIUS * Math.cos(nodes[ring[0]][0] / WORLD_RADIUS);
    expect(total).toBeCloseTo(2 * Math.PI * radius, 6);
  }
});

it("keeps every junction reachable even when one road is closed", () => {
  for (const closed of edges) {
    const reachable = new Set<NodeId>(["gate"]);
    for (let i = 0; i < Object.keys(nodes).length; i++)
      for (const edge of edges) {
        if (edge === closed) continue;
        const [a, b] = edge;
        if (reachable.has(a) || reachable.has(b)) {
          reachable.add(a);
          reachable.add(b);
        }
      }
    expect(reachable.size).toBe(Object.keys(nodes).length);
  }
  expect(entrances.length + soloPlots.length).toBe(21);
});
it("joins road ends on both hemispheres and keeps all surfaces above ground", () => {
  for (const [a, b] of edges) {
    expect(roadPoint(a, b, 0).distanceTo(nodeNormal(a))).toBeLessThan(1e-6);
    expect(roadPoint(a, b, 1).distanceTo(nodeNormal(b))).toBeLessThan(1e-6);
  }
  for (const geo of Object.values(roadGeometry())) {
    const positions = geo.getAttribute("position");
    expect(positions.count).toBeGreaterThan(100);
    let min = Infinity,
      max = 0;
    for (let i = 0; i < positions.count; i++) {
      const r = new Vector3()
        .fromBufferAttribute(positions, i)
        .distanceTo(CENTER);
      min = Math.min(min, r);
      max = Math.max(max, r);
    }
    expect(min).toBeGreaterThan(WORLD_RADIUS);
    expect(max).toBeLessThan(WORLD_RADIUS + 0.16);
  }
});
it("drives the round trip from UMS to Solo without skipping the return leg", () => {
  const route = routeSegments(tour);
  const total = route.reduce((s, e) => s + e.length, 0);
  const first = vehiclePose(route, 0).normal;
  expect(vehiclePose(route, total / 2 + 48).normal.y).toBeLessThan(-0.9);
  expect(vehiclePose(route, total).normal.distanceTo(first)).toBeLessThan(1e-6);
});

it("runs BST along every main road without shortcuts or U-turns", () => {
  const route = routeSegments(busLoop);
  const key = (a: NodeId, b: NodeId) => [a,b].sort().join("/");
  const roads = new Set(edges.filter(([a,b]) => !isCampusLane(a,b)).map(([a,b]) => key(a,b)));
  expect(new Set(route.map(({a,b}) => key(a,b)))).toEqual(roads);
  route.forEach(({a}, i) => expect(route[(i+1)%route.length].b).not.toBe(a));
});

it("does not jump between lanes at BST corners", () => {
  const route = routeSegments(busLoop);
  let s = 0;
  for (const e of route) {
    s += e.length;
    const a = vehiclePose(route, s - 0.01),
      b = vehiclePose(route, s + 0.01);
    expect(a.normal.distanceTo(b.normal) * WORLD_RADIUS).toBeLessThan(0.04);
    expect(a.forward.angleTo(b.forward)).toBeLessThan(0.05);
  }
});

it("links all 21 approach paths to a street without crossing building footprints", () => {
  expect(new Set(footpaths.map((p) => p.id)).size).toBe(21);
  for (const path of footpaths) {
    const { x, z, endX, endZ, solo, id } = path;
    expect(
      edges.some(([a, b]) => {
        if (solo && a === "leftGate" && b === "leftNorth")
          return (
            endX === nodes.leftGate[0] &&
            endZ + HALF_CIRCLE >= nodes.leftGate[1] &&
            endZ - HALF_CIRCLE <= nodes.leftNorth[1]
          );
        if (soloLoop.includes(a) !== solo || soloLoop.includes(b) !== solo)
          return false;
        const [ax, az] = nodes[a],
          [bx, bz] = nodes[b];
        return (endX - ax) * (endX - bx) <= 0 && (endZ - az) * (endZ - bz) <= 0;
      }),
      id,
    ).toBe(true);
    for (let step = 0; step <= 20; step++) {
      const px = x + ((endX - x) * step) / 20,
        pz = z + ((endZ - z) * step) / 20;
      const point = atHeight(surface(px, pz, solo), 0.95);
      const local = (x: number, z: number) => {
        const n = surface(x, z, solo);
        return point
          .clone()
          .sub(atHeight(n))
          .applyQuaternion(surfaceFrame(n).invert());
      };
      if (solo) {
        for (const lot of soloPlots) {
          const p = local(lot.x, lot.z);
          expect(
            Math.abs(p.x) > lot.w / 2 + 0.34 ||
              Math.abs(p.z) > lot.d / 2 + 0.34,
            id + " vs " + lot.name,
          ).toBe(true);
        }
      } else {
        for (const lot of footprints) {
          const p = local(lot.position[0], lot.position[2]).applyAxisAngle(
            new Vector3(0, 1, 0),
            -(lot.rotation ?? 0),
          );
          expect(
            p.y < -1 ||
              Math.abs(p.x) > lot.half[0] + 0.34 ||
              Math.abs(p.z) > lot.half[2] + 0.34,
            id + " vs " + lot.id,
          ).toBe(true);
        }
        const lake = local(26, 10);
        if (lake.y > -1)
          expect(shore.some(p => Math.hypot(p.x - lake.x, p.z - lake.z) < 1.25), id).toBe(false);
      }
    }
  }
});

it("selects the smallest radius with two short links and a sub-75s loop", () => {
  const lengths = (r: number) => [
    Math.PI * r + nodes.nw[1] - nodes.market[1],
    Math.PI * r - nodes.gate[1] + nodes.lodge[1],
  ];
  const fits = [35, 40, 45].filter(
    (r) =>
      lengths(r).every((m) => m >= 25 && m <= 45 && m / 4.8 <= 10) &&
      (2 * Math.PI * r) / 4.8 < 75,
  );
  expect(fits).toEqual([WORLD_RADIUS]);
  const route = routeSegments(tour);
  expect(
    route
      .filter(({ a, b }) => soloLoop.includes(a) !== soloLoop.includes(b))
      .map((e) => e.length),
  ).toEqual(lengths(WORLD_RADIUS));
});

it("keeps building volumes separate and driving lanes clear on the globe", () => {
  const lots = [
    ...footprints.map(({ position: [x, , z], id, half, rotation }) => ({
      x,
      z,
      id,
      half,
      rotation: rotation ?? 0,
      solo: false,
    })),
    ...soloPlots.map(({ x, z, name, w, h, d }) => ({
      x,
      z,
      id: name,
      half: [w / 2, h / 2, d / 2],
      rotation: 0,
      solo: true,
    })),
  ].map(({ x, z, id, half, rotation, solo }) => {
    const n = surface(x, z, solo);
    const q = surfaceFrame(n).multiply(
      new Quaternion().setFromAxisAngle(UP, rotation),
    );
    return {
      id,
      box: new OBB(
        atHeight(n, half[1]),
        new Vector3().fromArray(half),
        new Matrix3().setFromMatrix4(
          new Matrix4().makeRotationFromQuaternion(q),
        ),
      ),
    };
  });
  for (const [i, lot] of lots.entries()) {
    for (const other of lots.slice(i + 1))
      expect(lot.box.intersectsOBB(other.box), lot.id + " vs " + other.id).toBe(
        false,
      );
  }
  for (const [a, b] of edges) {
    for (let i = 0; i <= 100; i++) {
      const p = atHeight(roadPoint(a, b, i / 100), 0.95);
      for (const { id, box } of lots) {
        const gap = box.clampPoint(p, new Vector3()).distanceTo(p);
        if (gap < 3) throw Error(a + "-" + b + " vs " + id + " gap " + gap);
      }
    }
  }
});

it("preserves confirmed UMS landmarks after compression", () => {
  const site = (id: string) => locations.find((l) => l.id === id)!.position;
  expect(site("L12")[0]).toBeGreaterThan(site("L11")[0]);
  expect(site("L14")[0]).toBeGreaterThan(0);
  expect(site("L14")[0]).toBeLessThan(site("L07")[0]);
  expect(
    new Vector3(...site("L13")).distanceTo(new Vector3(...site("L06"))),
  ).toBeLessThan(10);
});

it("faces the eastern row onto Garuda Mas and the western row onto the lane", () => {
  expect(nodes.facultySouth[0]).toBe(nodes.facultyNorth[0]);
  expect(nodes.facultyEntry[1]).toBeLessThan(gateZ - 3.5);
  expect(nodes.facultyEntry[1]).toBe(nodes.facultySouth[1]);
  expect(edges).toContainEqual(["facultyNorth", "facultySouth"]);
  for (const id of ["L03", "L04", "L05", "L06", "L13", "L15"]) {
    const lane = ["L13", "L06", "L15"].includes(id) ? 0 : nodes.facultyNorth[0];
    const lot = footprints.find((l) => l.id === id)!;
    const marker = entrances.find((e) => e.id === id)!;
    const approach = footpaths.find((p) => p.id === id)!;
    const [x, , z] = lot.position;
    const facing = new Vector3(0, 0, 1).applyAxisAngle(UP, lot.rotation ?? 0);
    expect(facing.x, id).toBeCloseTo(Math.sign(lane - x));
    expect(approach.endX).toBe(lane);
    expect(approach.endZ).toBe(z);
    expect(z).toBeGreaterThan(nodes.facultyNorth[1]);
    expect(z).toBeLessThan(nodes.facultySouth[1]);
    expect(marker.z).toBe(z);
    expect((marker.x - approach.x) * (marker.x - lane)).toBeLessThan(0);
    expect(Math.abs(lane - x) - lot.half[2]).toBeGreaterThan(3);
  }
});

it("keeps the Bookstore junction sidewalk clear of both foundations and the shelter", () => {
  const { pavement } = roadGeometry();
  const vertices = pavement.getAttribute("position");
  const index = pavement.getIndex()!;
  const lots = footprints.filter(l => ["L01", "L02"].includes(l.id)).map(l => ({
    id: l.id, x: l.position[0], z: l.position[2], yaw: l.rotation ?? 0,
    w: l.half[0] + 0.25, d: l.half[2] + 0.25,
  }));
  for (const { id, x, z, yaw, w, d } of [...lots, { id: "halte", ...busStop, yaw: 0, w: 2, d: 1 }]) {
    const n = surface(x, z);
    const frame = surfaceFrame(n).invert();
    const origin = atHeight(n);
    const size = new Vector3(w + 0.25, 1, d + 0.25);
    const box = new Box3(size.clone().negate(), size);
    const points = Array.from({length: vertices.count}, (_, i) =>
      new Vector3().fromBufferAttribute(vertices, i).sub(origin).applyQuaternion(frame).applyAxisAngle(UP, -yaw));
    for (let i = 0; i < index.count; i += 3) {
      const triangle = new Triangle(points[index.getX(i)], points[index.getX(i+1)], points[index.getX(i+2)]);
      if (box.intersectsTriangle(triangle)) throw new Error(id + JSON.stringify(triangle));
    }
  }
});

it("keeps the outer lake bank clear of both adjacent sidewalks", () => {
  const bank = shore.map(p => {
    const x = p.x * 1.07, z = p.z * 1.07;
    return lakePoint(x, groundY(x, z), z);
  });
  for (const [a, b] of [["book", "lake"], ["lake", "south"]] as const) {
    let closest = Infinity;
    for (let i = 0; i <= 500; i++) {
      const center = atHeight(roadPoint(a, b, i / 500));
      for (const point of bank) closest = Math.min(closest, point.distanceTo(center));
    }
    expect(closest, a).toBeGreaterThan(4.8);
  }
});
