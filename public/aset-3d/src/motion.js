import * as THREE from 'three';

/*
 * What a recorded clip cannot know: where the floor is, how fast he really goes, what he is about to do and what hit him.
 * This layer sits on top of the clips of a Character and changes the pose after the mixer wrote it:
 *   walking:  gait and stride warping, foot locking, steps while standing, surface normal, counter rotation, additive lean
 *   weight:   overlapping action, anticipation, hang time, landing recovery, kinetic chain
 *   contact:  hand IK, motion warping, inertialization between clips, active ragdoll for blows and falls
 * Everything is done in the space of the model (x to his left, y up, z forward) on 22 bones, without touching the scene graph.
 */

const { PI, abs, min, max, sin, cos, exp, hypot, sqrt } = Math;
const clamp = THREE.MathUtils.clamp;
const wrap = (a) => Math.atan2(sin(a), cos(a));
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const hump = (t, from, top, to) => (t <= from || t >= to ? 0 : t < top ? ease((t - from) / (top - from)) : 1 - ease((t - top) / (to - top)));

const NAMES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
  'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
const PARENT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20];
const [HIPS, SPINE, SPINE1, SPINE2, NECK, HEAD] = [0, 1, 2, 3, 4, 5];
const ARM = [7, 11], LEG = [14, 18]; // left, right; the next two numbers are the joints below

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3();
const m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4();

/** A value on a spring. It stays calm at any frame length. */
class Spring {
  constructor(speed, damping) { this.w = speed; this.z = damping; this.x = this.v = 0; }
  to(goal, dt) {
    const f = 1 + 2 * dt * this.z * this.w, k = dt * this.w * this.w, d = 1 / (f + dt * k);
    this.x = (f * this.x + dt * this.v + dt * k * goal) * d;
    this.v = (this.v + k * (goal - this.x)) * d;
    return this.x;
  }
  stop() { this.x = this.v = 0; }
}

/** The parts of the body that fly when he is hit: [bone, radius], and which of them keep their distance. */
const PARTS = [[HIPS, 0.1], [SPINE2, 0.11], [HEAD, 0.1], [7, 0.07], [11, 0.07], [8, 0.05], [12, 0.05], [9, 0.04], [13, 0.04], [14, 0.09], [18, 0.09], [15, 0.06], [19, 0.06], [16, 0.07], [20, 0.07]];
const STICKS = [[0, 1], [1, 2], [1, 3], [1, 4], [3, 4], [2, 3], [2, 4], [0, 9], [0, 10], [9, 10], [3, 9], [4, 10], [3, 10], [4, 9], [3, 5], [5, 7], [4, 6], [6, 8], [9, 11], [11, 13], [10, 12], [12, 14]];

const learnt = new WeakMap(); // what a walk clip looks like, by clip
/** When each foot leaves the floor in a clip, and how low its toes get. */
function study(clip, bones) {
  if (learnt.has(clip)) return learnt.get(clip);
  const N = 32, track = (n, k) => clip.tracks.find((t) => t.name === `${n}.${k}`)?.createInterpolant();
  const hips = track('Hips', 'position'), legs = ['Left', 'Right'].map((s) => ['Hips', `${s}UpLeg`, `${s}Leg`, `${s}Foot`].map((n) => track(n, 'quaternion')));
  let out = null;
  if (hips && legs.flat().every(Boolean)) {
    const toe = legs.map((rot, s) => Array.from({ length: N }, (_, i) => {
      const t = i / N * clip.duration, p = new THREE.Vector3().fromArray(hips.evaluate(t)), q = new THREE.Quaternion();
      rot.forEach((r, k) => { q.multiply(q0.fromArray(r.evaluate(t))); p.add(v0.copy(bones[LEG[s] + k].position).applyQuaternion(q)); });
      return p;
    }));
    const floor = min(...toe.flat().map((p) => p.y));
    const off = toe.map((l) => { // the moment the toes start to come forward again
      let best = 0, far = 1e9;
      l.forEach((p, i) => { if (p.z < far) { far = p.z; best = i; } });
      return best / N;
    });
    out = { floor, off };
  }
  learnt.set(clip, out);
  return out;
}

