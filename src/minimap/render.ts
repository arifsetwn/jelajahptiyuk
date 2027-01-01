import { soloShops } from "../data/soloShops";
import {useLive} from "../avatar/live";
import {areas} from "../photography/missions";
import { Vector3 } from "three";
import { CENTER, surface, WORLD_RADIUS } from "../worldGeometry";
import {
  footprints,
  soloPlots,
  riverZ,
  statueNormal,
} from "../data/roadNetwork";
import { shore, groundY } from "../lake";
import { lakePoint, FISHING_STAND } from "../fishing/geometry";
import { courtSite } from "../sports/geometry";
import { playerFeet } from "../crowd/routes";
import { railX, start, end } from "../components/bataraGeometry";
import { riverEnd } from "../components/riverGeometry";
import { roads, paths, doors, snap, route, metres } from "./network";
import { live } from "./live";

const navy = "#142e55";
const river = Array.from({ length: 65 }, (_, i) => {
  const x = riverEnd * (i / 32 - 1);
  return surface(x, riverZ(x));
});
const rail = Array.from({ length: 81 }, (_, i) =>
  surface(railX, start + ((end - start) * i) / 80),
);
const water = shore.map(({ x, z }) =>
  lakePoint(x, groundY(x, z), z).sub(CENTER).normalize(),
);
const lots = footprints.map(({ rotation = 0, position: [x, , z], half }) => ({
  p: surface(x, z),
  w: 2 * half[0],
  d: 2 * half[2],
  rotation,
}));
const shops = soloShops.map(({x,z,w,d}) => ({p: surface(x,z,true),w,d,rotation:0}));
const solo = soloPlots.map(({ x, z, w, d }) => ({
  p: surface(x, z, true),
  w,
  d,
  rotation: 0,
}));
const games = [
  [surface(...courtSite("basket")), "🏀"],
  [surface(...courtSite("soccer")), "⚽"],
  [FISHING_STAND.clone().sub(CENTER).normalize(), "🎣"],
] as const;
const traffic = [
  [live.bus, "#d64338"],
  [live.blueBus, "#d64338"],
  [live.motor, "#273246"],
  [live.car, "#fcfcfc"],
  [live.becak, "#ffa735"],
  [live.parade, "🎠"],
  [live.bread, "🍞"],
  [live.train, "🚆"],
] as const;
const scratch = new Vector3();
export function renderer(
  canvas: HTMLCanvasElement,
  radius: number,
  locked: boolean,
  visited: string[],
  target: string | null,
) {
  const ctx = canvas.getContext("2d")!,
    cache = document.createElement("canvas");
  const size =
    (canvas.width =
    canvas.height =
    cache.width =
    cache.height =
      Math.min(
        420,
        Math.ceil((canvas.clientWidth || 200) * window.devicePixelRatio),
      ));
  const bg = cache.getContext("2d")!;
  const here = new Vector3(),
    east = new Vector3(),
    south = new Vector3(),
    last = new Vector3();
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const k = 100 / radius,
    area=areas.find(a=>a.id===target)?.point, goal = area??(target ? doors.get(target) : undefined);
  let path: Vector3[] = [],
    anchor: Vector3 | undefined,
    length = 0;
  function heading(v: Vector3) {
    return Math.atan2(v.dot(east), -v.dot(south));
  }
  // Azimuthal equidistant projection, centred on the player even across the chart seam.
  function xy(v: Vector3) {
    const x = v.dot(east),
      y = v.dot(south),
      r = Math.hypot(x, y);
    const scale =
      r < 1e-9 ? 0 : (Math.atan2(r, v.dot(here)) * WORLD_RADIUS * k) / r;
    return [x * scale, y * scale] as const;
  }
  function line(
    c: CanvasRenderingContext2D,
    points: Vector3[],
    color: string,
    width: number,
    fill = false,
  ) {
    c.beginPath();
    let pen = false;
    for (const p of points) {
      if (p.dot(here) < 0.04) {
        pen = false;
        continue;
      }
      const [x, y] = xy(p);
      if (pen) c.lineTo(x, y);
      else c.moveTo(x, y);
      pen = true;
    }
    c.lineWidth = width;
    c.strokeStyle = c.fillStyle = color;
    c.lineJoin = c.lineCap = "round";
    if (fill) c.fill();
    else c.stroke();
  }
  function background() {
    bg.setTransform(size / 200, 0, 0, size / 200, size / 2, size / 2);
    bg.fillStyle = "#c8e5ac";
    bg.fillRect(-100, -100, 200, 200);
    line(bg, river, "#67bfdf", 3.4 * k);
    if (water[0].dot(here) > 0) line(bg, water, "#60bbde", 1, true);
    for (const points of paths) line(bg, points, "#fff3d9", k * 1.6);
    for (const border of [true, false])
      for (const { points, lane } of roads)
        line(
          bg,
          points,
          border ? "#fff4db" : "#8696a4",
          k * (lane ? (border ? 4.5 : 2.8) : border ? 9.6 : 6.8),
        );
    line(bg, rail, navy, k * 1.3);
    bg.setLineDash([k, k]);
    line(bg, rail, "#fff", k * 0.8);
    bg.setLineDash([]);
    for (const lotsGroup of [lots, solo, shops])
      for (const { p, w, d, rotation } of lotsGroup) {
        if (p.dot(here) < 0.05) continue;
        bg.save();
        bg.translate(...xy(p));
        bg.rotate(heading(scratch.set(0, p.z, -p.y)) - rotation);
        bg.fillStyle = lotsGroup === shops ? "#ffcc83" : lotsGroup === lots ? "#fffaf0" : "#e8dcff";
        bg.strokeStyle = "#a18c74";
        bg.lineWidth = 1.3;
        bg.beginPath();
        bg.roundRect((-w * k) / 2, (-d * k) / 2, w * k, d * k, 2);
        bg.fill();
        bg.stroke();
        bg.restore();
      }
  }
  function dot(
    x: number,
    y: number,
    r: number,
    color: string,
    stroke = "#fff",
  ) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  return () => {
    here.copy(playerFeet).sub(CENTER).normalize();
    south.set(0, -here.z, here.y).normalize();
    if (south.lengthSq() < 0.001) south.set(0, 0, 1);
    east.crossVectors(here, south).normalize();
    const turn = locked ? 0 : heading(live.camera);
    if (last.distanceToSquared(here) > 1e-8) {
      background();
      last.copy(here);
    }
    ctx.setTransform(size / 200, 0, 0, size / 200, size / 2, size / 2);
    ctx.rotate(-turn);
    ctx.drawImage(cache, -100, -100, 200, 200);
    let distance = 0;
    if (goal) {
      const node = snap(here);
      if (node !== anchor) {
        anchor = node;
        path = area ? [...route(node,snap(area)),area] : route(node, goal);
        length = path.reduce(
          (sum, p, i) => (i ? sum + metres(path[i - 1], p) : 0),
          0,
        );
      }
      distance = metres(here, node) + length;
      const direct = metres(here, goal);
      if (direct < 6) distance = direct;
      const points = direct < 6 ? [here, goal] : [here, ...path];
      line(ctx, points, "white", 6);
      line(ctx, points, "#f66a17", 3.5);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    function symbol(p: Vector3, text: string, color?: string) {
      if (p.dot(here) < 0.1) return;
      const [x, y] = xy(p);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      if (color) dot(0, 0, 7, color, navy);
      ctx.fillStyle = "white";
      ctx.font = color ? "bold 11px sans-serif" : "16px sans-serif";
      ctx.fillText(text, 0, 0);
      ctx.restore();
    }
    for (const [pos, color] of traffic) {
      if (!pos.lengthSq()) continue;
      const p = scratch.copy(pos).sub(CENTER).normalize();
      if (p.dot(here) < 0.1) continue;
      if (pos === live.train || pos === live.parade || pos === live.bread) symbol(p, color);
      else dot(...xy(p), 3, color, navy);
    }
    for(const peer of useLive.getState().peers){
      if(!peer.pose)continue;
      const p=scratch.fromArray(peer.pose as number[]).sub(CENTER).normalize();
      if(p.dot(here)>.1)dot(...xy(p),4,peer.afk?"#8995ab":"#00ddc4",navy);
    }
    for (const [p, icon] of games) symbol(p, icon);
    for (const { p } of solo) symbol(p, "★", "#7642b1");
    for (const { p } of shops) symbol(p, "▣", "#994310");
    symbol(statueNormal, "★", "#7642b1");
    for (const [id, p] of doors)
      if (id !== target && p.dot(here) > 0.1) {
        if (visited.includes(id)) symbol(p, "✓", "#088465");
        else dot(...xy(p), 5.6, "#ffda38", navy);
      }
    if (goal) {
      const guide =
        metres(here, goal) > radius * 0.87
          ? (path.find((p) => metres(here, p) >= radius * 0.85) ?? goal)
          : goal;
      const a = heading(guide),
        r = Math.min(87, metres(here, guide) * k);
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, -r);
      if (!motion.matches) {
        const phase = (performance.now() % 1450) / 1450;
        ctx.globalAlpha = 0.8 * (1 - phase);
        dot(0, 0, 8 + phase * 7, "#ffb329", "#ff8310");
        ctx.globalAlpha = 1;
      }
      dot(0, 0, 8, "#f66913", navy);
      ctx.fillStyle = "white";
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(4, 3);
      ctx.lineTo(-4, 3);
      ctx.fill();
      ctx.restore();
    }
    ctx.rotate(heading(live.facing));
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(9, 10);
    ctx.lineTo(0, 6);
    ctx.lineTo(-9, 10);
    ctx.closePath();
    ctx.strokeStyle = navy;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = "white";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#1662ef";
    ctx.fill();
    return { turn, distance: Math.round(distance) };
  };
}
