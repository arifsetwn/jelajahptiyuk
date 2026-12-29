import { highlights } from "./planetSites";

import { MathUtils, PerspectiveCamera, Quaternion, Vector3 } from "three";
import {
  CENTER,
  HALF_CIRCLE,
  UP,
  surface,
  surfaceFrame,
} from "../worldGeometry";

const down = new Quaternion().setFromAxisAngle(
  new Vector3(1, 0, 0),
  -Math.PI / 2,
);
const arrival = surfaceFrame(surface(0, 42)).multiply(down);
const forward = new Vector3(0, 0, 1);

export class PlanetCamera {
  longitude = 33;
  latitude = -6;
  dragging = false;
  pause = 0;
  elapsed = 0;
  private idle = -7;
  private index = 0;
  private fromX = 0;
  private fromZ = 0;
  highlight: (typeof highlights)[number] | undefined;
  interrupt() {
    this.idle = -7;
    this.highlight = undefined;
    this.pause = 3;
  }
  private tour(dt: number) {
    if (this.pause > 0) {
      this.pause = Math.max(0, this.pause - dt);
      return;
    }
    this.idle += dt;
    if (this.idle < 0) {
      this.longitude -= dt * 2.6;
      return;
    }
    const stop = highlights[this.index];
    if (this.idle <= dt) {
      this.fromX = this.latitude;
      this.fromZ = this.longitude;
    }
    const t = MathUtils.smootherstep(this.idle, 0, 5);
    const dz =
      MathUtils.euclideanModulo(
        stop.z - this.fromZ + HALF_CIRCLE,
        2 * HALF_CIRCLE,
      ) - HALF_CIRCLE;
    this.latitude = MathUtils.lerp(this.fromX, stop.x, t);
    this.longitude = this.fromZ + dz * t;
    if (t === 1) this.highlight = stop;
    if (this.idle >= 8) {
      this.highlight = undefined;
      this.index = (this.index + 1) % highlights.length;
      this.idle = 0;
    }
  }
  private rotation = new Quaternion();
  private eye = new Vector3();
  private target = new Vector3();
  private vertical = new Vector3();

  drag(dx: number, dy: number, span: number) {
    const scale = 95 / Math.max(1, span);
    this.latitude = MathUtils.clamp(this.latitude - dx * scale, -48, 48);
    this.longitude -= dy * scale;
    this.interrupt();
  }

  update(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    dt: number,
    flying: boolean,
    paused: boolean,
    reduced: boolean,
    eye: Vector3,
    target: Vector3,
    up: Vector3,
  ) {
    if (!flying && !paused && !this.dragging && !reduced)
      this.tour(Math.min(dt, 0.1));
    if (flying) this.elapsed += dt;
    const t = reduced && flying ? 3 : this.elapsed;
    const align = MathUtils.smootherstep(t, 0.28, 1.38);
    const zoom = MathUtils.smootherstep(t, 1.05, 3);
    const portrait = width / height < 1.03;
    const radius = Math.min(
      width * (portrait ? 0.395 : 0.234),
      height * (portrait ? 0.218 : 0.39),
    );
    const distance =
      43 *
      Math.hypot(
        1,
        height / (2 * radius * Math.tan(MathUtils.degToRad(camera.fov / 2))),
      );
    this.rotation
      .copy(surfaceFrame(surface(this.latitude, this.longitude)))
      .multiply(down)
      .slerp(arrival, align);
    this.eye
      .copy(forward)
      .applyQuaternion(this.rotation)
      .multiplyScalar(distance)
      .add(CENTER)
      .lerp(eye, zoom);
    this.target.copy(CENTER).lerp(target, zoom);
    this.vertical
      .copy(UP)
      .applyQuaternion(this.rotation)
      .lerp(up, zoom)
      .normalize();
    camera.position.copy(this.eye);
    camera.up.copy(this.vertical);
    camera.lookAt(this.target);
    // Shift the optical centre without distorting the globe.
    const shift = 1 - MathUtils.smootherstep(t, 0.25, 1.25);
    const x = portrait ? 0 : -width * 0.207 * shift;
    const y = height * (portrait ? 0.022 : 0.008) * shift;
    if (shift === 0) {
      if (camera.view?.enabled) camera.clearViewOffset();
    } else if (
      !camera.view?.enabled ||
      camera.view.offsetX !== x ||
      camera.view.offsetY !== y ||
      camera.view.width !== width ||
      camera.view.height !== height
    ) {
      camera.setViewOffset(width, height, x, y, width, height);
    }
    return t >= 3;
  }
}