export class Motion {
  /**
   * @param {import('./character.js').Character} character a human; `ok` is false for models with other bones
   * @param {{ground?: (x: number, z: number, y: number) => number, detail?: 1 | 2}} [options]
   *   `ground`: height of the floor at a point, looked up from height y; left out, the floor is flat at his own height.
   *   `detail`: 2 is everything, 1 leaves out the legs and hands (for people further away)
   */
  constructor(character, { ground = null, detail = 2 } = {}) {
    this.who = character;
    this.ground = ground;
    this.detail = detail;
    this.enabled = true; // false fades it out
    this.paused = false; // true: the next updates play the bare clips, for code that sets up a pose by itself
    this.airborne = false; // set while something else moves him up or down: a climb, a lift
    this.bones = NAMES.map((n) => character.object.getObjectByName(n));
    this.ok = this.bones.every((b) => b?.isBone) && !!character.actions.Walk && !!character.actions.Run && !character.info.SitIdle?.floor;
    character.motion = this;
    if (!this.ok) return;
    const list = (make) => NAMES.map(make);
    this.q = list(() => new THREE.Quaternion()); // in the model's space, like p
    this.p = list(() => new THREE.Vector3());
    this.clip = list(() => new THREE.Quaternion()); // the clip's own pose, given back before the mixer runs again
    this.out = list(() => new THREE.Quaternion()); // the last pose shown, without what is added on top of the clip
    this.old = list(() => new THREE.Quaternion());
    this.slip = list(() => ({ x: new THREE.Vector3(), v: new THREE.Vector3() })); // inertialization, per bone
    this.clipHips = new THREE.Vector3(); this.outHips = new THREE.Vector3(); this.oldHips = new THREE.Vector3();
    this.slipHips = { x: new THREE.Vector3(), v: new THREE.Vector3() };
    this.size = (character.hips ?? 0.964) / 0.964;
    this.walk = study(character.clips.find((c) => c.name === 'Walk'), this.bones);
    this.low = (this.walk?.floor ?? 0.042 * this.size) + 0.027 * this.size;
    this.feet = [0, 1].map(() => ({ down: false, lock: new THREE.Vector3(), turn: 0, x: 0, z: 0, yaw: 0, y: 0, last: 0, step: 1, from: new THREE.Vector3(), turned: 0, normal: new THREE.Vector3(0, 1, 0), at: new THREE.Vector3(1e9, 0, 0), floor: 0, goal: new THREE.Vector3(), facing: new THREE.Quaternion() }));
    this.hands = [0, 1].map(() => ({ goal: null, at: new THREE.Vector3(), normal: null, k: 0 }));
    this.springs = { pitch: new Spring(9, 0.85), roll: new Spring(9, 0.8), armPitch: new Spring(11, 0.38), armRoll: new Spring(11, 0.4), forePitch: new Spring(15, 0.35), headPitch: new Spring(13, 0.5), look: new Spring(9, 0.9), twist: new Spring(10, 0.5), sink: new Spring(13, 0.62), slope: new Spring(8, 1), pelvis: new Spring(20, 1) };
    this.world = new THREE.Matrix4(); this.inverse = new THREE.Matrix4();
    this.before = new THREE.Vector3(NaN, 0, 0);
    this.reset();
    this.amount = this.enabled ? 1 : 0;
  }

  /** Forget where the feet were. Done by itself when he is moved far at once. */
  reset() {
    if (!this.ok) return;
    for (const s of Object.values(this.springs)) s.stop();
    for (const f of this.feet) { Object.assign(f, { down: false, x: 0, z: 0, yaw: 0, y: 0, step: 1 }); f.at.x = 1e9; }
    for (const s of [...this.slip, this.slipHips]) { s.x.set(0, 0, 0); s.v.set(0, 0, 0); }
    Object.assign(this, { key: null, fresh: 0, real: 1, fall: 0, dropped: 0, recover: 0, side: 0, doll: null, goal: null, leg: 1, landed: false, lastSpeed: this.who.speed, lastHeading: this.who.heading, pace: 1, struck: null });
  }

  /** True while the last update used this layer. */
  get live() { return this.ok && !this.paused && this.amount > 0 && !['riding'].includes(this.who.state) && !this.who.floating && !this.who.crawling; }

  /**
   * Motion warping: bend the running movement so that he ends up exactly there.
   * @param {{position?: THREE.Vector3, heading?: number, seconds: number}} goal
   */
  warp({ position = null, heading = null, seconds }) {
    this.goal = { position: position?.clone(), heading, left: max(seconds, 1e-3), all: max(seconds, 1e-3) };
  }

  /**
   * Hand IK: keep a palm on a point in the world. null lets go.
   * @param {'Left' | 'Right'} side
   * @param {THREE.Vector3 | null} point where the palm goes
   * @param {THREE.Vector3 | null} [normal] direction out of the surface; the palm turns to it
   */
  hand(side, point, normal = null) {
    const h = this.hands?.[side === 'Left' ? 0 : 1];
    if (!h) return;
    h.goal = !!point;
    if (point) { h.at.copy(point); h.normal = normal && (h.normal ?? new THREE.Vector3()).copy(normal); }
  }

  /**
   * Tell him that a wall pushed him out by (x, z) this frame, or (0, 0). When he keeps walking against it he stops and puts his palms on it.
   * @param {(direction: THREE.Vector3) => number | null} far how far it is to the surface that way, at the height of the hands; null: nothing there
   */
  blocked(x, z, dt, far) {
    if (!this.ok) return;
    const c = this.who, d = hypot(x, z), wish = c.wish.length(), into = d > 1e-5 && wish > 0.1 ? -(c.wish.x * x + c.wish.z * z) / d / wish : 0;
    const on = c.state === 'free' && into > 0.75 && this.live;
    this.against = on ? (this.against ?? 0) + dt : max(0, min(this.against ?? 0, 0.2) - dt);
    if (this.against < 0.16) { if (this.leaning) { this.leaning = false; this.hand('Left', null); this.hand('Right', null); } return; }
    if (!on) return;
    const n = new THREE.Vector3(x / d, 0, z / d);
    if (!this.leaning || this.leaning.distanceTo(c.position) > 0.12) {
      const gap = far(n.clone().negate());
      if (gap === null || gap > 0.62 || gap < 0.1) { this.against = 0; return; }
      this.leaning = c.position.clone();
      const k = this.size * this.scale, mid = new THREE.Vector3().copy(c.position).addScaledVector(n, -gap).addScaledVector(Y, 1.3 * k), left = new THREE.Vector3(-n.z, 0, n.x).multiplyScalar(0.21 * k); // facing the wall
      this.hand('Left', v0.copy(mid).add(left), n); this.hand('Right', v0.copy(mid).sub(left), n);
    }
  }

  /** Landing: bend the knees and lose some speed. strength 0..1; jumps and falls call it by themselves. */
  land(strength) {
    if (!this.ok) return;
    this.springs.sink.v -= (1 + 4.4 * strength) * this.size;
    this.springs.armPitch.v -= 2.5 * strength;
    this.springs.headPitch.v += 3 * strength;
    this.recover = max(this.recover, 0.25 + 0.75 * strength);
  }

