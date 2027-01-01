import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { refineMaterials } from './materials.js';

const damp = (from, to, rate, dt) => to + (from - to) * Math.exp(-rate * dt);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const turnTowards = (from, to, step) => from + THREE.MathUtils.clamp(wrap(to - from), -step, step);

const UPPER = /^(Spine|Neck|Head|(Left|Right)(Shoulder|Arm|ForeArm|Hand))/; // bones a punch moves while the legs do something else
const RUN_SPEED = 3.9; // of people; an animal goes at the speed its clips were made for
const WALK_SPEED = 1.45;
const TURN_RATE = 9; // rad/s while moving
const SPIN_RATE = 2.6; // rad/s when turning on the spot

const LIMBS = [['Arm', 'ForeArm', 'Hand'], ['UpLeg', 'Leg', 'Foot']];

/** Move the end of an arm or leg to a point (world space). It keeps bending the way it does, and the hand or foot keeps its direction. */
export function reach(root, mid, end, goal) {
  const at = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
  const facing = (o) => o.getWorldQuaternion(new THREE.Quaternion());
  const turn = (o, from, to) => { // by the angle between two world directions
    const q = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize()).multiply(facing(o));
    o.quaternion.copy(facing(o.parent).invert().multiply(q));
    o.updateWorldMatrix(false, true);
  };
  root.updateWorldMatrix(true, true);
  const [a, b, c] = [root, mid, end].map(at), kept = facing(end);
  const upper = a.distanceTo(b), lower = b.distanceTo(c);
  const way = goal.clone().sub(a), far = Math.min(way.length(), (upper + lower) * 0.998);
  way.normalize();
  const along = (upper ** 2 + far ** 2 - lower ** 2) / (2 * far);
  const side = b.clone().sub(a);
  side.addScaledVector(way, -side.dot(way)).normalize();
  const bend = a.clone().addScaledVector(way, along).addScaledVector(side, Math.sqrt(Math.max(upper ** 2 - along ** 2, 0)));
  turn(root, b.clone().sub(a), bend.clone().sub(a));
  turn(mid, at(end).sub(at(mid)), a.clone().addScaledVector(way, far).sub(at(mid)));
  end.quaternion.copy(facing(end.parent).invert().multiply(kept));
  end.updateWorldMatrix(false, true);
}

/** Turn a bone about an axis given in world space, on top of the pose it is in. */
function tilt(bone, axis, angle) {
  const up = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  const q = new THREE.Quaternion().setFromAxisAngle(axis, angle).multiply(up);
  bone.quaternion.premultiply(up.invert().multiply(q));
}

/** Weights of the face shapes in the model for each named expression. */
export const EXPRESSIONS = {
  neutral: { smile: 0.05, browInnerUp: 0.05 },
  happy: { smile: 0.7, squint: 0.2 },
  sad: { frown: 0.75, browInnerUp: 1 },
  angry: { browDown: 1, squint: 0.4, sneer: 0.5, frown: 0.25 },
  surprised: { browUp: 1, eyesWide: 1, mouthOpen: 0.7 },
  thinking: { browDown: 0.35, browInnerUp: 0.3, pucker: 0.35, squint: 0.3 },
  laughing: { smile: 1, mouthOpen: 0.32, squint: 0.55, browUp: 0.25 },
  afraid: { browInnerUp: 1, browUp: 0.5, eyesWide: 1, mouthOpen: 0.22, mouthWide: 0.45 },
  disgusted: { sneer: 1, browDown: 0.6, squint: 0.45, frown: 0.5 },
  sleepy: { blinkL: 0.5, blinkR: 0.5, browInnerUp: 0.3, mouthOpen: 0.06 },
  // these two need the sides of the face apart, which only the close-up copy has
  smug: { smileL: 0.85, browUpR: 0.8, browDownL: 0.2, squint: 0.25 },
  wink: { blinkR: 1, smileR: 0.7, smile: 0.25, browDownR: 0.35 },
};
const ACTIVITY_FACE = { Wave: 'happy', Dance: 'happy', Punch: 'angry', Kick: 'angry', HitReact: 'surprised', Fall: 'surprised', Lying: 'sad', HandsUp: 'surprised', Scold: 'angry', Cheer: 'happy', Offer: 'happy', Selfie: 'happy', Peace: 'happy' };
const HANDS = /^(Ride|Drive|Pedal|HandsUp)/; // no hand left for a bag
const ROUGH = /^(Punch|Kick|HitReact|Fall|Lying|GetUp|Ride|Drive|Pedal)/; // not lent to children

