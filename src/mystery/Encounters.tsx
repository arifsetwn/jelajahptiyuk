import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as T from "three";
import { locations } from "../data/locations";
import { worldPoint, worldSurfaceTilt } from "../worldGeometry";
import { playerFeet } from "../crowd/routes";
import { modelUrl } from "../modelUrl";
import { useExperience } from "../store/useExperience";
import { useTour } from "../tour/store";
import { track, usePhoto, setPhoto } from "../photography/store";
import { useFishing } from "../fishing/useFishing";
import { useSports } from "../sports/useSports";
import { teachingActive } from "../teaching/useTeaching";
import { useAvatar } from "../avatar/profile";
import { useLive } from "../avatar/live";
import { sound, unlockMystery } from "./audio";
import { ghosts, night, preview, Visit, type Ghost } from "./rules";

function site(id: Ghost) {
  const b = id === "pocong";
  const location = locations.find((l) => l.id === (b ? "L02" : "L04"))!;
  const [x, , z] = location.position;
  const rotation = new T.Quaternion()
    .setFromEuler(new T.Euler(...worldSurfaceTilt(x, z)))
    .multiply(
      new T.Quaternion().setFromAxisAngle(
        new T.Vector3(0, 1, 0),
        location.rotation ?? 0,
      ),
    );
  const base = worldPoint(x, z);
  // Match campusOneGeometry.faculty: open bay between the glass and railing.
  const feet = new T.Vector3(b ? -1.22 : 1.22, (b ? 3 : 2) * 1.64 + 0.16, 1.64)
    .applyQuaternion(rotation)
    .add(base);
  const face = new T.Vector3(0, 1, 0).applyQuaternion(rotation).add(feet);
  return { id, base, feet, face, rotation, inverse: rotation.clone().invert() };
}
const sites = ghosts.map(site);
type Site = (typeof sites)[number];

function paused() {
  const s = useExperience.getState(),
    photo = usePhoto.getState();
  return (
    !s.started ||
    s.cameraMode !== "follow" ||
    s.mapOpen ||
    s.helpOpen ||
    s.boardOpen ||
    !!s.activeLocationId ||
    s.completionOpen ||
    document.hidden ||
    useAvatar.getState().editing ||
    useLive.getState().open ||
    !["idle", "done"].includes(useTour.getState().phase) ||
    useSports.getState().session.phase !== "idle" ||
    useFishing.getState().session.phase !== "idle" ||
    teachingActive() ||
    (photo.mode !== "off" && photo.mode !== "aim") ||
    photo.paused
  );
}