  /**
   * Active ragdoll: the body flies with the blow while the muscles pull it back into the running clip.
   * @param {THREE.Vector3} blow speed given to the chest, in world metres per second
   * @param {{limp?: number}} [options] seconds before the muscles come back
   */
  push(blow, { limp = 0 } = {}) {
    if (!this.ok) return;
    this.doll ??= { at: PARTS.map(() => new THREE.Vector3(NaN, 0, 0)), was: PARTS.map(() => new THREE.Vector3()), t: 0, k: 1, blow: new THREE.Vector3(), limp: 0, lasts: 0 };
    this.doll.blow.add(blow);
    Object.assign(this.doll, { t: 0, limp, lasts: limp ? limp + 0.75 : 0.5 });
  }

  // ---- called by Character -------------------------------------------------------------------

  /** Before anything moves. Returns true when this frame belongs to the layer. */
  begin(dt) {
    if (!this.ok) return false;
    if (this.dirty) { // the mixer writes only what changed, so it has to find its own pose
      this.bones.forEach((b, i) => b.quaternion.copy(this.clip[i]));
      this.bones[HIPS].position.copy(this.clipHips);
      this.dirty = false;
    }
    if (this.paused) return this.#rest();
    this.amount = clamp(this.amount + (this.enabled ? dt : -dt) / 0.16, 0, 1);
    if (!this.live) return this.#rest();
    const c = this.who, p = c.position;
    if (this.idle) { this.reset(); this.before.x = NaN; this.idle = false; this.amount = min(this.amount, 0.1); }
    // what really happened since the last frame: walls and floors move him after the update
    if (Number.isFinite(this.before.x) && dt > 0) {
      const went = hypot(p.x - this.before.x, p.z - this.before.z), wanted = this.lastSpeed * this.lastDt;
      if (went > 0.45 + wanted * 2 || abs(p.y - this.before.y) > 1) { this.reset(); this.still = true; } else {
        if (wanted > 1e-4) this.real += (clamp(went / wanted, 0, 1) - this.real) * (1 - exp(-10 * dt)); else this.real += (1 - this.real) * (1 - exp(-4 * dt));
        const vy = (p.y - this.before.y) / max(this.lastDt, 1e-3);
        this.dropped = vy < -2.2 ? this.dropped + this.before.y - p.y : 0;
        if (this.dropped > 0.15) this.fall = max(this.fall, -vy); // not when something sets him down a kerb at once
        else if (this.fall && vy > -0.6) { if (c.state !== 'down') this.land(clamp((this.fall - 1.5) / 6, 0.15, 1)); this.fall = 0; }
      }
    }
    this.before.copy(p); this.lastDt = dt;
    this.recover = max(0, this.recover - dt / 0.42);
    this.pace = 1 - 0.5 * min(1, this.recover);

    const key = `${c.state === 'action' || c.state === 'pose' || c.state === 'down' ? c.current : c.state === 'approach' ? 'free' : c.state}${c.starts}`;
    if (this.key !== null && key !== this.key) this.fresh = 2; // a cut: this frame takes over what was moving
    if (key !== this.key) {
      if (c.state === 'action' && c.current === 'HitReact') this.push(v0.set(-sin(c.heading), 0.15, -cos(c.heading)).multiplyScalar(2.6));
      if (c.state === 'down') this.push(v0.set(sin(c.heading), 0, cos(c.heading)).multiplyScalar(c.speed * 0.8 - 1.2), { limp: 0.35 });
      if (c.current === 'Jump' && c.state === 'action') this.landed = false;
    }
    this.key = key;
    return true;
  }

