import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const PUSH = new THREE.Vector3();
const SEGMENTS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg']; // of the digits 0 to 9

/**
 * A building from tools/building, entrance towards +z. Set its `position` and `heading`, call `update(dt)` to wave its flag,
 * keep people and vehicles out with `keepOut(point, radius)` and stand them on its steps with `floorAt(point)`. Both look at
 * the height of the point too, so that one can walk up to a deck and also pass under it. `use()` opens it or lights it up.
 */
export class Building {
  /** @param {string|ArrayBuffer} source URL of a building GLB, or its bytes */
  static async load(source) {
    const loader = new GLTFLoader();
    const gltf = typeof source === 'string' ? await loader.loadAsync(source) : await loader.parseAsync(source, '');
    return new this(gltf.scene);
  }

  constructor(scene) {
    this.object = scene;
    scene.traverse((o) => {
      if (o.isMesh) {
        o.receiveShadow = true;
        o.castShadow = !(o.material.transparent && o.material.map);
      }
    });
    this.info = scene.getObjectByName('Vehicle').userData; // sizes, blocks [x0, x1, z0, z1, top, bottom] and floors [x0, x1, z0, z1, height, height at the far end, 'x' or 'z']
    this.lit = []; // walls whose rooms can light up
    scene.traverse((o) => { if (o.isMesh && o.material.userData.night) this.lit.push(o.material); });
    this.on = Boolean(this.info.open);
    this.power = Number(this.on); // follows `on` smoothly
    this.shut = [this.info.shut ?? []].flat(this.info.shut?.[0]?.length ? 1 : 0).filter((b) => b.length); // blocks that only a shut door makes
    this.movers = []; // doors and gates that `use()` opens: they turn by `openAngle`, slide by `openShift`, fold up to `openScale` of their width or, like a rope, grow to `openStretch` of their length
    this.digits = []; // the segments of a clock
    this.signals = []; // the lights of a traffic light
    scene.traverse((o) => {
      const { openAngle, openScale, openShift, openStretch } = o.userData;
      if (openAngle || openScale || openShift || openStretch || o.userData.shown) this.movers.push(o);
      if (openShift) o.userData.rest = o.position.toArray();
      if (o.isMesh && o.material.userData.signal) this.signals.push(o.material);
      if (/^Clock\d+$/.test(o.name)) this.digits.push(o);
    });
    this.lights = this.info.use && !this.info.cycle ? this.power : 0;
    if (this.info.cycle) this.signal = this.info.cycle[0][0];
    this.move();
    this.flag = scene.getObjectByName('Flag');
    const cloth = this.flag?.isMesh ? this.flag : this.flag?.children[0];
    if (cloth) {
      this.cloth = cloth.geometry.attributes.position;
      this.rest = this.cloth.array.slice();
    }
    this.time = 0;
  }

  /** Lights in the windows, 0 by day to 1 at night. */
  get lights() { return this.glow; }
  set lights(v) { this.glow = v; for (const m of this.lit) m.emissiveIntensity = v * m.userData.night; }

  /** The light that is on in a traffic light: 'merah', 'kuning' or 'hijau'. It goes on by itself, unless `info.cycle` is set to null. */
  get signal() { return this.showing ?? null; }
  set signal(name) {
    this.showing = name;
    this.left = this.info.cycle?.find(([n]) => n === name)?.[1] ?? Infinity; // seconds until the next light
    for (const m of this.signals) m.emissiveIntensity = m.userData.signal === name ? 1.6 : 0;
  }
  next() {
    const { cycle } = this.info;
    this.signal = cycle[(cycle.findIndex(([n]) => n === this.signal) + 1) % cycle.length][0];
  }

  /** What `use()` would do now, for a button; null if there is nothing to use. */
  get label() { return this.info.use ? this.info.use[this.on ? 'off' : 'on'] : this.lit.length ? (this.glow ? 'Matikan lampu' : 'Nyalakan lampu') : null; }
  use(on = !this.on) {
    if (this.info.cycle) { this.next(); return true; }
    if (this.info.use) { this.on = on; return true; }
    if (!this.lit.length) return false;
    this.lights = this.glow ? 0 : 1;
    return true;
  }

  /** Put doors, gates and lamps where `power` says. */
  move() {
    for (const o of this.movers) {
      if (o.userData.shown) o.visible = o.userData.shown === (this.power < 0.5 ? 'shut' : 'open'); // something that looks quite different when folded
      else if (o.userData.openAngle) o.rotation[o.userData.axis ?? (o.name === 'Lid' ? 'x' : 'y')] = o.userData.openAngle * this.power;
      else if (o.userData.openShift) o.position.fromArray(o.userData.rest.map((v, i) => v + o.userData.openShift[i] * this.power));
      else if (o.userData.openStretch) o.scale.y = 1 + (o.userData.openStretch - 1) * this.power;
      else o.scale.x = 1 + (o.userData.openScale - 1) * this.power;
    }
    if (this.info.use) this.lights = this.power;
  }