/**
 * A controllable human. Add `character.object` to a scene, call `move()` with the wanted
 * direction and `update(dt)` once per frame. Everything else is one call per action:
 * `jump()`, `wave()`, `dance()`, `spin()`, `sit(seat)`, `stand()`, `punch()`, `kick()`, `hit()`, `fall()`,
 * `getUp()`, `handsUp()`, `float()`, and `ride(vehicle, clip)` with `leave()`. The face is separate and
 * works during any action: `express(name)` and `talk(seconds)`. He blinks by himself.
 * `new Motion(character)` from motion.js makes humans move more naturally on top of all this.
 * Not every model has every clip: ghosts and animals have their own set. A call the model has no clip for returns false.
 */
export class Character extends THREE.EventDispatcher {
  /**
   * @param {string|ArrayBuffer} source URL of character.glb, or its bytes
   * @param {{clips?: Character}} [options] `clips`: someone already loaded who lends his movements, for the light
   *   copies in assets/ringan, which bring only what he can't do
   */
  static async load(source, { clips } = {}) {
    const loader = new GLTFLoader();
    const gltf = typeof source === 'string' ? await loader.loadAsync(source) : await loader.parseAsync(source, '');
    if (clips) {
      const child = gltf.animations.some((c) => c.name === 'Idle' && c.userData?.peaceful);
      gltf.animations.push(...clips.lend(gltf.scene).filter((c) => !gltf.animations.some((own) => own.name === c.name) && !(child && ROUGH.test(c.name))));
    }
    return new Character(gltf);
  }