  /** The bare clips take over: whoever is sitting down still has to arrive on the seat. */
  #rest() {
    const g = this.goal, c = this.who; this.goal = null; this.idle = true;
    if (g && c.state !== 'free' && c.state !== 'action') { if (g.position) { c.position.x = g.position.x; c.position.z = g.position.z; } if (g.heading !== null) c.heading = g.heading; }
    return false;
  }

  /** After a landing on the move he runs on, instead of sliding through the end of the jump. */
  get runsOn() { const c = this.who; return c.state === 'action' && c.current === 'Jump' && c.actions.Jump.time > 0.97 && c.wish.lengthSq() > 0.01; }

  /** True in the frame after a cut: the clips then switch at once, and the difference fades by itself. */
  get cut() { return this.fresh === 2; }

  /** Hang time: the speed of the jump clip. Quick off the floor, slow over the top, quick down. */
  hang(t) {
    if (t > 0.93 && !this.landed) { this.landed = true; this.land(0.16 + 0.1 * min(1, this.who.speed / 3.9)); }
    return t < 0.24 ? 1.15 : t < 0.5 ? 1.25 : t < 0.9 ? 1.25 - 0.62 * hump(t, 0.5, 0.66, 0.84) : 1.1;
  }

  /**
   * Gait: how much he walks, how much of that is running, and steps per second. Slow walking has shorter and slower
   * steps, not the same long ones in slow motion; the legs are warped to the length that fits (`this.leg`).
   */
  gait(speed, walk, run, dt, turning) {
    const plain = this.detail < 2; // without leg IK the old way: long steps, and a little walking while he turns
    let v = speed * (this.real < 0.75 ? ease(this.real / 0.75) : 1); // against a wall the legs do not run on
    const r = clamp((v - walk.speed) / (run.speed - walk.speed), 0, 1), w = plain ? max(ease(v / (walk.speed * 0.8)), turning * 0.45) : ease((v - 0.05) / (walk.speed * 0.4));
    if (plain) v = max(v, turning * walk.speed * 0.8);
    const stride = (1 - r) * walk.speed * walk.duration + r * run.speed * run.duration;
    const own = (1 - r) / walk.duration + r / run.duration; // steps the clips were recorded at
    const natural = v < walk.speed ? sqrt(max(v, 0) / walk.speed) : 1;
    const fits = this.detail < 2 ? 1 : clamp(v / max(own * natural * stride, 1e-3), 0.42, 1.16);
    this.leg += (fits - this.leg) * (this.moving ? 1 - exp(-7 * dt) : 1); // not in the middle of a step
    const start = !plain && this.walk && w > 0.02 && this.moving !== true;
    if (w > 0.02) this.moving = true; else if (w === 0) this.moving = false;
    if (start) this.side ^= 1;
    return { w, r, cadence: v / (stride * this.leg), phase: start ? (this.walk.off[this.side] + 0.97) % 1 : null }; // start with a step, left and right in turn
  }

  /** After the mixer: change the pose. */
  apply(dt) {
    if (dt <= 0) dt = 1e-4;
    const c = this.who, { bones, p, q, springs: S, feet } = this;
    bones.forEach((b, i) => this.clip[i].copy(b.quaternion));
    this.clipHips.copy(bones[HIPS].position);
    this.dirty = true;
    this.#settle(dt);

    bones[HIPS].parent.updateWorldMatrix(true, false);
    this.world.copy(bones[HIPS].parent.matrixWorld);
    this.inverse.copy(this.world).invert();
    this.#pose();

    // how the body speeds up and turns
    const k = this.size, free = c.state === 'free' || c.state === 'approach', speed = c.speed * min(1, this.real * 1.3);
    const push = clamp((c.speed - this.lastSpeed) / dt, -14, 14), turn = clamp(wrap(c.heading - this.lastHeading) / dt, -9, 9), side = clamp(speed * turn, -16, 16);
    this.lastSpeed = c.speed; this.lastHeading = c.heading;
    const jump = c.current === 'Jump' && c.state === 'action' ? c.actions.Jump.time : 0;
    const air = this.airborne || this.fall > 0 || (jump > 0.38 && jump < 0.9);
    const walking = free ? 1 - c.weights.Idle : 0;

    // the feet as the clip wants them, before the body is moved
    if (this.detail > 1) this.#plan(dt, { free, air, walking, jump, turn });

    // counter rotation: the chest turns against the hips, and the head stays ahead
    const ahead = walking * clamp((p[LEG[0] + 3].z - p[LEG[1] + 3].z) / (0.8 * k), -1, 1), run = clamp((speed - 1.4) / 2, 0, 1);
    const counter = (0.085 + 0.05 * run) * ahead;
    // additive lean: into the speed-up and into the bend; the arms, the forearms and the head come after (overlapping action)
    const lean = S.pitch.to((free || jump ? clamp(push * 0.016, -0.12, 0.13) + 0.05 * run : 0) + S.slope.x * 0.35, dt), bend = S.roll.to(clamp(-side * 0.014, -0.17, 0.17), dt);
    const armPitch = S.armPitch.to(clamp(push * 0.028, -0.3, 0.3) + (air ? -0.28 : 0), dt), armRoll = S.armRoll.to(clamp(-side * 0.016, -0.2, 0.2) + (air ? 0.28 : 0), dt);
    const fore = S.forePitch.to(clamp(-S.armPitch.v * 0.055, -0.35, 0.35), dt), nod = S.headPitch.to(clamp(push * 0.012, -0.1, 0.1), dt);
    // anticipation of a turn: the head looks there first, then the chest
    const wish = free && c.wish.lengthSq() > 0.01 ? wrap(Math.atan2(c.wish.x, c.wish.z) - c.heading) : 0;
    const look = S.look.to(clamp(wish, -0.75, 0.75) * (1 - 0.3 * run), dt);
    const twist = S.twist.to(clamp(-turn * 0.022, -0.14, 0.14), dt);
    const sink = clamp(S.sink.to(0, dt), -0.34 * k, 0.03 * k);

    const chain = this.#chain();
    p[HIPS].x += -bend * 0.4 * p[HIPS].y; p[HIPS].z += lean * 0.3 * p[HIPS].y;
    const crouch = max(0, -sink / k);
    this.#turn(HIPS, lean * 0.3, chain.hips - counter * 0.35, bend * 0.4);
    if (crouch) this.#turn(SPINE, crouch * 1.1, 0, 0);
    this.#turn(SPINE, lean * 0.35, chain.waist + counter * 0.5, bend * 0.25);
    this.#turn(SPINE2, lean * 0.35, chain.chest + counter * 0.85 + look * 0.16 + twist * 0.6, bend * 0.2);
    this.#turn(NECK, -lean * 0.4 - crouch * 0.5, -counter * 0.5 + look * 0.3 - (chain.hips + chain.waist + chain.chest) * 0.4, -bend * 0.3);
    this.#turn(HEAD, -lean * 0.25 + nod - crouch * 0.4, -counter * 0.5 + look * 0.34 - twist * 0.6 - (chain.hips + chain.waist + chain.chest) * 0.4, -bend * 0.35);
    if (jump) { // over the top of a running jump the legs stay apart as in a stride
      const split = hump(jump, 0.33, 0.58, 0.92) * clamp((c.speed - 1.6) / 1.6, 0, 1), fwd = LEG[this.side], aft = LEG[1 - this.side];
      if (split) { this.#turn(fwd, -0.72 * split, 0, 0); this.#turn(fwd + 1, 0.62 * split, 0, 0); this.#turn(aft, 0.5 * split, 0, 0); this.#turn(aft + 1, 0.55 * split, 0, 0); }
    }
    if (this.fall) { const tuck = min(1, this.fall / 6); for (const u of LEG) { this.#turn(u, -0.3 * tuck, 0, 0); this.#turn(u + 1, 0.55 * tuck, 0, 0); } } // ready to take the blow
    const rest = jump || free ? 1 : 0.35;
    this.#turn(ARM[0], armPitch * rest, 0, armRoll * (air ? 1 : 0.8)); this.#turn(ARM[1], armPitch * rest, 0, armRoll * (air ? -1 : 0.8));
    this.#turn(ARM[0] + 1, -abs(fore) * 0.4 + fore * 0.6 * rest, 0, 0); this.#turn(ARM[1] + 1, -abs(fore) * 0.4 + fore * 0.6 * rest, 0, 0);

    if (this.detail > 1) { this.#stand(dt, sink, air); this.#reachOut(dt); }
    if (this.doll) this.#tumble(dt);
    this.#write();
    this.#warpBody(dt);
  }

  // ---- parts ----------------------------------------------------------------------------------

  /** Joint places and directions in the model's space, from the bones. */
  #pose() {
    const { bones, p, q } = this;
    p[HIPS].copy(bones[HIPS].position); q[HIPS].copy(bones[HIPS].quaternion);
    for (let i = 1; i < 22; i++) { const u = PARENT[i]; p[i].copy(bones[i].position).applyQuaternion(q[u]).add(p[u]); q[i].copy(q[u]).multiply(bones[i].quaternion); }
  }

  /** Move everything below a joint after that joint changed. turn: the rotation it got, in the model's space. */
  #spread(from, turn = null) {
    const { bones, p, q } = this;
    for (let i = from + 1; i < 22; i++) {
      let u = PARENT[i]; while (u > from) u = PARENT[u];
      if (u !== from) continue;
      u = PARENT[i]; p[i].copy(bones[i].position).applyQuaternion(q[u]).add(p[u]);
      if (turn) q[i].premultiply(turn);
    }
  }

  /** Rotate a joint about the model's axes: forward, to his left, and sideways. */
  #turn(i, pitch, yaw, roll) {
    if (abs(pitch) + abs(yaw) + abs(roll) < 1e-5) return;
    q0.setFromAxisAngle(Y, yaw).multiply(q1.setFromAxisAngle(X, pitch)).multiply(q1.setFromAxisAngle(Z, roll));
    this.#apply(i, q0);
  }
  #apply(i, turn) { q3.copy(turn); this.q[i].premultiply(q3); this.#spread(i, q3); }

  /** Inertialization: the clips cut at once; what the body still had in place and speed fades out on top. */
  #settle(dt) {
    const { bones, out, old, slip, slipHips } = this, n = 22, rate = 15; // half gone in about a tenth of a second
    if (this.fresh === 2) {
      for (let i = 0; i < n; i++) {
        const s = slip[i], now = bones[i].quaternion;
        toVector(q0.copy(now).invert().premultiply(out[i]), s.x);
        toVector(q0.copy(old[i]).invert().premultiply(out[i]), s.v).divideScalar(max(this.outDt ?? dt, 1e-3)).clampLength(0, 9);
      }
      slipHips.x.subVectors(this.outHips, bones[HIPS].position);
      slipHips.v.subVectors(this.outHips, this.oldHips).divideScalar(max(this.outDt ?? dt, 1e-3)).clampLength(0, 2);
      this.fresh = 1;
    }
    if (this.fresh) {
      const e = exp(-rate * dt); let left = 0;
      const go = (s) => { v0.copy(s.v).addScaledVector(s.x, rate).multiplyScalar(dt); s.v.addScaledVector(v0, -rate).multiplyScalar(e); s.x.add(v0).multiplyScalar(e); left = max(left, s.x.lengthSq()); };
      for (let i = 0; i < n; i++) { go(slip[i]); bones[i].quaternion.premultiply(fromVector(slip[i].x, q0)); }
      go(slipHips); bones[HIPS].position.add(slipHips.x);
      if (left < 1e-7) this.fresh = 0;
    }
    for (let i = 0; i < n; i++) { old[i].copy(out[i]); out[i].copy(bones[i].quaternion); }
    this.oldHips.copy(this.outHips); this.outHips.copy(bones[HIPS].position); this.outDt = dt;
  }

  /** Kinetic chain: power starts in the hips and passes through the waist to the chest, each a little later. First a small wind-up. */
  #chain() {
    const c = this.who, out = { hips: 0, waist: 0, chest: 0 }, strike = c.striking ?? (c.state === 'action' && c.current === 'Punch' ? c.actions.Punch : null);
    if (strike) {
      const t = strike.time - c.info.Punch.hit, beat = (late) => -0.5 * hump(t - late, -0.2, -0.11, -0.03) + hump(t - late, -0.1, -0.02, 0.24);
      const big = c.striking ? 1.5 : 1; // on the move the clip of the legs gives no turn at all
      out.hips = 0.13 * big * beat(-0.05); out.waist = 0.1 * big * beat(-0.02); out.chest = 0.14 * big * beat(0.01);
    } else if (c.state === 'action' && c.current === 'Kick') {
      const t = c.actions.Kick.time - c.info.Kick.hit;
      out.hips = 0.16 * (hump(t, -0.16, -0.03, 0.25) - 0.4 * hump(t, -0.34, -0.2, -0.1)); out.waist = -0.1 * hump(t, -0.13, 0.01, 0.28); out.chest = -0.2 * hump(t, -0.1, 0.04, 0.3);
    }
    return out;
  }

  /** Floor height and slope under a foot, asked again only after the foot has moved. */
  #floor(f, point, low) {
    if (!this.ground) { f.floor = this.who.position.y; return; }
    if (hypot(point.x - f.at.x, point.z - f.at.z) < 0.02 && abs(this.who.position.y - f.at.y) < 0.05) return;
    const y = this.who.position.y, g = (x, z) => { const h = this.ground(x, z, y); return Number.isFinite(h) && abs(h - y) < 0.42 ? h : y; };
    f.at.set(point.x, y, point.z);
    f.floor = g(point.x, point.z);
    if (!low) { f.normal.set(0, 1, 0); return; }
    const d = 0.07, px = g(point.x + d, point.z) - f.floor, mx = f.floor - g(point.x - d, point.z), pz = g(point.x, point.z + d) - f.floor, mz = f.floor - g(point.x, point.z - d);
    const same = (a, b) => (abs(a - b) < 0.012 && abs(a) < 0.07 ? (a + b) / 2 / d : 0); // the edge of a step is no slope
    f.normal.set(-same(px, mx), 1, -same(pz, mz)).normalize();
  }

  /** Foot locking, stride warping and steps on the spot: where each ankle has to be, in the model's space. */
  #plan(dt, { free, air, walking, turn }) {
    const c = this.who, { p, q, feet } = this, k = this.size, slow = c.weights.Walk + c.weights.Run < 0.12;
    let lowest = 0;
    feet.forEach((f, s) => {
      const ankle = LEG[s] + 2, toe = ankle + 1, other = feet[1 - s];
      f.goal.copy(p[ankle]); f.facing.copy(q[ankle]);
      const tip = v0.copy(p[toe]);
      const shift = free ? p[ankle].z * (this.leg - 1) * walking : 0; // stride warping
      f.goal.z += shift; tip.z += shift;
      const back = tip.z - f.last <= 0.002; f.last = tip.z;
      const down = free && !air && p[toe].y < this.low + (slow ? 0.02 : 0) && (slow || back);
      if (down) {
        if (!f.down) { f.lock.set(tip.x + f.x, 0, tip.z + f.z).applyMatrix4(this.world); f.turn = c.heading + f.yaw; f.step = 1; }
        // standing: a foot that ended up in the wrong place takes a small step
        v1.copy(f.lock).applyMatrix4(this.inverse);
        let dx = v1.x - tip.x, dz = v1.z - tip.z, dyaw = wrap(f.turn - c.heading);
        if (slow && f.step >= 1 && other.step >= 0.75 && (hypot(dx, dz) > 0.05 * k || abs(dyaw) > 0.32)) {
          const worse = other.down && other.step >= 1 && hypot(other.x, other.z) + abs(other.yaw) * 0.2 > hypot(dx, dz) + abs(dyaw) * 0.2 + 1e-3;
          if (!worse) { f.step = 0; f.from.copy(f.lock); f.turned = f.turn; }
        }
        if (f.step < 1) {
          f.step = min(1, f.step + dt / (abs(turn) > 1 ? 0.17 : 0.24));
          const e = ease(f.step);
          v2.copy(tip).setY(0).applyMatrix4(this.world);
          f.lock.lerpVectors(f.from, v2, e); f.turn = f.turned + wrap(c.heading + turn * 0.12 - f.turned) * e;
          v1.copy(f.lock).applyMatrix4(this.inverse); dx = v1.x - tip.x; dz = v1.z - tip.z; dyaw = wrap(f.turn - c.heading);
        }
        if (hypot(dx, dz) > 0.36 * k || abs(dyaw) > 1.1) { f.down = false; } else { f.x = dx; f.z = dz; f.yaw = dyaw; f.down = true; }
      } else f.down = false;
      if (!f.down) { const e = exp(-13 * dt); f.x *= e; f.z *= e; f.yaw *= e; f.step = 1; }
      // turn about the toes, then go to the place
      v1.subVectors(f.goal, tip).applyQuaternion(q0.setFromAxisAngle(Y, f.yaw));
      f.goal.set(tip.x + f.x, tip.y, tip.z + f.z).add(v1);
      f.facing.premultiply(q0);
      const lifted = f.step < 1 ? sin(PI * f.step) * 0.045 * k : 0;
      f.goal.y += lifted;
      // surface: height and slope under the foot
      let high = 0;
      if (!air && c.state !== 'down' && c.state !== 'getUp' && c.state !== 'sitting' && c.state !== 'sitDown' && c.state !== 'standUp') {
        v2.set(f.goal.x, 0, f.goal.z + 0.04 * k).applyMatrix4(this.world);
        this.#floor(f, v2, p[toe].y < this.low + 0.06 * k);
        high = (f.floor - c.position.y) / this.scale;
        const near = 1 - ease((p[toe].y + lifted - this.low) / (0.16 * k));
        if (f.normal.y < 0.9999 && near > 0) {
          v3.copy(f.normal).transformDirection(this.inverse);
          q1.setFromUnitVectors(Y, v3); q0.identity().slerp(q1, near);
          f.facing.premultiply(q0);
          f.goal.y += near * 0.07 * (1 - v3.y);
        }
      }
      f.y += (high - f.y) * (1 - exp(-(f.down ? 26 : 16) * dt));
      f.goal.y += f.y;
      lowest = min(lowest, f.y);
    });
    const a = feet[0], b = feet[1], apart = a.goal.z - b.goal.z;
    this.springs.slope.to(abs(apart) > 0.15 && walking > 0.3 && a.normal.y + b.normal.y < 1.9998 ? clamp((a.y - b.y) / apart, -0.5, 0.5) : 0, dt);
    this.lowest = lowest;
  }
  get scale() { return this.world.elements[5] || 1; }

  /** Put the hips where both legs reach the floor, then bend the legs to their goals. */
  #stand(dt, sink, air) {
    const { p, q, feet, bones } = this;
    let drop = this.lowest;
    feet.forEach((f, s) => { // never longer than the leg
      const u = LEG[s], long = (bones[u + 1].position.length() + bones[u + 2].position.length()) * 0.997;
      const flat = hypot(f.goal.x - p[u].x, f.goal.z - p[u].z), reach = sqrt(max(long * long - flat * flat, 0));
      drop = min(drop, f.goal.y + reach - p[u].y);
    });
    p[HIPS].y += this.springs.pelvis.to(air ? 0 : clamp(drop, -0.4, 0), dt) + (air ? 0 : sink);
    this.#spread(HIPS);
    if (air && !feet.some((f) => abs(f.x) + abs(f.z) + abs(f.y) > 1e-3)) return; // the clip's own legs
    feet.forEach((f, s) => { const u = LEG[s]; if (!air) this.#limb(u, f.goal, Z, 0.03); this.q[u + 2].copy(air ? q[u + 2] : f.facing); this.#spread2(u + 2); });
  }
  #spread2(i) { const t = i + 1; this.p[t].copy(this.bones[t].position).applyQuaternion(this.q[i]).add(this.p[i]); this.q[t].copy(this.q[i]).multiply(this.out[t]); }

  /** Bend an arm or a leg so that its end comes to a point. hint: which way the middle joint should go when it is nearly straight. */
  #limb(a, goal, hint, much) {
    const { p, bones } = this, b = a + 1, c = a + 2;
    const upper = bones[b].position.length(), lower = bones[c].position.length();
    const way = v1.subVectors(goal, p[a]), far = clamp(way.length(), abs(upper - lower) + 0.01, (upper + lower) * 0.998); way.normalize();
    const along = (upper * upper + far * far - lower * lower) / (2 * far);
    const side = v2.subVectors(p[b], p[a]).addScaledVector(hint, much); side.addScaledVector(way, -side.dot(way)).normalize();
    const mid = v3.copy(p[a]).addScaledVector(way, along).addScaledVector(side, sqrt(max(upper * upper - along * along, 0)));
    const end = v4.copy(p[a]).addScaledVector(way, far);
    this.#apply(a, q0.setFromUnitVectors(v0.subVectors(p[b], p[a]).normalize(), v5.subVectors(mid, p[a]).normalize()));
    this.#apply(b, q0.setFromUnitVectors(v0.subVectors(p[c], p[b]).normalize(), v5.subVectors(end, p[b]).normalize()));
  }

  /** Hand IK. */
  #reachOut(dt) {
    this.hands.forEach((h, s) => {
      h.k = clamp(h.k + (h.goal ? dt / 0.22 : -dt / 0.28), 0, 1);
      if (!h.k) return;
      const a = ARM[s], wrist = a + 2, { p, q, bones } = this, k = ease(h.k), sign = s ? -1 : 1;
      const goal = new THREE.Vector3().copy(h.at).applyMatrix4(this.inverse), out = h.normal ? new THREE.Vector3().copy(h.normal).transformDirection(this.inverse) : null;
      const was = [a, a + 1, wrist].map((i) => q[i].clone());
      if (out) { // fingers up along the surface, the palm against it
        const up = v0.copy(Y).addScaledVector(out, -out.y); if (up.lengthSq() < 0.05) up.set(0, 0, 1).addScaledVector(out, -out.z); up.normalize();
        goal.addScaledVector(up, -0.085 * this.size).addScaledVector(out, 0.03 * this.size);
        this.#limb(a, goal, v5.set(sign * 0.8, -1, -0.4), 0.25);
        const finger = bones[wrist].children.find((o) => /Middle1$/.test(o.name)), index = bones[wrist].children.find((o) => /Index1$/.test(o.name)), little = bones[wrist].children.find((o) => /Pinky1$/.test(o.name));
        if (finger && index && little) {
          const own = (x, z, m) => { const e = v2.crossVectors(x, z).normalize(); return m.makeBasis(x, v3.crossVectors(e, x).normalize(), e); };
          const f = v1.copy(finger.position).normalize(), w = v4.subVectors(index.position, little.position); // towards the thumb
          const palm = new THREE.Vector3().crossVectors(w, f).multiplyScalar(s ? 1 : -1).normalize(); // out of the palm
          own(f.clone(), palm, m0); own(new THREE.Vector3().copy(Y).addScaledVector(out, -out.y).lengthSq() < 0.05 ? new THREE.Vector3(0, 0, 1).addScaledVector(out, -out.z).normalize() : new THREE.Vector3().copy(Y).addScaledVector(out, -out.y).normalize(), out.clone().negate(), m1);
          q[wrist].setFromRotationMatrix(m1.multiply(m0.transpose()));
        }
      } else this.#limb(a, goal, v5.set(sign * 0.6, -1, -0.5), 0.1);
      if (k < 1) [a, a + 1, wrist].forEach((i, n) => q[i].copy(was[n].slerp(q[i], k)));
      p[a + 1].copy(bones[a + 1].position).applyQuaternion(q[a]).add(p[a]); p[wrist].copy(bones[wrist].position).applyQuaternion(q[a + 1]).add(p[a + 1]);
    });
  }

  /** Active ragdoll: points on sticks, pulled by muscles towards the clip. */
  #tumble(dt) {
    const d = this.doll, { p } = this, goal = PARTS.map(([i]) => p[i].clone().applyMatrix4(this.world));
    d.t += dt;
    if (d.t > d.lasts) { this.doll = null; return; }
    const first = !Number.isFinite(d.at[0].x), chest = [0.45, 1, 1.15, 1, 1, 0.5, 0.5, 0.2, 0.2, 0.25, 0.25, 0, 0, 0, 0];
    const vel = v0.set(0, 0, 0); if (first && d.limp) vel.set(sin(this.who.heading), 0, cos(this.who.heading)).multiplyScalar(this.who.speed * 0.6);
    d.at.forEach((a, i) => { if (first) { a.copy(goal[i]); d.was[i].copy(a).addScaledVector(vel, -1 / 60); } d.was[i].addScaledVector(d.blow, -chest[i] / 60); });
    d.blow.set(0, 0, 0);
    const scale = this.scale, long = STICKS.map(([a, b]) => goal[a].distanceTo(goal[b])), floor = this.who.position.y;
    const n = clamp(Math.round(dt * 60), 1, 6), h = dt / n, ratio = h * 60;
    for (let step = 0; step < n; step++) {
      const t = d.t - dt + h * (step + 1), muscle = d.limp ? 3.5 + 22 * ease((t - d.limp) / 0.4) : 11 + 10 * ease(t / 0.4), pull = 1 - exp(-muscle * h);
      const own = (i) => (i >= 11 && !d.limp ? 1 : pull); // after a blow he stays on his feet
      d.at.forEach((a, i) => {
        v1.subVectors(a, d.was[i]).multiplyScalar(exp(-1.6 * h)); d.was[i].copy(a);
        a.add(v1); a.y -= 9.8 * h * h * (d.limp ? 1 - ease((t - d.limp) / 0.3) : 0.1) / max(ratio, 1e-3) * ratio;
        a.lerp(goal[i], own(i));
        const low = floor + min(PARTS[i][1] * scale, goal[i].y - floor);
        if (a.y < low) { a.y = low; d.was[i].lerp(a, 0.5); d.was[i].y = a.y; }
      });
      for (let j = 0; j < 6; j++) STICKS.forEach(([a, b], s) => {
        v1.subVectors(d.at[b], d.at[a]); const l = v1.length() || 1e-6; v1.multiplyScalar((l - long[s]) / l / 2);
        d.at[a].add(v1); d.at[b].sub(v1);
      });
    }
    // the bones follow the points
    const k = 1 - ease((d.t - d.lasts + 0.25) / 0.25), at = d.at.map((a, i) => a.clone().lerp(goal[i], 1 - k).applyMatrix4(this.inverse));
    const frame = (side, up, m) => { const x = side.normalize(), z = new THREE.Vector3().crossVectors(x, up).normalize(); return m.makeBasis(x, new THREE.Vector3().crossVectors(z, x), z); };
    const rigid = (i, s0, s1, up, fromUp) => { // turn joint i so that its crossbar and its upright fit
      frame(new THREE.Vector3().subVectors(p[PARTS[s0][0]], p[PARTS[s1][0]]), fromUp, m0); frame(new THREE.Vector3().subVectors(at[s0], at[s1]), up, m1);
      this.#apply(i, q0.setFromRotationMatrix(m1.multiply(m0.transpose())));
    };
    const point = (i, child, to) => { v1.subVectors(p[child], p[i]).normalize(); v2.subVectors(to, p[i]); if (v2.lengthSq() > 1e-6) this.#apply(i, q0.setFromUnitVectors(v1, v2.normalize())); };
    p[HIPS].copy(at[0]); this.#spread(HIPS);
    rigid(HIPS, 9, 10, new THREE.Vector3().subVectors(at[1], at[0]), new THREE.Vector3().subVectors(p[SPINE2], p[HIPS]));
    point(SPINE, SPINE2, at[1]);
    rigid(SPINE2, 3, 4, new THREE.Vector3().subVectors(at[2], at[1]), new THREE.Vector3().subVectors(p[HEAD], p[SPINE2]));
    point(ARM[0], 8, at[5]); point(8, 9, at[7]); point(ARM[1], 12, at[6]); point(12, 13, at[8]);
    for (const [s, knee, foot] of [[0, 11, 13], [1, 12, 14]]) { const u = LEG[s], f = this.q[u + 2].clone(); point(u, u + 1, at[knee]); point(u + 1, u + 2, at[foot]); if (!d.limp) { this.q[u + 2].copy(f); this.#spread2(u + 2); } }
  }

  /** Back into the bones. */
  #write() {
    const { bones, q, p } = this;
    for (let i = 0; i < 22; i++) { if (i) q0.copy(q[PARENT[i]]).invert().multiply(q[i]); else q0.copy(q[0]); if (this.amount < 1) bones[i].quaternion.copy(this.clip[i]).slerp(q0, ease(this.amount)); else bones[i].quaternion.copy(q0); }
    if (this.amount < 1) bones[HIPS].position.copy(this.clipHips).lerp(p[HIPS], ease(this.amount)); else bones[HIPS].position.copy(p[HIPS]);
  }

  #warpBody(dt) {
    const g = this.goal, c = this.who; if (!g) return;
    if (c.wish.lengthSq() > 0.01 && c.state === 'free') { this.goal = null; return; } // the player decides
    const a = 1 - g.left / g.all, b = min(1, a + dt / g.all), part = b >= 1 ? 1 : (ease(b) - ease(a)) / (1 - ease(a)); g.left -= dt;
    if (g.position) { c.position.x += (g.position.x - c.position.x) * part; c.position.z += (g.position.z - c.position.z) * part; }
    if (g.heading !== null) c.heading += wrap(g.heading - c.heading) * part;
    if (b >= 1) this.goal = null;
  }
}

function toVector(q, out) { const s = q.w < 0 ? -1 : 1, l = hypot(q.x, q.y, q.z); return l < 1e-7 ? out.set(0, 0, 0) : out.set(q.x, q.y, q.z).multiplyScalar(s * 2 * Math.atan2(l, q.w * s) / l); }
function fromVector(v, out) { const a = v.length(); return a < 1e-7 ? out.identity() : out.setFromAxisAngle(v5.copy(v).divideScalar(a), a); }