  /** Show a time on the building's clock, if it has one. */
  showTime(date = new Date()) {
    const now = [date.getHours(), date.getMinutes()].map((n) => String(n).padStart(2, '0')).join('');
    for (const o of this.digits) {
      const { digit, segment } = o.userData;
      o.visible = segment === undefined ? date.getSeconds() % 2 === 0 : SEGMENTS[now[digit]].includes(segment);
    }
  }

  /** Places for `character.sit()`: `info.seats` holds [x, y, z] and, if a sitter does not face the front, the turn. */
  get seats() {
    this.object.updateMatrixWorld();
    return (this.info.seats ?? []).map(([x, y, z, turn = 0]) => ({ position: this.object.localToWorld(new THREE.Vector3(x, y, z)), heading: this.heading + turn }));
  }

  /** What is in the way. A shut door is, an open one is not. */
  get blocks() { return this.shut.length && this.power < 0.6 ? [...this.info.blocks, ...this.shut] : this.info.blocks; }
  get position() { return this.object.position; }
  get heading() { return this.object.rotation.y; }
  set heading(a) { this.object.rotation.y = a; }

  /** Move a point (and whatever stands there, `radius` wide and `tall`) out of the walls. Returns true if it had to. */
  keepOut(point, radius = 0.25, tall = 1.7) {
    this.object.updateMatrixWorld();
    const p = this.object.worldToLocal(PUSH.copy(point));
    let hit = false;
    for (const [x0, x1, z0, z1, top, bottom = -1] of this.blocks) {
      if (p.y > top - 0.1 || p.y + tall < bottom) continue; // stands on it, or passes under it
      const out = [p.x - x0 + radius, x1 - p.x + radius, p.z - z0 + radius, z1 - p.z + radius];
      const least = Math.min(...out);
      if (least <= 0) continue;
      const i = out.indexOf(least);
      if (i < 2) p.x += i ? least : -least; else p.z += i === 3 ? least : -least;
      hit = true;
    }
    if (hit) {
      this.object.localToWorld(p);
      point.x = p.x; point.z = p.z;
    }
    return hit;
  }

  /** Height of the steps or the plinth under a point. */
  floorAt(point) {
    this.object.updateMatrixWorld();
    const p = this.object.worldToLocal(PUSH.copy(point));
    return (this.info.floors ?? []).reduce((y, [x0, x1, z0, z1, h, to = h, along = 'x']) => {
      if (p.x <= x0 || p.x >= x1 || p.z <= z0 || p.z >= z1) return y;
      const here = h + (to - h) * (along === 'x' ? (p.x - x0) / (x1 - x0) : (p.z - z0) / (z1 - z0));
      return here > 1 && here > p.y + 0.6 ? y : Math.max(y, here); // a deck overhead is no floor
    }, 0);
  }

  /** How far one can see from a point along a direction before a wall, at most `far`. */
  clear(from, direction, far) {
    this.object.updateMatrixWorld();
    const o = this.object.worldToLocal(new THREE.Vector3().copy(from));
    const d = new THREE.Vector3().copy(direction).applyQuaternion(this.object.quaternion.clone().invert());
    for (const [x0, x1, z0, z1, h, bottom = -1] of this.blocks) {
      let near = 0;
      let end = far;
      for (const [p, v, a, b] of [[o.x, d.x, x0, x1], [o.y, d.y, bottom, h], [o.z, d.z, z0, z1]]) {
        if (Math.abs(v) < 1e-6) { if (p < a || p > b) end = -1; continue; }
        const s = (a - p) / v;
        const t = (b - p) / v;
        near = Math.max(near, Math.min(s, t));
        end = Math.min(end, Math.max(s, t));
      }
      if (near < end) far = near;
    }
    return far;
  }

  update(dt) {
    if (this.info.use && !this.info.cycle && this.power !== Number(this.on)) {
      const rest = Number(this.on) - this.power;
      this.power = Math.abs(rest) < 0.002 ? Number(this.on) : this.power + rest * (1 - Math.exp(-(this.info.pace ?? (this.info.swing ? 1.6 : 5)) * dt));
      this.move();
    }
    if (this.digits.length) this.showTime();
    if (this.info.cycle && (this.left -= dt) <= 0) this.next();
    if (!this.cloth) return;
    this.time += dt;
    const { array } = this.cloth;
    for (let i = 0; i < array.length; i += 3) {
      const u = THREE.MathUtils.clamp((this.rest[i] - 0.06) / 2.1, 0, 1);
      array[i + 2] = 0.2 * u ** 0.7 * Math.sin(u * 8 - this.time * 5 + this.rest[i + 1] * 0.7);
      array[i + 1] = this.rest[i + 1] + 0.05 * u * Math.sin(this.time * 2.3 + u * 3);
    }
    this.cloth.needsUpdate = true;
  }
}
