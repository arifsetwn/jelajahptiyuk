import { addAfterEffect, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import {
  Euler,
  Quaternion,
  Mesh,
  PerspectiveCamera,
  Raycaster,
  Vector3,
  type Scene,
} from "three";
import { CENTER, surfaceFrame } from "../worldGeometry";
import { playerFeet } from "../crowd/routes";
import { live } from "../minimap/live";
import { lens, usePhoto, setPhoto } from "./store";
import { capture } from "./album";
import { evaluate, allSlots, lensFov } from "./missions";

function inspect(camera: PerspectiveCamera, scene: Scene) {
  const ray = new Raycaster(),
    solids: Mesh[] = [];
  scene.traverseVisible((o) => {
    if (
      !(o instanceof Mesh) ||
      o.renderOrder === 1000 ||
      "isInstancedMesh" in o ||
      "isSkinnedMesh" in o
    )
      return;
    if (
      !Array.isArray(o.material) &&
      (o.material.transparent || !o.material.depthWrite || !o.material.visible)
    )
      return;
    solids.push(o);
  });
  const direction = new Vector3();
  return evaluate(
    camera,
    lens.points,
    (id, p) => {
      direction.subVectors(p, camera.position);
      const standOff =
        id === "sign" || id === "east" || id === "west"
          ? 1.55
          : id === "facade" || id.startsWith("canopy")
            ? 3
            : id === "bowl" || id === "vendor"
              ? 1.1
              : id.startsWith("duck")
                ? 0.48
                : 0.22;
      ray.far = direction.length() - standOff;
      ray.near = 0.08;
      if (ray.far < ray.near) return false;
      ray.set(camera.position, direction.normalize());
      for (const object of solids)
        if (ray.intersectObject(object, false).length) return true;
      return false;
    },
    lens.fresh,
  );
}
export function computeSelfieCamera(
  feet: Vector3,
  up: Vector3,
  basis: Quaternion,
  yaw: number,
  pitch: number,
  distance = 3.5,
) {
  const clampedPitch = Math.max(-0.18, Math.min(0.72, pitch));
  const cosP = Math.cos(clampedPitch);
  const localOffset = new Vector3(
    Math.sin(yaw) * cosP * distance,
    Math.sin(clampedPitch) * distance,
    Math.cos(yaw) * cosP * distance,
  );
  const target = feet.clone().addScaledVector(up, 1.22);
  const position = target.clone().add(localOffset.applyQuaternion(basis));
  return { position, target, pitch: clampedPitch };
}
export function PhotoCamera() {
  const { camera, gl, scene } = useThree();
  const saved = useRef<PerspectiveCamera | null>(null);
  useFrame(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const s = usePhoto.getState();
    if (s.mode === "off") {
      if (saved.current) {
        camera.fov = saved.current.fov;
        camera.position.copy(saved.current.position);
        camera.quaternion.copy(saved.current.quaternion);
        camera.up.copy(saved.current.up);
        camera.updateProjectionMatrix();
        saved.current = null;
      }
      return;
    }
    const up = playerFeet.clone().sub(CENTER).normalize();
    const basis = surfaceFrame(up);
    if (!saved.current) {
      saved.current = camera.clone();
      lens.alignInit = true;
    }
    if (lens.alignInit) {
      lens.alignInit = false;
      const invBasis = basis.clone().invert();
      const localFace = live.facing.clone().applyQuaternion(invBasis);
      if (localFace.lengthSq() > 1e-4) {
        lens.yaw = s.selfie
          ? Math.atan2(localFace.x, localFace.z) + 0.16
          : Math.atan2(-localFace.x, -localFace.z);
      } else {
        const dir = camera.getWorldDirection(new Vector3()).applyQuaternion(invBasis);
        lens.yaw = s.selfie
          ? Math.atan2(dir.x, dir.z) + 0.16
          : Math.atan2(-dir.x, -dir.z);
      }
    }
    if (camera.view?.enabled) camera.clearViewOffset();
    if (s.selfie) {
      const { position, target, pitch } = computeSelfieCamera(
        playerFeet,
        up,
        basis,
        lens.yaw,
        lens.pitch,
      );
      lens.pitch = pitch;
      camera.position.copy(position);
      camera.up.copy(up);
      camera.lookAt(target);
    } else {
      camera.position.copy(playerFeet).addScaledVector(up, 0.78);
      camera.up.copy(up);
      camera.quaternion
        .copy(basis)
        .multiply(
          new Quaternion().setFromEuler(
            new Euler(lens.pitch, lens.yaw, 0, "YXZ"),
          ),
        );
    }
    const fov = Math.min(100, lensFov(camera.aspect, lens.zoom));
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  });
  useEffect(() => {
    let last = -Infinity;
    // Sample the actual rendered frame before the browser swaps WebGL buffers.
    return addAfterEffect((now) => {
      const state = usePhoto.getState();
      if (
        state.mode !== "aim" ||
        state.paused ||
        !saved.current ||
        !(camera instanceof PerspectiveCamera) ||
        (!lens.request && now - last < 125)
      ) {
        lens.fresh.clear();
        return;
      }
      last = now;
      const result = inspect(camera, scene);
      lens.fresh.clear();
      if (result.hint !== state.hint) setPhoto(result);
      if (!lens.request) return;
      lens.request = false;
      const version = lens.version;
      capture(gl.domElement).then(
        (shot) => {
          if (version === lens.version)
            setPhoto({ ...result, shot, busy: false, mode: "preview" });
        },
        () => {
          if (version === lens.version)
            setPhoto({ busy: false, hint: "Foto gagal. Silakan coba lagi." });
        },
      );
    });
  }, [camera, gl, scene]);
  return null;
}
export function CameraReward() {
  const earned = usePhoto(
    (s) => s.wear && allSlots.every((id) => s.album.done.includes(id)),
  );
  if (!earned) return null;
  return (
    <group position={[0, 1, 0.32]}>
      {[-1, 1].map((i) => (
        <mesh
          key={i}
          position={[i * 0.17, 0.23, -0.04]}
          rotation={[-0.32, 0, -i * 0.23]}
        >
          <boxGeometry args={[0.035, 0.48, 0.025]} />
          <meshStandardMaterial color="#172d4c" />
        </mesh>
      ))}
      <mesh>
        <boxGeometry args={[0.46, 0.29, 0.16]} />
        <meshStandardMaterial color="#233354" />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[0.48, 0.075, 0.17]} />
        <meshStandardMaterial color="#ffce35" />
      </mesh>
      <mesh position={[0, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.115, 0.115, 0.12, 12]} />
        <meshStandardMaterial color="#0c1524" />
      </mesh>
      <mesh position={[0, 0, 0.185]}>
        <circleGeometry args={[0.08, 12]} />
        <meshStandardMaterial color="#49c6ed" />
      </mesh>
    </group>
  );
}
