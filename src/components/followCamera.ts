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

// Convert screen input into the player's tangent frame, preserving analog magnitude.
export function screenMovement(x: number, z: number, yaw: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { x: c * x + s * z, z: c * z - s * x };
}

export class FollowCamera {
  yaw = 0;
  lift = 0;
  focus = 0;
  framing = 0;
  private current?: ReturnType<typeof facade>;
  private readonly checkedAt = new Vector3(Infinity, 0, 0);
  private readonly local = new Vector3();
  private readonly inverse = new Quaternion();
  private manual = false;
  private walked = 0;
  private idle = 0;
  private saved?: { yaw: number; lift: number; focus: number; framing: number };
  stopAutoTurn(visibleYaw: number) {
    if (!this.manual && this.idle >= 2) {
      this.yaw = visibleYaw;
      this.idle = 0;
    }
  }
  drag(dx: number, dy: number) {
    this.manual = true;
    this.walked = 0;
    this.idle = 0;
    this.yaw -= dx * Math.PI * 2;
    this.lift = MathUtils.clamp(this.lift + dy * 14, -4, 8);
  }
  update(
    dt: number,
    moving: boolean,
    dragging: boolean,
    here: Vector3,
    frame: Quaternion,
    inspecting = false,
  ) {
    if (inspecting) {
      this.saved ??= { yaw: this.yaw, lift: this.lift, focus: this.focus, framing: this.framing };
      this.idle = 0;
    } else if (this.saved) {
      Object.assign(this, this.saved);
      this.saved = undefined;
      this.idle = 0;
      return;
    }
    this.walked = moving && !dragging ? this.walked + dt : 0;
    if (this.walked >= 0.8) this.manual = false;
    if (!inspecting && (moving || dragging)) {
      this.idle = 0;
      if (moving && !dragging) {
        this.current = undefined;
        this.checkedAt.x = Infinity;
        this.focus *= Math.exp(-3.6 * dt);
        this.framing *= Math.exp(-3.6 * dt);
      }
      return;
    }
    if (!inspecting && this.manual) return;
    if (this.checkedAt.distanceToSquared(here) > 0.01 ** 2) {
      this.checkedAt.copy(here);
      const next = nearest(here, this.current);
      if (next !== this.current) this.idle = 0;
      this.current = next;
    }
    const f = this.current;
    if (!f) {
      this.idle = 0;
      return;
    }
    if (!inspecting) {
      this.idle += Math.min(dt, 0.1);
      if (this.idle <= 2) return;
    }

    // Aim slightly inward from the side so the entrance stays in frame.
    const lateral = this.local.copy(here).sub(f.center).dot(f.side);
    const local = this.local.copy(f.front)
      .addScaledVector(f.side, MathUtils.clamp(lateral / 11, -0.65, 0.65))
      .applyQuaternion(this.inverse.copy(frame).invert());
    const target = Math.atan2(local.x, local.z);
    const delta = target - this.yaw;
    const blend = 1 - Math.exp(-3.6 * dt);
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta)) * blend;
    this.yaw += MathUtils.clamp(turn, -2.4 * dt, 2.4 * dt);
    this.lift *= 1 - blend;
    this.focus += (1 - this.focus) * blend;
    this.framing += (Math.max(0, f.width - 6) - this.framing) * blend;
  }
}
