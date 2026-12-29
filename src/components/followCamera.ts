import { MathUtils, Quaternion, Vector3 } from "three";
import { canteen, footprints, soloPlots, soloYaw } from "../data/roadNetwork";
import { BODY_HEIGHT } from "../data/assetMetrics";
import { atHeight, surface, surfaceFrame } from "../worldGeometry";

function facade(
  x: number,
  z: number,
  yaw: number,
  width: number,
  depth: number,
  solo = false,
) {
  const normal = surface(x, z, solo);
  const basis = surfaceFrame(normal);
  const front = new Vector3(Math.sin(yaw), 0, Math.cos(yaw)).applyQuaternion(
    basis,
  );
  const side = front.clone().cross(normal);
  const center = atHeight(normal, BODY_HEIGHT).addScaledVector(front, depth);
  return { center, front, side, width };
}

const facades = [
  ...footprints.map(({ position: [x, , z], rotation, half }) =>
    facade(x, z, rotation ?? 0, half[0], half[2]),
  ),
  facade(canteen.x, canteen.z, canteen.yaw, 3.6, 2.6),
  ...soloPlots.map((site) => {
    const { x, z, w, d, model } = site;
    return facade(
      x,
      z,
      soloYaw(site),
      model === "manahan" ? d / 2 : w / 2,
      model === "manahan" ? w / 2 : d / 2,
      true,
    );
  }),
];

// Distance to the front edge, including oblique approaches. A small preference
// for the current building prevents oscillation between neighboring doors.
function nearest(here: Vector3, previous?: ReturnType<typeof facade>) {
  let best = 7,
    target;
  const offset = new Vector3();
  for (const f of facades) {
    offset.subVectors(here, f.center);
    if (offset.dot(f.front) < -1.4) continue;
    const lateral = offset.dot(f.side);
    offset.addScaledVector(
      f.side,
      -MathUtils.clamp(lateral, -f.width, f.width),
    );
    const score =
      offset.length() + 0.16 * Math.abs(lateral) - (f === previous ? 1.2 : 0);
    if (score < best) {
      best = score;
      target = f;
    }
  }
  return target;
}

export class FollowCamera {
  yaw = 0;
  lift = 0;
  focus = 0;
  framing = 0;
  private current?: ReturnType<typeof facade>;
  private manual = false;
  private walking = 0;
  drag(dx: number, dy: number) {
    this.manual = true;
    this.walking = 0;
    this.yaw -= dx * Math.PI * 2;
    this.lift = MathUtils.clamp(this.lift + dy * 14, -4, 8);
  }
  update(
    dt: number,
    moving: boolean,
    dragging: boolean,
    here: Vector3,
    frame: Quaternion,
  ) {
    this.walking = moving && !dragging ? this.walking + dt : 0;
    if (this.walking > 0.8) this.manual = false;
    if (dragging || this.manual) return;
    const f = (this.current = nearest(here, this.current));
    let target = 0;
    if (f) {
      // Aim slightly inward from the side so the entrance stays in frame.
      const lateral = here.clone().sub(f.center).dot(f.side);
      const local = f.front
        .clone()
        .addScaledVector(f.side, MathUtils.clamp(lateral / 11, -0.65, 0.65))
        .applyQuaternion(frame.clone().invert());
      target = Math.atan2(local.x, local.z);
    }
    const delta = target - this.yaw;
    const blend = 1 - Math.exp(-3.6 * dt);
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta)) * blend;
    this.yaw += MathUtils.clamp(turn, -2.4 * dt, 2.4 * dt);
    this.lift *= 1 - blend;
    this.focus += ((f ? 1 : 0) - this.focus) * blend;
    this.framing += (Math.max(0, (f?.width ?? 0) - 6) - this.framing) * blend;
  }
}
