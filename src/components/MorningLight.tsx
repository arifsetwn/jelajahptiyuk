import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  DirectionalLight,
  HemisphereLight,
  Object3D,
  Quaternion,
  Vector3,
} from "three";
import { CENTER, WORLD_RADIUS, surfaceFrame, UP } from "../worldGeometry";
import { useExperience } from "../store/useExperience";

export const sunlight = new Vector3(-0.78, 1, 0.62).normalize();
const globalFrame = new Quaternion();
export const shadowWidth = 32;

// Follow the player's local vertical, independent of camera orbit. Transport
// the previous orientation close to the poles where longitude is undefined.
export function updateSunFrame(
  frame: Quaternion,
  up: Vector3,
  overview: boolean,
  dt: number,
) {
  const target = overview
    ? globalFrame
    : Math.abs(up.x) < 0.998
      ? surfaceFrame(up)
      : frame
          .clone()
          .premultiply(
            new Quaternion().setFromUnitVectors(
              UP.clone().applyQuaternion(frame),
              up,
            ),
          );
  frame.slerp(target, 1 - Math.exp(-5 * dt));
}

export function MorningLight() {
  const sun = useRef<DirectionalLight>(null);
  const sky = useRef<HemisphereLight>(null);
  const detail = useExperience((s) => s.quality === "detail");
  const rig = useMemo(
    () => ({
      target: new Object3D(),
      frame: new Quaternion(),
      dir: new Vector3(),
      up: new Vector3(),
      focus: new Vector3(),
      mix: 0,
      initialized: false,
    }),
    [],
  );
  useFrame(({ camera }, dt) => {
    const light = sun.current;
    if (!light || !sky.current) return;
    const state=useExperience.getState();
    const overview = state.cameraMode === "overview" || (!state.started&&!state.flying);
    if (!rig.initialized) {
      rig.frame.copy(overview ? globalFrame : surfaceFrame(camera.up));
      rig.mix = Number(overview);
      rig.initialized = true;
    }
    updateSunFrame(rig.frame, camera.up, overview, dt);
    rig.mix += (Number(overview) - rig.mix) * (1 - Math.exp(-5 * dt));
    rig.up.copy(UP).applyQuaternion(rig.frame);
    rig.dir.copy(sunlight).applyQuaternion(rig.frame);
    rig.focus
      .copy(CENTER)
      .addScaledVector(rig.up, WORLD_RADIUS * (1 - rig.mix));
    rig.target.position.copy(rig.focus);
    light.position.copy(rig.focus).addScaledVector(rig.dir, 52);
    sky.current.position.copy(rig.up);
    light.shadow.camera.up.copy(rig.up);
    light.shadow.intensity = 0.8 * (1 - rig.mix);
    // Allocate the sampler even on a cold start in overview.
    light.shadow.autoUpdate = light.shadow.map === null || rig.mix < 0.995;
  });
  return (
    <>
      <ambientLight intensity={0.56} />
      <hemisphereLight ref={sky} args={["#e3f2ff", "#c0ac91", 1.34]} />
      <primitive object={rig.target} />
      <directionalLight
        ref={sun}
        target={rig.target}
        intensity={3.05}
        color="#ffebce"
        castShadow={detail}
        shadow-mapSize={[768, 768]}
        shadow-camera-near={1}
        shadow-camera-far={78}
        shadow-camera-left={-shadowWidth / 2}
        shadow-camera-right={shadowWidth / 2}
        shadow-camera-top={shadowWidth / 2}
        shadow-camera-bottom={-shadowWidth / 2}
        shadow-bias={-0.00025}
        shadow-normalBias={0.026}
        shadow-radius={2}
      />
    </>
  );
}
