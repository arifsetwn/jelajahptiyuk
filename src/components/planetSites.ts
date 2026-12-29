import { Camera, Vector3 } from "three";
import { locations } from "../data/locations";
import { footprints, gateZ, soloPlots, nodes } from "../data/roadNetwork";
import { atHeight, surface, HALF_CIRCLE } from "../worldGeometry";

function site(name: string, x: number, z: number, h: number, solo = false) {
  const up = surface(x, z, solo);
  return {
    name,
    x,
    z: z + (solo ? HALF_CIRCLE : 0),
    up,
    point: atHeight(up, h),
  };
}
export const planetSites = [
  ...locations.map((l) =>
    site(
      l.mapLabel,
      l.position[0],
      l.position[2],
      footprints.find((f) => f.id === l.id)?.half[1] ?? 0.2,
    ),
  ),
  site("Gerbang UMS", 0, gateZ, 4),
  ...soloPlots.map((l) => site(l.name, l.x, l.z, l.h / 2, true)),
  site("Patung Slamet Riyadi", nodes.market[0], nodes.market[1], 4, true),
];
export const highlights = [
  "Siti Walidah",
  "Danau dan Kantin",
  "Edutorium",
  "Stadion Manahan",
  "Keraton Surakarta",
  "Pura Mangkunegaran",
  "Gerbang UMS",
].map((name) => planetSites.find((s) => s.name === name)!);

export class PlanetPreview {
  private v = new Vector3();
  private label: HTMLElement | null = null;
  private pointer: { x: number; y: number } | null = null;
  private manual: (typeof planetSites)[number] | undefined;
  private remaining = 0;
  point(x: number, y: number) {
    this.pointer = { x, y };
  }
  clear() {
    this.pointer = null;
    this.manual = undefined;
    this.remaining = 0;
    if (this.label) this.label.hidden = true;
  }
  project(camera: Camera, width: number, height: number) {
    if (!this.pointer) return;
    let closest = Math.max(19, Math.min(width, height) * 0.06);
    let match: (typeof planetSites)[number] | undefined;
    for (const s of planetSites) {
      if (this.v.subVectors(camera.position, s.point).dot(s.up) <= 0) continue;
      this.v.copy(s.point).project(camera);
      const dx = ((this.v.x + 1) * width) / 2 - this.pointer.x;
      const dy = ((1 - this.v.y) * height) / 2 - this.pointer.y;
      const distance = Math.hypot(dx, dy);
      if (distance < closest) {
        closest = distance;
        match = s;
      }
    }
    return match;
  }
  update(
    camera: Camera,
    width: number,
    height: number,
    dt: number,
    auto?: (typeof planetSites)[number],
  ) {
    if (!this.pointer && !auto && !this.manual) {
      if (this.label && !this.label.hidden) this.label.hidden = true;
      return false;
    }
    camera.updateMatrixWorld();
    if (this.pointer) {
      this.manual = this.project(camera, width, height);
      this.pointer = null;
      this.remaining = 3;
    } else this.remaining -= dt;
    if (this.remaining <= 0) this.manual = undefined;
    const s = this.manual ?? auto;
    if (!this.label?.isConnected)
      this.label = document.getElementById("planet-preview");
    const label = this.label;
    if (!label) return false;
    if (label.hidden === !!s) label.hidden = !s;
    if (!s) return false;
    if (label.textContent !== s.name) label.textContent = s.name;
    this.v.copy(s.point).project(camera);
    const x = Math.round(((this.v.x + 1) * width) / 2),
      y = Math.round(((1 - this.v.y) * height) / 2);
    if (label.style.left !== x + "px") label.style.left = x + "px";
    if (label.style.top !== y + "px") label.style.top = y + "px";
    return !!this.manual;
  }
}
