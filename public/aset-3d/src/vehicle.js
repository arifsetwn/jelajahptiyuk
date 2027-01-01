import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * A vehicle from tools/vehicle. Set `speed` (m/s) and `steer` (-1 right .. 1 left) and call `update(dt)`;
 * it rolls, turns its wheels and leans if it has two wheels. Pass the rider to keep pedalling feet on the pedals. `info` holds its sizes, seat and grips in metres.
 */
export class Vehicle {
  tempo = 128; // beats a minute of a sound truck's show

  /** @param {string|ArrayBuffer} source URL of a vehicle GLB, or its bytes */
  static async load(source) {
    const loader = new GLTFLoader();
    const gltf = typeof source === 'string' ? await loader.loadAsync(source) : await loader.parseAsync(source, '');
    return new Vehicle(gltf.scene);
  }

  constructor(scene) {
    this.object = new THREE.Group();
    this.object.name = 'VehicleRoot';
    this.body = scene; // leans on its own, so that `object` stays upright
    this.object.add(scene);
    this.parts = {};
    scene.traverse((o) => {
      this.parts[o.name] = o;
      if (o.isMesh) {
        if (o.material.userData.night) (this.glowing ??= new Set()).add(o.material);
        if (o.material.name === 'Shine') { // light in the air
          Object.assign(o.material, { blending: THREE.AdditiveBlending, depthWrite: false, vertexColors: true });
          const at = o.geometry.attributes.position, reach = Array.from({ length: at.count }, (_, i) => Math.hypot(at.getX(i), at.getY(i), at.getZ(i)));
          const far = Math.max(...reach);
          o.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(reach.flatMap((r) => Array(3).fill(Math.max(1 - r / far, 0) ** 1.5))), 3)); // fades out
          (this.beams ??= []).push(o);
          return;
        }
        const sticker = o.material.transparent && o.material.map;
        o.receiveShadow = true;
        o.castShadow = !sticker;
        if (sticker) o.renderOrder = 1; // on top of the glass it sticks to
      }
    });
    this.info = this.parts.Vehicle.userData;
    const bounds = (root, skip) => { // without what `skip` names
      const box = new THREE.Box3(), one = new THREE.Box3();
      scene.updateMatrixWorld(true);
      (function walk(o) {
        if (skip.includes(o.name) || o.material?.name === 'Shine') return;
        if (o.isMesh) box.union(one.copy(o.geometry.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox)).applyMatrix4(o.matrixWorld));
        o.children.forEach(walk);
      })(root);
      return box;
    };
    this.size = bounds(scene, ['Trailer']).getSize(new THREE.Vector3()); // width, height, length
    this.length = this.size.z;
    if (this.parts.Trailer) { // what it tows: half its width and where it starts and ends behind the hook
      const box = bounds(this.parts.Trailer, []), z = this.parts.Trailer.getWorldPosition(new THREE.Vector3()).z;
      this.trailer = { object: this.parts.Trailer, half: box.max.x, back: box.min.z - z, front: box.max.z - z };
      this.length = this.size.z / 2 - box.min.z;
    }
    this.speed = this.steer = this.angle = 0;
    this.maxSteer = { motorbike: 0.5, bicycle: 0.6, becak: 0.6, car: 0.55 }[this.info.kind];
    this.open = {}; // how far each door is open, 0 to 1
    this.openGoal = {};
    this.standing = 1; // side stand: 1 down, 0 folded
    this.parked = true;
    this.crank = 0;
    this.on = false; // the show of a sound truck: lamps, screen and shaking cones
    this.show = this.beat = this.fold = 0;
    this.heads = Object.values(this.parts).filter((o) => /^Head\d+$/.test(o.name));
    this.#perform(0);
  }

  /** What `use()` would do now, for a button, or null. */
  get label() { return this.info.use?.[this.on ? 'off' : 'on'] ?? null; }

  /** Switch the show of a sound truck, or the siren lamps of a police vehicle, on or off. */
  use(on = !this.on) {
    if (!this.info.use) return false;
    this.on = on;
    return true;
  }

  #perform(dt) {
    if (!this.glowing) return;
    this.show += (Number(this.on) - this.show) * (1 - Math.exp(-6 * dt));
    if (this.show < 0.002) this.show = 0;
    this.beat += dt * this.tempo / 60 * Number(this.on); // counted in beats, so that sound can follow it
    const hit = Math.exp(-5 * (this.beat % 1)) * this.show;
    const strobe = (name) => ((this.beat * 0.6 + (name === 'StrobeBiru' ? 0 : 0.5)) % 1 < 0.42 ? 1 : 0.06); // police lamps take turns, slowly enough not to hurt the eyes
    for (const m of this.glowing) m.emissiveIntensity = m.name === 'Shine' ? 0 : m.userData.night * this.show * (m.name.startsWith('Strobe') ? strobe(m.name) : m.name === 'Blinder' ? 0.25 + 0.75 * hit : m.name === 'Led' ? (Math.floor(this.beat * 2) % 2 ? 1 : 0.25) : 1);
    this.beams?.forEach((b, i) => { b.visible = this.show > 0.02; b.material.opacity = 0.22 * this.show; });
    if (this.parts.Cones) this.parts.Cones.position.z = (this.conesAt ??= this.parts.Cones.position.z) + 0.012 * hit;
    const screen = [...this.glowing].find((m) => m.name === 'Screen');
    if (screen) for (const t of [screen.map, screen.emissiveMap]) if (t) t.offset.x = -(this.beat / 16) % 1;
    this.heads.forEach((h, i) => {
      const { pan, tilt } = h.userData;
      h.rotation.set(0.25 + (tilt * 0.5 + 0.35 * Math.sin(this.beat * 0.39 + i * 1.7) - 0.25) * this.show, (pan + 0.7 * Math.sin(this.beat * 0.31 + i * 2.1)) * this.show, 0, 'YXZ');
    });
  }

  get position() { return this.object.position; }
  get heading() { return this.object.rotation.y; }
  set heading(a) { this.object.rotation.y = a; }

  /** Open or close DoorFL, DoorFR, DoorRL, DoorRR, Tailgate, a rear leaf of a van (DoorBL, DoorBR) or a roller shutter of a fire engine (RollingAL ... RollingCR). */
  door(name, open = !this.openGoal[name]) {
    if (!this.parts[name]) return false;
    this.openGoal[name] = open;
    return true;
  }

  update(dt, rider = null) {
    const { parts, info } = this;
    const ease = 1 - Math.exp(-8 * dt);
    this.angle += (THREE.MathUtils.clamp(this.steer, -1, 1) * this.maxSteer / (1 + Math.abs(this.speed) * 0.12) - this.angle) * ease;
    const yaw = this.speed / info.wheelbase * Math.tan(this.angle);
    this.heading += yaw * dt;
    this.position.x += Math.sin(this.heading) * this.speed * dt;
    this.position.z += Math.cos(this.heading) * this.speed * dt;

    const [front, rear] = [info.wheelRadius].flat().length > 1 ? info.wheelRadius : [info.wheelRadius, info.wheelRadius];
    for (const n in parts) {
      if (/^Wheel(Front|Rear)[LR]?$/.test(n)) parts[n].rotation.x += this.speed * dt / (n.startsWith('WheelFront') ? front : rear);
      if (/^Steer[LR]?$/.test(n)) parts[n].rotation.y = this.angle;
    }
    if (parts.Trailer) { // follows its hook; jacks up while it moves
      const { length } = parts.Trailer.userData;
      this.fold = THREE.MathUtils.clamp(this.fold - (yaw + this.speed / length * Math.sin(this.fold)) * dt, -1.1, 1.1);
      parts.Trailer.rotation.y = this.fold;
      parts.Jacks.position.y = (this.jacksAt ??= parts.Jacks.position.y) + parts.Jacks.userData.up * (1 - this.standing);
      for (const n in parts) if (/^Tow\d[LR]$/.test(n)) parts[n].rotation.x += this.speed * dt / info.towWheel;
    }
    this.#perform(dt);
    if (parts.SteeringWheel) parts.SteeringWheel.rotation.z = -this.angle * 5;
    if (parts.Crank) {
      this.crank += this.speed * dt / rear / 2.35; // the gear between pedals and wheel
      parts.Crank.rotation.x = this.crank;
      for (const n of ['PedalL', 'PedalR']) if (parts[n]) parts[n].rotation.x = -this.crank; // they stay level
      if (rider?.activity === 'Pedal') {
        const turn = (this.crank - rider.info.Pedal.crank) / (Math.PI * 2);
        rider.actions.Pedal.timeScale = 0;
        rider.actions.Pedal.time = (turn - Math.floor(turn)) * rider.info.Pedal.duration;
      }
    }
    this.standing += ((this.parked ? 1 : 0) - this.standing) * ease;
    if (parts.Stand) parts.Stand.rotation.x = info.standAngle * this.standing;
    if (info.kind === 'motorbike' || info.kind === 'bicycle') {
      const lean = THREE.MathUtils.clamp(-Math.atan(yaw * this.speed / 9.8), -0.7, 0.7);
      this.body.rotation.z += (lean - this.body.rotation.z) * ease;
    }
    for (const n in this.openGoal) {
      this.open[n] = (this.open[n] ?? 0) + ((this.openGoal[n] ? 1 : 0) - (this.open[n] ?? 0)) * (1 - Math.exp(-5 * dt));
      const { openAngle, openScale, openSlide } = parts[n].userData, o = this.open[n];
      if (openScale) parts[n].scale.y = 1 + (openScale - 1) * this.open[n]; // a roller shutter goes up
      else if (openSlide) { // a sliding door: first out of its frame, then along the side
        const at = (parts[n].userData.shut ??= parts[n].position.clone()), out = Math.min(1, o * 5);
        parts[n].position.set(at.x + openSlide[0] * out, at.y + openSlide[1] * o, at.z + openSlide[2] * o);
      } else parts[n].rotation[parts[n].userData.openAxis ?? (n === 'Tailgate' ? 'x' : 'y')] = openAngle * this.open[n];
    }
  }
}