// A missing optional GLB must never bring down the campus.
class Optional extends Component<{ children: ReactNode; skip: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.skip();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Apparition({ spot, finish }: { spot: Site; finish: () => void }) {
  const { scene } = useGLTF(modelUrl("mystery/" + spot.id));
  const b = spot.id === "pocong";
  const ref = useRef<T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>>(null);
  const light = useRef<T.Mesh>(null);
  const soundOn = useExperience((s) => s.soundEnabled);
  const stop = useRef<(() => void) | undefined>(undefined);
  const [duration] = useState(() =>
    preview ? 15 : b ? 3 + Math.random() * 2 : 5 + Math.random() * 3,
  );
  const elapsed = useRef(0);
  const local = useMemo(() => new T.Vector3(), []);
  const { geo, mat } = useMemo(() => {
    const src = scene.getObjectByName(spot.id) as T.Mesh<
      T.BufferGeometry,
      T.MeshStandardMaterial
    >;
    const geo = src.geometry.clone();
    geo.computeBoundingBox();
    const box = geo.boundingBox!;
    const scale = (b ? 1.18 : 1.23) / (box.max.y - box.min.y);
    geo.translate(0, -box.min.y, 0).scale(scale, scale, scale);
    // Bake two small GPU morphs once. No skeleton or per-frame vertex updates.
    const p = geo.attributes.position,
      head = p.clone(),
      hair = p.clone();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const angle = 0.52 * T.MathUtils.smoothstep(y, 0.82, 1.02);
      head.setXYZ(
        i,
        x * Math.cos(angle) + z * Math.sin(angle),
        y,
        z * Math.cos(angle) - x * Math.sin(angle),
      );
      if (!b && geo.attributes.color.getX(i) < 0.18 && y > 0.55)
        hair.setX(i, x + 0.048 * T.MathUtils.smoothstep(1.1 - y, 0, 0.4));
    }
    geo.morphAttributes.position = b ? [head] : [head, hair];
    const mat = src.material.clone();
    mat.transparent = true;
    mat.depthWrite = false;
    mat.forceSinglePass = true;
    mat.emissive.setRGB(0.13, 0.15, 0.17);
    return { geo, mat };
  }, [scene, spot, b]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
      stop.current?.();
    },
    [geo, mat],
  );
  useEffect(() => {
    if (!soundOn) stop.current?.();
  }, [soundOn]);
  useFrame(({ camera }, dt) => {
    const mesh = ref.current!;
    const distance = playerFeet.distanceTo(spot.base);
    if (
      paused() ||
      distance < 8 ||
      distance > 27 ||
      elapsed.current >= duration
    ) {
      mesh.visible = false;
      finish();
      return;
    }
    if (!elapsed.current && soundOn)
      stop.current = sound(
        spot.id,
        local.copy(spot.face).project(camera).x,
        distance,
        duration,
      );
    const t = (elapsed.current += Math.min(dt, 0.1));
    const fade =
      T.MathUtils.smoothstep(t, b ? 0.36 : 0, b ? 0.98 : 1.3) *
      T.MathUtils.smoothstep(duration - t, 0, 0.65);
    mat.opacity = fade * 0.95;
    if (light.current)
      light.current.visible = t < 0.13 || (t > 0.25 && t < 0.38);
    const jump = 3 * T.MathUtils.clamp((t - 0.65) / (duration - 1.25), 0, 1);
    mesh.position.y = b
      ? -0.5 * (1 - fade) + 0.14 * Math.abs(Math.sin(Math.PI * jump))
      : 0.076 + 0.052 * Math.sin(t * 2.1);
    local.copy(playerFeet).sub(spot.feet).applyQuaternion(spot.inverse);
    const turn = T.MathUtils.smoothstep(t, 0.6, 2.1);
    mesh.morphTargetInfluences![0] =
      T.MathUtils.clamp(Math.atan2(local.x, local.z) * 1.9, -1, 1) * turn -
      0.55 * (1 - turn);
    if (!b) mesh.morphTargetInfluences![1] = Math.sin(t * 2.3);
    if (fade > 0.55) {
      mesh.updateWorldMatrix(true, false);
      track(spot.id, mesh.matrixWorld, 0.94, 0.86);
      local.copy(spot.face).project(camera);
      if (
        !usePhoto.getState().mystery &&
        Math.abs(local.x) < 1 &&
        Math.abs(local.y) < 1 &&
        Math.abs(local.z) < 1
      ) {
        setPhoto({ mystery: true });
        try {
          localStorage.setItem("pti-night-seen", "1");
        } catch {
          /* session only */
        }
      }
    }
  });
  return (
    <group position={spot.feet} quaternion={spot.rotation}>
      <mesh ref={ref} geometry={geo} material={mat} dispose={null} />
      {b && (
        <mesh ref={light} position={[0, 0.72, -0.25]}>
          <planeGeometry args={[0.85, 0.8]} />
          <meshBasicMaterial
            color="#ffe3a0"
            transparent
            opacity={0.65}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

export function Encounters() {
  const hour = useExperience((s) => s.timeOfDay);
  const enabled = useExperience((s) => s.soundEnabled);
  const [active, setActive] = useState<Site | null>(null);
  const visits = useMemo(() => sites.map(() => new Visit()), []);
  const next = useRef(0);
  const v = useMemo(() => new T.Vector3(), []);
  useEffect(() => {
    if (!preview) return;
    const previous = useExperience.getState().timeOfDay;
    useExperience.getState().setTimeOfDay(23);
    return () => useExperience.getState().setTimeOfDay(previous);
  }, []);
  useEffect(() => {
    if (!enabled || !night(hour)) return;
    window.addEventListener("pointerdown", unlockMystery);
    window.addEventListener("keydown", unlockMystery);
    return () => {
      window.removeEventListener("pointerdown", unlockMystery);
      window.removeEventListener("keydown", unlockMystery);
    };
  }, [enabled, hour]);
  useEffect(() => {
    if (!night(hour)) setActive(null);
  }, [hour]);
  useFrame(({ camera, clock }) => {
    const now = clock.elapsedTime;
    if (!night(hour) || active || now < next.current) return;
    next.current = now + 0.5;
    if (paused()) return;
    for (const [i, s] of sites.entries()) {
      const d = playerFeet.distanceTo(s.base);
      if (preview && preview !== s.id) continue;
      const front =
        v.copy(playerFeet).sub(s.feet).applyQuaternion(s.inverse).z > 1;
      v.copy(s.face).project(camera);
      const facing =
        front &&
        Math.abs(v.x) < 0.94 &&
        Math.abs(v.y) < 0.94 &&
        Math.abs(v.z) < 1;
      if (
        preview
          ? d >= 8 && d <= 25
          : visits[i].enter(s.id, hour, d, facing, now)
      ) {
        setActive(s);
        break;
      }
    }
  });
  const finish = () => setActive(null);
  return active && night(hour) ? (
    <Optional skip={finish}>
      <Suspense fallback={null}>
        <Apparition spot={active} finish={finish} />
      </Suspense>
    </Optional>
  ) : null;
}
