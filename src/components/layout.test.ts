import { railX } from "./bataraGeometry";
import { soloShops, shopEntrance } from "../data/soloShops";
import { stage } from "../events/schedule";
import { courtSite } from "../sports/geometry";
import { population, sample } from "../crowd/routes";
import { it, expect } from "vitest";
import { trees } from "../data/treeSites";
import { roadGeometry } from "./curvedRoad";
import { Triangle, Box3, Matrix3, Matrix4, Vector3, Quaternion } from "three";
import { OBB } from "three/examples/jsm/math/OBB.js";
import {
  nodes,
  roadPoint,
  footprints,
  westProps,
  gateZ,
  kiosks,
  soloPlots,
  canteen,
  busStop,
  coffee,
  footpaths,
} from "../data/roadNetwork";
import {
  surface,
  surfaceFrame,
  atHeight,
  UP,
  worldPoint,
} from "../worldGeometry";

function lot(
  id: string,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  yaw = 0,
  solo = false,
  depth = 1.22,
) {
  const n = surface(x, z, solo);
  const q = surfaceFrame(n).multiply(
    new Quaternion().setFromAxisAngle(UP, yaw),
  );
  const rot = new Matrix3().setFromMatrix4(
    new Matrix4().makeRotationFromQuaternion(q),
  );
  const box = (pad: number) =>
    new OBB(
      atHeight(n, (h - depth) / 2),
      new Vector3(w + pad, (h + depth) / 2, d + pad),
      rot,
    );
  return { id, box };
}
const propLots = westProps.map(({ id, x, z, rot, half: [w, d, h] }) =>
  lot(id, x, z, w, d, h, rot),
);

it("keeps street props clear of the graduation group, photo area and basketball court", () => {
  // Include space in front of the last row for the photographer.
  const photo = lot("wisuda", ...stage, 4.3, 4.6, 3.4).box(0);
  photo.center.add(new Vector3(0, 0, 4).applyMatrix3(photo.rotation));
  const court = lot("basket", ...courtSite("basket"), 3.5, 5.5, 3.5).box(0);
  for (const prop of propLots) {
    const bounds = prop.box(0.5);
    expect(bounds.intersectsOBB(photo), prop.id + " vs wisuda").toBe(false);
    expect(bounds.intersectsOBB(court), prop.id + " vs basket").toBe(false);
  }
});

it("faces the cooperative and Warung Madura towards the BST road", () => {
  for (const id of ["koperasi-desa-tutup", "warung-madura"]) {
    const shop = soloShops.find(s => s.id === id)!;
    const [x, z] = shopEntrance(shop);
    const street = atHeight(roadPoint("nw", "leftNorth", x / nodes.leftNorth[0]));
    const centre = atHeight(surface(shop.x, shop.z, true));
    const seller = worldPoint(x, z);
    expect(seller.distanceTo(street), id).toBeLessThan(centre.distanceTo(street));
    expect(seller.distanceTo(street), id).toBeGreaterThan(5.3);
  }
});

const shopLots = soloShops.map(({ id, x, z, w, d, h }) =>
  lot(id, x, z, w / 2, d / 2 + 1, h, 0, true),
);
it("keeps the Solo shops away from the football pitch and railway", () => {
  const pitch = lot("soccer", ...courtSite("soccer"), 5, 7, 3).box(0);
  for (const shop of shopLots) {
    expect(shop.box(0.5).intersectsOBB(pitch), shop.id).toBe(false);
  }
  for (const shop of soloShops)
    expect(Math.abs(shop.x - railX) - shop.w / 2).toBeGreaterThan(2);
});

const lots = [
  ...shopLots,
  ...propLots,
  ...footprints.map(({ id, position: [x, , z], rotation, half: [w, h, d] }) =>
    lot(id, x, z, w + 0.25, d + 0.25, h * 2, rotation),
  ),
  ...soloPlots.map(({ model, name, x, z, w, d, h }) =>
    lot(name, x, z, w / 2, d / 2, h, 0, true, model === "manahan" ? 3 : 1.22),
  ),
  lot("gate", 0, gateZ, 6, 1.5, 6.5),
  lot("kantin", canteen.x, canteen.z, 3.6, 2.9, 3, canteen.yaw),
  lot("halte", busStop.x, busStop.z, 2, 1, 3),
  lot("coffee", coffee.x, coffee.z, 1.1, 1.56, 2.8, coffee.yaw),
  lot("cowork", 24, -48, 3.85, 2.1, 3),
  ...Object.entries(kiosks).map(([id, [x, , z]]) =>
    lot(id, x, z, id === "batik" ? 1.5 : 1.1, id === "batik" ? 1.5 : 0.85, 2.6),
  ),
];

// Pad both sides of every plot, including foundations below the curved surface.
it("keeps a buffer between every pair of campus and Solo structures", () => {
  for (const [i, l] of lots.entries()) {
    const box = l.box(0.32);
    for (const other of lots.slice(i + 1))
      expect(box.intersectsOBB(other.box(0.32)), l.id + " vs " + other.id).toBe(
        false,
      );
    for (const [x, z] of trees) {
      const p = worldPoint(x, z, 1.2);
      expect(
        box.clampPoint(p, new Vector3()).distanceTo(p),
        l.id + " vs tree " + x + "," + z,
      ).toBeGreaterThan(1);
    }
  }
});

it("keeps each foundation clear of the curved pavement", () => {
  // The gate intentionally straddles a street. Entrance paths can meet their own building.
  const roads = roadGeometry([]);
  const g = roads.pavement,
    attr = g.getAttribute("position"),
    idx = g.getIndex()!;
  const t = new Triangle();
  for (const l of lots) {
    if (l.id === "gate") continue;
    const box = l.box(0.2);
    const inv = box.rotation.clone().transpose();
    const bounds = new Box3(box.halfSize.clone().negate(), box.halfSize);
    const points = Array.from({ length: attr.count }, (_, i) =>
      new Vector3()
        .fromBufferAttribute(attr, i)
        .sub(box.center)
        .applyMatrix3(inv),
    );
    for (let i = 0; i < idx.count; i += 3) {
      t.set(
        points[idx.getX(i)],
        points[idx.getX(i + 1)],
        points[idx.getX(i + 2)],
      );
      if (bounds.intersectsTriangle(t))
        throw new Error(l.id + " overlaps pavement");
    }
    for (const path of footpaths) {
      if (path.id === l.id || (l.id === "kantin" && path.id === "L08"))
        continue;
      for (let i = 0; i <= 30; i++) {
        const p = atHeight(
          surface(
            path.x + ((path.endX - path.x) * i) / 30,
            path.z + ((path.endZ - path.z) * i) / 30,
            path.solo,
          ),
          0.052,
        );
        if (box.clampPoint(p, new Vector3()).distanceTo(p) < 0.89)
          throw new Error(l.id + " overlaps approach " + path.id);
      }
    }
  }
  Object.values(roads).forEach((g) => g.dispose());
});

it("keeps pedestrian routes outside building foundations", () => {
  const obstacles = lots.map((l) => ({ id: l.id, box: l.box(0.23) }));
  const collisions = new Set<string>();
  for (const w of population(true)) {
    for (let t = 0; t < w.half * 2; t += 0.08) {
      const { pos } = sample(w, t);
      for (const { id, box } of obstacles)
        if (box.containsPoint(pos)) collisions.add(w.route.name + " / " + id);
    }
  }
  expect([...collisions]).toEqual([]);
});
