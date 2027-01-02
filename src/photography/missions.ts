import { Vector3, type PerspectiveCamera } from "three";
import {
  surface,
  worldPoint,
  CENTER,
  mapPoint,
  surfaceFrame,
} from "../worldGeometry";
import { gateZ, riverZ } from "../data/roadNetwork";
import { stage } from "../events/schedule";

export const missions = [
  {
    id: "gate",
    name: "Selamat Datang",
    hint: "Mundur dari gerbang sampai papan nama dan kedua pilar terlihat.",
    area: [0, 42],
  },
  {
    id: "cat",
    name: "Trio Oren",
    hint: "Temukan tiga kucing berbeda di sepanjang trotoar Kampus 1.",
    area: [-4, 1],
  },
  {
    id: "duck",
    name: "Berdua di Danau",
    hint: "Bidik dua bebek dari dermaga. Tunggu sampai keduanya berdekatan.",
    area: [26, 18],
  },
  {
    id: "bird",
    name: "Sayap Walidah",
    hint: "Dekati kawanan di lapangan bendera, lalu bidik tiga merpati yang terbang.",
    area: [12, 31.5],
  },
  {
    id: "cart",
    name: "Ting Ting Ting",
    hint: "Ikuti gerobak di Kampus 1. Potret penjual saat mengetuk mangkuk.",
    area: [2, 10],
  },
  {
    id: "grad",
    name: "Hari Kelulusan",
    hint: "Bidik tulisan Wisuda UMS dan lima wisudawan di depan Edutorium.",
    area: [stage[0], stage[1] + 10],
  },
  {
    id: "tower",
    name: "Walidah dari Seberang",
    hint: "Bidik fasad dan kanopi Siti Walidah dari tepi seberang. Sertakan sungai.",
    area: [12, 40],
  },
] as const;
export const secrets = [
  { id: "pocong", name: "Ada yang Lembur", hint: "Misi rahasia · Bidik jendela teratas Gedung B pukul 19.00–05.00.", area: [-24,-11] },
  { id: "kuntilanak", name: "Penghuni Lantai Atas", hint: "Misi rahasia · Amati koridor teratas Gedung E pukul 19.00–05.00.", area: [-12,26.3] },
] as const;
export const catalog = [...missions, ...secrets];
export type Mission = (typeof catalog)[number];
export const slots = (m: Mission) =>
  m.id === "cat" ? ["cat0", "cat1", "cat2"] : [m.id];
export const allSlots = missions.flatMap(slots);
export const photoSlots = catalog.flatMap(slots);
export const regularCount = (done: string[]) => allSlots.filter(id => done.includes(id)).length;
export const title = (id: string) =>
  catalog.find((m) => slots(m).includes(id))?.name +
  (id.startsWith("cat") ? " " + (Number(id[3]) + 1) : "");
export const areas = catalog.flatMap((m) =>
  slots(m).map((id, i) => ({
    id: "photo-" + id,
    name: title(id),
    point: surface(m.area[0], m.id === "cat" ? [-19.6, 1, 19.4][i] : m.area[1]),
  })),
);
export function badges(done: string[]) {
  return [
    ["Bidikan Pertama", done.length > 0],
    ["Sahabat Oren", slots(missions[1]).every((id) => done.includes(id))],
    ["Pemburu Momen", done.includes("bird") && done.includes("cart")],
    ["Fotografer Kampus", allSlots.every((id) => done.includes(id))],
  ] as const;
}
export function lensFov(aspect: number, zoom: number) {
  // Keep the shorter axis wide enough for both gate pillars.
  return (
    (2 *
      Math.atan(Math.tan((29 * Math.PI) / 180) / Math.min(1, aspect) / zoom) *
      180) /
    Math.PI
  );
}
export type Subject = {
  p: Vector3;
  height: number;
  active: boolean;
  dynamic?: boolean;
};
export function classify(visible: Map<string, boolean>, opposite: boolean) {
  const hits: string[] = [];
  for (const {id} of secrets) if (visible.get(id)) hits.push(id);
  const has = (k: string) => visible.has(k);
  const count = (prefix: string) =>
    [...visible].filter(([id, on]) => id.startsWith(prefix) && on).length;
  if (["sign", "west", "east"].every(has)) hits.push("gate");
  for (const id of slots(missions[1])) if (has(id)) hits.push(id);
  if (count("duck") === 2) hits.push("duck");
  if (count("bird") >= 3) hits.push("bird");
  if (visible.get("vendor") && has("bowl")) hits.push("cart");
  if (count("grad") >= 5 && has("wall")) hits.push("grad");
  if (opposite && count("water") > 0 && count("canopy") > 0 && has("facade"))
    hits.push("tower");
  const hint = hits.length
    ? hits.map(title).join(" · ")
    : has("vendor")
      ? "Tunggu ketukan mangkuk"
      : count("duck")
        ? "Cari bebek kedua"
        : count("bird")
          ? "Bidik tiga merpati terbang"
          : has("wall")
            ? "Sertakan lima wisudawan"
            : has("sign")
              ? "Sertakan kedua pilar"
              : has("facade")
                ? "Sertakan sungai dari seberang"
                : "Arahkan kamera ke subjek";
  return { hits, hint };
}
export function staticSubjects() {
  const points = new Map<string, Subject>();
  function add(id: string, p: Vector3, height: number) {
    points.set(id, { p, height, active: true });
  }
  add("sign", worldPoint(0, gateZ, 4.29), 5);
  for (const side of [-1, 1])
    add(
      side < 0 ? "west" : "east",
      worldPoint(0, gateZ, 2.2).add(new Vector3(4.45 * side, 0, 0)),
      4,
    );
  add("facade", worldPoint(12, 19, 6), 8);
  for (const a of [-0.72, -0.36, 0, 0.36, 0.72]) {
    const p = new Vector3(5.94 * Math.sin(a), 1.8, 5.94 * Math.cos(a))
      .applyQuaternion(surfaceFrame(surface(12, 15)))
      .add(worldPoint(12, 15));
    add("canopy" + a, p, 2);
  }
  for (const x of [8, 10, 12, 14, 16])
    add("water" + x, worldPoint(x, riverZ(x) - 0.9, -0.84), 1);
  return points;
}
export function evaluate(
  camera: PerspectiveCamera,
  points: Map<string, Subject>,
  blocked: (id: string, p: Vector3) => boolean,
  fresh: ReadonlySet<string> = new Set(),
) {
  const seen = new Map<string, boolean>();
  const eye = mapPoint(camera.position.clone().sub(CENTER).normalize());
  const local = new Vector3();
  for (const [id, { p, height, active, dynamic }] of points) {
    if (dynamic && !fresh.has(id)) continue;
    local.copy(p).applyMatrix4(camera.matrixWorldInverse);
    const depth = -local.z;
    if (depth < 0.15 || depth > 45) continue;
    const size = (height * camera.projectionMatrix.elements[5]) / (2 * depth);
    const min =
      id.startsWith("water") || id.startsWith("bird")
        ? 0.022
        : id === "facade" || id === "sign"
          ? 0.18
          : 0.042;
    local.applyMatrix4(camera.projectionMatrix);
    if (
      size < min * Math.min(1, camera.aspect) ||
      Math.abs(local.x) > 0.966 ||
      Math.abs(local.y) > 0.97 ||
      blocked(id, p)
    )
      continue;
    seen.set(id, active);
  }
  return classify(
    seen,
    eye.z > riverZ(eye.x) + 1.85 && Math.abs(eye.x - 12) < 10,
  );
}