  constructor(gltf) {
    super();
    this.object = new THREE.Group();
    this.object.name = 'Character';
    this.object.add(gltf.scene);
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false; // bounds are those of the rest pose
    });
    refineMaterials(gltf.scene);
    this.props = []; // things held only during some clips
    this.bags = []; // things carried all the time, put away while both hands are needed
    gltf.scene.traverse((o) => { if (o.name.startsWith('Prop_')) { o.visible = false; this.props.push(o); } if (o.name.startsWith('Bawaan_')) this.bags.push(o); });
    this.faces = []; // meshes that carry face shapes
    gltf.scene.traverse((o) => o.morphTargetDictionary && this.faces.push(o));
    this.face = {}; // current weight of every face shape
    for (const m of this.faces) for (const n in m.morphTargetDictionary) this.face[n] = 0;
    this.expression = null; // null: follow the activity
    this.expressionLeft = 0;
    this.talkLeft = 0;
    this.nextBlink = 2;
    this.gaze = null; // [to his left, up], -1..1: where the eyes point; null: they wander a little by themselves
    this.glance = [0, 0];
    this.nextGlance = 0;
    this.clock = 0;
    this.clips = gltf.animations;
    this.hips = gltf.scene.getObjectByName('Hips')?.position.y; // standing at rest, before any clip moves them
    this.mixer = new THREE.AnimationMixer(gltf.scene);
    this.actions = {};
    this.info = {};
    for (const clip of gltf.animations) {
      const action = this.mixer.clipAction(clip);
      this.info[clip.name] = { ...clip.userData, duration: clip.duration };
      if (!this.info[clip.name].loop) {
        action.setLoop(THREE.LoopOnce);
        action.clampWhenFinished = true;
      }
      action.play();
      action.setEffectiveWeight(clip.name === 'Idle' ? 1 : 0);
      this.actions[clip.name] = action;
    }
    const own = this.info.SitIdle?.floor || this.info.Crawl || this.info.Walk?.own; // cats and babies have their own pace
    this.pace = own ? { walk: this.info.Walk.speed, run: this.info.Run.speed } : { walk: WALK_SPEED, run: RUN_SPEED };
    gltf.scene.updateMatrixWorld(true);
    this.height = gltf.scene.getObjectByName('Head')?.getWorldPosition(new THREE.Vector3()).y ?? 1.5; // of the head's joint, for cameras
    this.weights = Object.fromEntries(Object.keys(this.actions).map((n) => [n, n === 'Idle' ? 1 : 0]));
    this.striking = null; // the upper-body punch while it plays over the legs' own movement
    const punch = gltf.animations.find((c) => c.name === 'Punch');
    if (punch) {
      const upper = new THREE.AnimationClip('PunchUpper', punch.duration, punch.tracks.filter((t) => UPPER.test(t.name)));
      this.actions.PunchUpper = this.mixer.clipAction(upper).setLoop(THREE.LoopOnce);
      this.actions.PunchUpper.clampWhenFinished = true;
    }
    this.state = 'free'; // free | action | approach | sitDown | sitting | standUp | down | getUp | pose | riding
    this.speed = 0;
    this.phase = 0;
    this.wish = new THREE.Vector3();
    this.running = false;
    this.floating = false;
    this.spinLeft = 0;
    this.current = null; // name of the one-shot being played
    this.seat = null;
    this.reported = 'Idle';
    this.starts = 0; // clips started so far
    this.motion = null; // the optional layer of motion.js: foot locking, leaning, landing and so on
  }

  /** Copies of all movements that fit another model with the same bones: only the height of the hips differs. */
  lend(scene) {
    const k = scene.getObjectByName('Hips').position.y / this.hips;
    return this.clips.map((clip) => {
      const copy = clip.clone();
      copy.userData = clip.userData;
      copy.tracks = clip.tracks.map((t) => {
        if (t.name !== 'Hips.position') return t; // shared, not copied
        const own = t.clone();
        own.values = own.values.map((v) => v * k);
        return own;
      });
      return copy;
    });
  }

  get position() { return this.object.position; }
  get heading() { return this.object.rotation.y; }
  set heading(a) { this.object.rotation.y = a; }

  /** What he is doing, for a HUD or game logic. */
  get activity() {
    if (this.striking) return 'Punch';
    if (this.state === 'action') return this.current;
    if (this.state === 'sitting') return 'SitIdle';
    if (this.state === 'sitDown') return 'SitDown';
    if (this.state === 'standUp') return 'StandUp';
    if (this.state === 'down') return this.#done() ? 'Lying' : 'Fall';
    if (this.state === 'getUp') return 'GetUp';
    if (this.state === 'pose' || this.state === 'riding') return this.current;
    if (this.floating) return 'Float';
    if (this.crawling) return 'Crawl';
    if (this.spinLeft) return 'Spin';
    return this.speed > (this.pace.walk + this.pace.run) / 2 ? 'Run' : this.speed > 0.15 ? 'Walk' : 'Idle';
  }

  /**
   * Ask him to walk or run. Call every frame; (0, 0) means stop.
   * @param {number} x world direction, any length up to 1
   * @param {number} z
   */
  move(x, z, run = false) {
    this.wish.set(x, 0, z);
    if (this.wish.length() > 1) this.wish.normalize();
    this.running = run;
    if (this.wish.lengthSq() < 0.01) return;
    this.spinLeft = 0;
    if (this.state === 'sitting') this.stand();
    else if (this.state === 'down') this.getUp();
    else if (this.state === 'approach' || this.state === 'pose') this.state = 'free';
    else if (this.state === 'action' && this.current === 'Punch' && this.actions.PunchUpper) { // the arms go on by themselves
      this.#strike(this.actions.Punch.time);
      this.state = 'free';
    } else if (this.state === 'action' && this.current !== 'Jump' && this.current !== 'Kick') this.state = 'free';
  }

  jump() {
    // a running jump skips most of the standing crouch
    return this.#play('Jump', this.speed > 0.5 ? 0.33 : 0.1);
  }

  wave() { return this.#play('Wave'); }
  dance() { return this.#play('Dance'); }
  /**
   * A gesture only some models have, by the name of its clip: 'Scold', 'Cheer', 'Salute', 'Direct', 'Phone', 'Count', 'Offer', 'Greet', 'Selfie', 'Peace', 'Sweep', 'Hoe', 'Smoke' or 'Crow'.
   * What it needs in the hand (`info[name].prop`) shows up while it lasts.
   */
  act(name) { return this.#play(name); }
  /** The long stretch of cats and dogs. */
  stretch() { return this.#play('Stretch'); }
  /** Animals: graze, or eat off the ground. */
  eat() { return this.#play('Eat'); }

  /**
   * Hit and kick with the right hand and foot. They land `info.Punch.hit` and `info.Kick.hit` seconds in.
   * Both work on the move, and he can hit in the middle of a kick.
   */
  punch() {
    const busy = this.state === 'action' && this.current === 'Kick';
    if (!this.actions.PunchUpper || !(busy || (this.state === 'free' && !this.floating && !this.crawling && this.wish.length() > 0.1))) return this.#play('Punch');
    this.spinLeft = 0;
    this.#strike(0);
    return true;
  }
  kick() { return this.#play('Kick'); }
  /** Stagger back from a blow. */
  hit() { return this.#play('HitReact'); }

  /** Fall on his back and stay there until `getUp()`, or until asked to walk. */
  fall() {
    if (!['free', 'action', 'pose'].includes(this.state) || !this.actions.Fall) return false;
    this.spinLeft = 0;
    this.#start('Fall');
    this.state = 'down';
    return true;
  }

  getUp() {
    if (this.state !== 'down' || !this.#done()) return false;
    this.#start('GetUp');
    this.state = 'getUp';
    return true;
  }

  /** Stand with raised hands. `handsUp(false)` lowers them, and so does walking. */
  handsUp(on = true) {
    if (!on) { if (this.state === 'pose') this.state = 'free'; return true; }
    if (!this.actions.HandsUp || (this.state !== 'free' && this.state !== 'action')) return false;
    this.#start('HandsUp');
    this.state = 'pose';
    return true;
  }

  /** Rise off the ground (ghosts only). `move()` then glides instead of walking. */
  float(on = true) {
    if (!this.actions.Float) return false;
    this.floating = on;
    if (on && ['pose', 'action'].includes(this.state)) this.state = 'free';
    return true;
  }

  /** Go on all fours (babies only). `move()` then crawls instead of walking. */
  crawl(on = true) {
    if (!this.actions.Crawl) return false;
    this.crawling = on;
    if (on && ['pose', 'action'].includes(this.state)) this.state = 'free';
    return true;
  }

  /** Sit on the floor (babies only). `sitFloor(false)` gets up again, and so does walking. */
  sitFloor(on = true) {
    if (!on) { if (this.state === 'pose') this.state = 'free'; return true; }
    if (!this.actions.SitFloor || (this.state !== 'free' && this.state !== 'action')) return false;
    this.crawling = false;
    this.#start('SitFloor');
    this.state = 'pose';
    return true;
  }

  /**
   * Get on a vehicle at once. He becomes a child of it and moves along. On a motorbike or a bicycle his hands and
   * feet go to its own grips and foot rests or pedals, whatever bike the clip was made for, and the hands follow the handlebar.
   * @param {THREE.Object3D} vehicle a model from the vehicle builder, or `Vehicle.object`
   * @param {string} clip RideScooter, RideTrail, RidePillion, Pedal or Drive
   * @param {number[]} [seat] where he sits, in the vehicle's space; default: the seat the clip was made for
   */
  ride(vehicle, clip, seat = this.info[clip]?.seat) {
    if (!this.actions[clip] || this.state === 'riding') return false;
    this.ground = this.object.parent;
    vehicle.add(this.object);
    this.object.position.fromArray(seat).sub(new THREE.Vector3().fromArray(this.info[clip].seat));
    this.object.rotation.set(0, 0, 0);
    this.speed = this.spinLeft = 0;
    this.#start(clip);
    this.state = 'riding';
    this.holds = [];
    this.sway = { pitch: 0, roll: 0 }; // lean of the upper body on the vehicle, in radians: forward, and to his right; the hands stay on the grips
    this.spine = ['Spine', 'Spine1', 'Spine2', 'Head'].map((n) => this.object.getObjectByName(n)).filter(Boolean).map((bone) => ({ bones: [bone], share: bone.name === 'Head' ? -0.8 : 0 }));
    for (const b of this.spine) b.share ||= 1 / (this.spine.length - 1);
    const { kind, grips, feet, lean } = vehicle.getObjectByName('Vehicle')?.userData ?? {};
    if ((kind === 'motorbike' || kind === 'bicycle') && clip !== 'RidePillion' && grips && feet) {
      if (lean) this.sway.pitch = lean; // low handlebars
      const pedals = ['PedalL', 'PedalR'].map((n) => vehicle.getObjectByName(n)), level = pedals.map((o) => o?.parent.rotation.x);
      const steer = vehicle.getObjectByName('Steer'), angle = steer.rotation.y;
      steer.rotation.y = 0; // the grips are given for a straight handlebar
      pedals.forEach((o) => { if (o) o.parent.rotation.x = o.rotation.x = 0; });
      vehicle.updateWorldMatrix(true, true);
      [[grips, steer, [0, 0.045, -0.085]], [feet, vehicle, [0, 0.095, -0.05]]].forEach(([points, under, wrist], limb) => points.forEach((p, i) => {
        const on = (limb && pedals[i]) || under;
        const bones = LIMBS[limb].map((n) => this.object.getObjectByName((i ? 'Right' : 'Left') + n));
        const at = on.worldToLocal(vehicle.localToWorld(new THREE.Vector3().fromArray(p).add(new THREE.Vector3().fromArray(wrist)))); // of the wrist or ankle
        if (bones.every(Boolean)) this.holds.push({ bones, on, at });
      }));
      steer.rotation.y = angle;
      pedals.forEach((o, i) => { if (o) { o.parent.rotation.x = level[i]; o.rotation.x = -level[i]; } });
    }
    return true;
  }

  /** Step off, `aside` metres to the left of the vehicle's middle. */
  leave(aside = 0.75) {
    if (this.state !== 'riding') return false;
    const vehicle = this.object.parent;
    const p = vehicle.localToWorld(new THREE.Vector3(aside, 0, -0.1));
    const ahead = vehicle.localToWorld(new THREE.Vector3(aside, 0, 0.9)).sub(p);
    p.y = vehicle.getWorldPosition(new THREE.Vector3()).y; // the vehicle may be leaning
    this.ground.add(this.object);
    this.ground.worldToLocal(p);
    this.object.position.set(p.x, p.y, p.z);
    this.heading = Math.atan2(ahead.x, ahead.z);
    this.state = 'free';
    return true;
  }

  /**
   * Change the face. It stays until changed, or for `seconds` if given.
   * @param {keyof EXPRESSIONS | null} name null goes back to matching what he is doing
   */
  express(name, seconds = Infinity) {
    if (name !== null && !EXPRESSIONS[name]) return false;
    this.expression = name;
    this.expressionLeft = seconds;
    return true;
  }

  /** Move the mouth as if speaking. Pass the length of the audio or an estimate; 0 stops. */
  talk(seconds) { this.talkLeft = seconds; }

  /** Turn on the spot by an angle in radians (default: one full turn). */
  spin(angle = Math.PI * 2) {
    if (this.state !== 'free') return false;
    this.spinLeft = angle;
    return true;
  }

  /**
   * Walk to a seat and sit down on it. An animal sits down where it is and needs no seat.
   * @param {{position: THREE.Vector3, heading: number}} seat centre of the seat on the floor and
   *   the direction the sitter faces. Seats should be `info.SitIdle.seat` metres high.
   */
  sit(seat) {
    if (!this.actions.SitDown || (this.state !== 'free' && !(this.state === 'action' && this.current !== 'Jump'))) return false;
    this.floating = false;
    this.spinLeft = 0;
    if (this.info.SitIdle.floor) { this.#start('SitDown'); this.state = 'sitDown'; return true; }
    this.seat = seat;
    this.state = 'approach';
    this.approachTime = 0;
    return true;
  }

  stand() {
    if (this.state !== 'sitting') return false;
    this.#start('StandUp', 0, 0.8);
    this.state = 'standUp';
    return true;
  }

  #start(name, at = 0, rate = 1) {
    const a = this.actions[name];
    a.reset();
    a.time = at;
    a.timeScale = rate;
    a.play();
    this.current = name;
    this.starts++;
  }

  #play(name, at) {
    if (!this.actions[name]) return false;
    if (this.state !== 'free' && this.state !== 'pose' && !(this.state === 'action' && this.current !== 'Jump')) return false;
    this.spinLeft = 0;
    this.#start(name, at);
    this.state = 'action';
    return true;
  }

  /** The punch of the upper body alone, on top of whatever the legs do. */
  #strike(at) {
    this.striking = this.actions.PunchUpper;
    this.striking.reset().play();
    this.striking.time = at;
    this.striking.setEffectiveWeight(0);
  }

  #done(margin = 0) {
    const a = this.actions[this.current];
    return a.time >= this.info[this.current].duration - margin - 1e-3;
  }

  update(dt) {
    dt = Math.min(dt, 0.1);
    const motion = this.motion?.begin(dt) ? this.motion : null;
    let target = 0;
    let face = null;

    if (this.state === 'approach') {
      const s = this.seat;
      const back = -this.info.SitIdle.back - 0.02;
      const goal = new THREE.Vector3(Math.sin(s.heading), 0, Math.cos(s.heading)).multiplyScalar(back).add(s.position);
      const to = goal.sub(this.position).setY(0);
      const dist = to.length();
      this.approachTime += dt;
      if (dist > 0.05 && this.approachTime < 8) {
        face = dist > 0.12 ? Math.atan2(to.x, to.z) : null;
        target = Math.min(this.pace.walk, dist * 3 + 0.15);
        if (dist < 0.35) { // last step: glide in while already turning around
          this.position.addScaledVector(to.normalize(), Math.min(dist, dt * 0.7));
          face = s.heading;
          target = 0;
        }
      } else if (this.approachTime >= 8) {
        this.state = 'free'; // something is in the way
      } else {
        face = s.heading;
        if (Math.abs(wrap(s.heading - this.heading)) < 0.04) {
          if (motion) motion.warp({ position: to.add(this.position), heading: s.heading, seconds: 0.45 }); // the last centimetres go while he bends
          else this.heading = s.heading;
          this.#start('SitDown');
          this.state = 'sitDown';
        }
      }
    } else if (this.state === 'free' || this.current === 'Jump' || (this.state === 'action' && this.current === 'Kick')) {
      const k = this.wish.length();
      if (k > 0.1) {
        target = k * (this.current === 'Kick' && this.state === 'action' ? this.pace.walk * 0.7 : this.crawling ? this.info.Crawl.speed * 1.5 : this.floating && this.info.Float.speed ? this.info.Float.speed * (this.running ? 1.6 : 1) : this.running ? this.pace.run : this.pace.walk);
        face = Math.atan2(this.wish.x, this.wish.z);
      }
    }
    if (motion) { target *= motion.pace; this.actions.Jump && (this.actions.Jump.timeScale = this.current === 'Jump' ? motion.hang(this.actions.Jump.time) : 1); }
    if (this.state === 'sitDown' && this.#done()) this.state = 'sitting';
    if ((this.state === 'standUp' || this.state === 'getUp') && this.#done()) this.state = 'free';
    if (this.state === 'action' && (this.#done(0.05) || motion?.runsOn)) this.state = 'free';

    // heading and travel
    let turning = 0;
    if (this.spinLeft) {
      const step = Math.sign(this.spinLeft) * Math.min(Math.abs(this.spinLeft), SPIN_RATE * dt);
      this.heading += step;
      this.spinLeft -= step;
      if (Math.abs(this.spinLeft) < 1e-4) this.spinLeft = 0;
      turning = 1;
    } else if (face !== null) {
      const off = Math.abs(wrap(face - this.heading));
      this.heading = turnTowards(this.heading, face, (target ? TURN_RATE : 4) * dt);
      if (!target && off > 0.05) turning = 1;
      if (off > 1.2) target *= 0.35; // slow down for sharp turns
    }
    this.speed = damp(this.speed, target, target > this.speed ? 6 : 9, dt);
    if (this.speed < 0.01) this.speed = 0;
    if (this.state !== 'riding' && (this.state !== 'approach' || this.speed > 0.2)) {
      this.position.x += Math.sin(this.heading) * this.speed * dt;
      this.position.z += Math.cos(this.heading) * this.speed * dt;
    }

    this.#blend(dt, turning, motion);
    if (this.striking) { // the mixer averages clips by weight, so a heavy one takes over the bones it moves
      const left = this.info.Punch.duration - this.striking.time;
      if (left < 0.02 || !['free', 'action'].includes(this.state)) { this.striking.stop(); this.striking = null; }
      else this.striking.setEffectiveWeight(30 * THREE.MathUtils.smoothstep(Math.min(this.striking.time / 0.12, left / 0.25), 0, 1) ** 3);
    }
    // the mixer only writes bones whose clip value changed, so give it back the clip's own pose before reaching again
    if (this.state === 'riding') for (const h of [...this.holds, ...this.spine]) h.clip?.forEach((q, i) => h.bones[i].quaternion.copy(q));
    this.mixer.update(dt);
    if (this.state === 'riding') {
      for (const h of [...this.holds, ...this.spine]) h.clip = h.bones.map((b) => b.quaternion.clone());
      if (this.sway.pitch || this.sway.roll) {
        this.object.updateWorldMatrix(true, true);
        const [side, , ahead] = [0, 1, 2].map((k) => new THREE.Vector3().setFromMatrixColumn(this.object.matrixWorld, k).normalize());
        for (const { bones: [b], share } of this.spine) { tilt(b, side, this.sway.pitch * share); tilt(b, ahead, this.sway.roll * share); b.updateWorldMatrix(false, true); }
      }
      for (const h of this.holds) reach(...h.bones, h.on.localToWorld(h.at.clone()));
    }
    motion?.apply(dt);
    this.#animateFace(dt);
    const activity = this.activity;
    if (activity !== this.reported) {
      this.reported = activity;
      const prop = (this.info[activity] ?? this.info.Idle)?.prop; // turning on the spot has no clip of its own
      for (const o of this.props) o.visible = !!prop && o.name.startsWith(`Prop_${prop}`);
      for (const o of this.bags) o.visible = !HANDS.test(activity);
      this.dispatchEvent({ type: 'activity', activity });
    }
  }

  #animateFace(dt) {
    this.clock += dt;
    this.expressionLeft -= dt;
    if (this.expressionLeft <= 0) this.expression = null;
    const goal = { ...EXPRESSIONS[this.expression ?? ACTIVITY_FACE[this.activity] ?? 'neutral'] };
    if (this.talkLeft > 0) {
      this.talkLeft -= dt;
      const t = this.clock;
      const syllable = Math.max(0, Math.sin(t * 17) * 0.6 + Math.sin(t * 10.3 + 1) * 0.5);
      goal.mouthOpen = 0.08 + syllable * 0.5;
      goal.pucker = Math.max(0, Math.sin(t * 6.1)) * 0.35;
      goal.smile = (goal.smile ?? 0) * 0.6;
    }
    for (const n in this.face) if (!n.startsWith('look')) this.face[n] = damp(this.face[n], Math.max(goal[n] ?? 0, this.info.Idle?.face?.[n] ?? 0), this.talkLeft > 0 ? 22 : 9, dt);

    // the eyes are never quite still: small quick jumps, for models whose eyes can turn
    if ('lookLeft' in this.face) {
      if (this.clock > this.nextGlance) {
        const far = Math.random() < 0.2 ? 0.45 : 0.12;
        this.glance = [(Math.random() - 0.5) * 2 * far, (Math.random() - 0.6) * far];
        this.nextGlance = this.clock + 0.5 + Math.random() * 2.2;
      }
      const [x, y] = this.gaze ?? this.glance;
      Object.entries({ lookLeft: x, lookRight: -x, lookUp: y, lookDown: -y }).forEach(([n, v]) => { this.face[n] = damp(this.face[n], Math.max(v, 0), 40, dt); });
    }

    // blink every few seconds: 70 ms down, 110 ms up
    if (this.clock > this.nextBlink + 0.18) this.nextBlink = this.clock + 1.8 + Math.random() * 3.5;
    const b = this.clock - this.nextBlink;
    const lid = b < 0 ? 0 : b < 0.07 ? b / 0.07 : Math.max(0, 1 - (b - 0.07) / 0.11);
    for (const m of this.faces) {
      for (const [n, i] of Object.entries(m.morphTargetDictionary)) {
        let w = this.face[n];
        if (n.startsWith('blink')) w = Math.max(lid, w, (this.face.lookDown ?? 0) * 0.35);
        else if (n === 'squint' || n === 'eyesWide') w *= 1 - lid; // these push the lids too
        m.morphTargetInfluences[i] = w;
      }
    }
  }

  /** Choose clip weights. Walk and run share one phase, so their steps stay in sync. */
  #blend(dt, turning, motion) {
    const goal = Object.fromEntries(Object.keys(this.weights).map((n) => [n, 0]));
    const walk = this.info.Walk.speed;
    const run = this.info.Run.speed;
    let rate = 10;
    const gait = motion?.gait(this.speed, this.info.Walk, this.info.Run, dt, turning);
    if (this.state === 'action' || ['sitDown', 'standUp', 'down', 'getUp', 'pose', 'riding'].includes(this.state)) {
      goal[this.current] = 1;
      rate = this.current === 'SitFloor' ? 5 : { action: this.info[this.current].hit ? 30 : 12, pose: 9, riding: 60 }[this.state] ?? 25;
    } else if (this.state === 'sitting') {
      goal.SitIdle = 1;
      rate = 25;
    } else if (this.floating) {
      goal.Float = 1;
      rate = 3;
    } else if (this.crawling) {
      goal.Crawl = 1;
      rate = 5;
      this.actions.Crawl.timeScale = 0; // the knees stop where they are when the baby stops
      this.actions.Crawl.time = (this.actions.Crawl.time + (Math.max(this.speed, turning * 0.1) / this.info.Crawl.speed) * dt) % this.info.Crawl.duration;
    } else if (gait) { // turning on the spot needs no walk: the feet step by themselves
      goal.Idle = 1 - gait.w;
      goal.Walk = gait.w * (1 - gait.r);
      goal.Run = gait.w * gait.r;
      rate = 14;
    } else {
      const v = this.speed;
      const r = THREE.MathUtils.clamp((v - walk) / (run - walk), 0, 1);
      const w = Math.max(THREE.MathUtils.smoothstep(v, 0, walk * 0.8), turning * 0.45);
      goal.Idle = 1 - w;
      goal.Walk = w * (1 - r);
      goal.Run = w * r;
    }
    let sum = 0;
    for (const n in goal) {
      this.weights[n] = motion?.cut ? goal[n] : damp(this.weights[n], goal[n], rate, dt);
      if (this.weights[n] < 0.002) this.weights[n] = 0;
      sum += this.weights[n];
    }
    for (const n in goal) this.actions[n].setEffectiveWeight(this.weights[n] / sum);

    const v = Math.max(this.speed, turning * walk * 0.8);
    const r = THREE.MathUtils.clamp((v - walk) / (run - walk), 0, 1);
    const cadence = gait ? gait.cadence : (1 - r) * (v / walk) / this.info.Walk.duration + r * (v / run) / this.info.Run.duration;
    this.phase = (gait?.phase ?? this.phase + cadence * dt) % 1;
    for (const n of ['Walk', 'Run']) {
      this.actions[n].timeScale = 0;
      this.actions[n].time = this.phase * this.info[n].duration;
    }
  }
}
