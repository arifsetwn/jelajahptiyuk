import { modelUrl } from "../modelUrl";
import { speakers, crowdVoice } from "../street/dialogue";
import { cartObstacles } from "../events/schedule";
import {
  applyBatikMaterial,
  attachBatikSkirt,
  getBatikPtiTexture,
  isBatikRole,
  prepareBatikGeometry,
  usesBatikPti,
  type BatikRole,
} from "./batikPti";
import { bodyShadow } from "./bodyShadow";
import {
  createContext,
  Suspense,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import * as T from "three";
import { CENTER, surfaceFrame, UP } from "../worldGeometry";
import { useExperience } from "../store/useExperience";
import {
  budgets,
  roles,
  population,
  sample,
  playerFeet,
  type Role,
  type Pose,
  type Walker,
} from "./routes";

type Anchor = {
  node: T.Group;
  role: Role;
  pose: Pose;
  pos: T.Vector3;
  id: number;
  distance: number;
};
type Person = Anchor | Walker;
const Registry = createContext<Set<Anchor> | null>(null);
const urls = roles.map(
  (id) => modelUrl("crowd/" + id),
);

// A seat, stall or moving vehicle owns the transform, not the crowd renderer.
export function Resident({
  role,
  pose = "sitting",
  yaw = 0,
  children,
}: {
  role: Role;
  pose?: Pose;
  yaw?: number;
  children?: ReactNode;
}) {
  const node = useRef<T.Group>(null);
  const registry = useContext(Registry);
  useEffect(() => {
    if (!registry || !node.current) return;
    const entry = {
      node: node.current,
      pose,
      role,
      id: node.current.id + 1000,
      pos: new T.Vector3(),
      distance: 0,
    };
    registry.add(entry);
    return () => {
      registry.delete(entry);
    };
  }, [registry, role, pose]);
  return <group ref={node} rotation-y={yaw} visible={false}>{children}</group>;
}

function actor(
  source: T.Group,
  clips: T.AnimationClip[],
  poolKey: string,
  batikRole?: BatikRole,
) {
  const object = clone(source);
  const mixer = new T.AnimationMixer(object);
  const actions = new Map(
    clips.map((clip) => [clip.name, mixer.clipAction(clip)]),
  );
  const skin = object.children[0] as T.SkinnedMesh;
  skin.frustumCulled = false;
  const material = (skin.material as T.MeshStandardMaterial).clone();
  let skirt: T.SkinnedMesh | null = null;
  if (batikRole) {
    skin.geometry = prepareBatikGeometry(skin.geometry, batikRole);
    applyBatikMaterial(material, getBatikPtiTexture(), batikRole);
    if (batikRole === "scarf") skirt = attachBatikSkirt(object, skin);
  }
  skin.material = material;
  material.flatShading = true;
  material.roughness = 0.91;
  return {
    object,
    mixer,
    actions,
    skin,
    skirt,
    shadow: bodyShadow(skin),
    material,
    poolKey,
    previous: null as T.AnimationAction | null,
    elapsed: 0,
  };
}
type Actor = ReturnType<typeof actor>;
function clear(actor: Actor) {
  actor.mixer.stopAllAction();
  actor.mixer.uncacheRoot(actor.object);
  actor.object.removeFromParent();
  actor.skin.skeleton.dispose();
  actor.shadow.dispose();
  actor.material.dispose();
}

function Population({ registry }: { registry: Set<Anchor> }) {
  const models = useGLTF(urls);
  const root = useRef<T.Group>(null);
  const detail = useExperience((s) => s.quality === "detail");
  const walkers = useMemo(() => population(detail), [detail]);
  const pool = useMemo(() => new Map<Person, Actor>(), []);
  const free = useMemo(() => new Map<string, Actor[]>(), []);
  const timer = useRef(0);
  const scratch = useMemo(
    () => ({
      up: new T.Vector3(),
      p: new T.Vector3(),
      target: new T.Quaternion(),
      turn: new T.Quaternion(),
      proj: new T.Matrix4(),
      view: new T.Frustum(),
      sphere: new T.Sphere(new T.Vector3(), 1.4),
    }),
    [],
  );
  useEffect(
    () => () => {
      pool.forEach((actor, person) => {
        speakers.delete("walker-" + person.id);
        clear(actor);
      });
      free.forEach((list) => list.forEach(clear));
      pool.clear();
      free.clear();
    },
    [pool, free],
  );
  useFrame(({ camera }, delta) => {
    if (!root.current) return;
    const state = useExperience.getState();
    const dt = Math.min(delta, 0.15);
    timer.current += dt;
    const time = timer.current;
    const { up, p, target, turn, proj, view, sphere } = scratch;
    const candidates: Person[] = [];
    const distantPlanet =
      !state.started && camera.position.distanceToSquared(CENTER) > 75 ** 2;
    const limit = distantPlanet
      ? detail
        ? 12
        : 6
      : detail
        ? budgets.detail
        : budgets.light;
    const overview = state.cameraMode === "overview";
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(
      proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    function consider(person: Person) {
      person.distance = camera.position.distanceToSquared(person.pos);
      if (state.started && person.distance > (detail ? 32 : 24) ** 2) return;
      if (
        !state.started &&
        p
          .subVectors(camera.position, person.pos)
          .dot(up.subVectors(person.pos, CENTER)) < 0
      )
        return;
      sphere.center
        .copy(person.pos)
        .addScaledVector(up.copy(person.pos).sub(CENTER).normalize(), 0.86);
      if (view.intersectsSphere(sphere)) candidates.push(person);
    }
    if (!overview) {
      for (const w of walkers) consider(sample(w, time));
      for (const anchor of registry) {
        anchor.node.getWorldPosition(anchor.pos);
        consider(anchor);
      }
    }
    const score = (a: Person) => a.distance * (pool.has(a) ? 0.79 : 1);
    candidates.sort((a, b) => score(a) - score(b));
    const selected = new Set(candidates.slice(0, limit));
    for (const [person, a] of pool) {
      if (selected.has(person)) continue;
      if ("node" in person) person.node.visible = false;
      speakers.delete("walker-" + person.id);
      pool.delete(person);
      a.shadow.mesh.removeFromParent();
      a.object.removeFromParent();
      a.mixer.stopAllAction();
      a.previous = null;
      a.elapsed = 0;
      const list = free.get(a.poolKey) ?? [];
      if (list.length < 2) {
        list.push(a);
        free.set(a.poolKey, list);
      } else clear(a);
    }
    const occupied: T.Vector3[] = [playerFeet,...cartObstacles];
    for (const person of selected)
      if ("node" in person) occupied.push(person.pos);
    for (const person of selected) {
      let a = pool.get(person);
      const fresh = !a;
      if (!a) {
        const model = models[roles.indexOf(person.role)];
        const batik = usesBatikPti(person);
        const batikRole =
          batik && isBatikRole(person.role) ? person.role : undefined;
        const poolKey = batikRole ? `${person.role}:batik` : person.role;
        a =
          free.get(poolKey)?.pop() ??
          actor(model.scene, model.animations, poolKey, batikRole);
        pool.set(person, a);
        if ("route" in person) speakers.set("walker-" + person.id, {
          point: a.object.position, head: a.skin.skeleton.getBoneByName("Head"),
          voice: crowdVoice(person.role),
        });
        a.material.color.set(
          batikRole
            ? "#ffffff"
            : ["#ffffff", "#f8e3cf", "#d9eafa", "#ffefeb"][person.id % 4],
        );
        a.object.name =
          person.role +
          (batikRole ? " (Batik PTI)" : "") +
          " · " +
          ("route" in person ? person.route.name : person.pose);
        root.current.add(a.object, a.shadow.mesh);
      }
      const obj = a.object;
      if ("node" in person) {
        person.node.visible = true;
        person.node.matrixWorld.decompose(
          obj.position,
          obj.quaternion,
          obj.scale,
        );
      } else {
        up.copy(person.pos).sub(CENTER).normalize();
        target
          .copy(surfaceFrame(up))
          .multiply(turn.setFromAxisAngle(UP, person.yaw));
        if (fresh) obj.quaternion.copy(target);
        else obj.quaternion.slerp(target, 1 - Math.exp(-9 * dt));
        obj.scale.setScalar(1);
        // Resolve nearby encounters in the tangent plane without pushing the player.
        for (const obstacle of occupied) {
          p.subVectors(person.pos, obstacle).projectOnPlane(up);
          const gap = p.length();
          const radius = obstacle === playerFeet ? 0.86 : 0.74;
          if (gap >= radius || person.pos.distanceToSquared(obstacle) > 2)
            continue;
          if (gap < 0.001) p.set(1, 0, 0).applyQuaternion(target);
          person.pos.addScaledVector(p.normalize(), radius - gap);
        }
        if (fresh) obj.position.copy(person.pos);
        else obj.position.lerp(person.pos, 1 - Math.exp(-17 * dt));
      }
      if ("route" in person) occupied.push(obj.position);
      a.skin.receiveShadow = detail;
      if (a.skirt) a.skirt.receiveShadow = detail;
      const action = a.actions.get(person.pose)!;
      if (action !== a.previous) {
        if (a.previous) a.previous.fadeOut(0.23);
        action.reset().play();
        action.time = ((person.id * 0.377) % 1) * action.getClip().duration;
        if (a.previous) action.fadeIn(0.23);
        a.previous = action;
      }
      action.timeScale =
        person.pose === "Walk" && "speed" in person ? person.speed / 1.18 : 1;
      a.elapsed += dt;
      if (
        fresh ||
        a.elapsed >=
          (distantPlanet
            ? 0.15
            : person.distance < 120
              ? 0
              : detail
                ? 0.055
                : 0.095)
      ) {
        a.mixer.update(a.elapsed);
        a.elapsed = 0;
      }
      a.shadow.mesh.visible = person.distance < 24 ** 2;
      if (a.shadow.mesh.visible)
        a.shadow.update(
          obj,
          person.pose.startsWith("sitting"),
          dt,
          person.distance,
          fresh,
        );
    }
  });
  return <group ref={root} name="Warga UMS dan Solo" dispose={null} />;
}
export function Crowd({ children }: { children: ReactNode }) {
  const playing = useExperience(s => s.started || s.flying);
  const registry = useMemo(() => new Set<Anchor>(), []);
  return (
    <Registry.Provider value={registry}>
      {children}
      <Suspense fallback={null}>
        {playing && <Population registry={registry} />}
      </Suspense>
    </Registry.Provider>
  );
}
