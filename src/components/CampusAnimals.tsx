import {track} from "../photography/store";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, InstancedMesh, Object3D } from "three";
import { worldPoint, worldSurfaceTilt } from "../worldGeometry";
import { playerFeet } from "../crowd/routes";

const cats = [-19.6, 1, 19.4].map((z) => ({ z, home: worldPoint(-4.15, z) }));
const lawn = worldPoint(12, 28);
const flock = [
  [-3, -0.4],
  [-2.4, 0.7],
  [-1.9, -0.7],
  [-1.25, 0.15],
  [-0.8, 1.25],
  [-0.45, -0.65],
  [0.32, 0.32],
  [0.86, -0.85],
  [1.4, 0.65],
  [2, -0.24],
  [2.63, 1],
  [3.15, -0.6],
];

export function CampusAnimals() {
  const round = useRef<InstancedMesh>(null!);
  const pointed = useRef<InstancedMesh>(null!);
  const flight = useRef(0);
  const landing = useRef(Infinity);
  const { base, part, color } = useMemo(
    () => ({ base: new Object3D(), part: new Object3D(), color: new Color() }),
    [],
  );
  useFrame(({ clock, camera }, dt) => {
    const t = clock.elapsedTime;
    const balls = round.current,
      cones = pointed.current;
    balls.count = cones.count = 0;
    function shape(
      c: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      rx = 0,
      rz = 0,
      cone = false,
    ) {
      const mesh = cone ? cones : balls;
      part.position.set(x, y, z);
      part.rotation.set(rx, 0, rz);
      part.scale.set(w, h, d);
      part.updateMatrix();
      part.matrix.premultiply(base.matrix);
      mesh.setMatrixAt(mesh.count, part.matrix);
      mesh.setColorAt(mesh.count++, color.set(c));
    }
    function place(x: number, z: number, h: number, yaw: number) {
      base.position.copy(worldPoint(x, z, h));
      base.rotation.set(...worldSurfaceTilt(x, z));
      base.rotateY(yaw);
      base.updateMatrix();
    }
    cats.forEach(({ home, z }, i) => {
      if (camera.position.distanceToSquared(home) > 38 ** 2) return;
      const phase = t * 0.52 + i * 2.2;
      const walk = Math.cos(phase);
      const stride = Math.sin(t * 9 + i) * Math.abs(walk);
      const near = playerFeet.distanceToSquared(home) < 3.5 ** 2;
      place(
        -4.15,
        z + 1.28 * Math.sin(phase),
        0.066,
        Math.PI / 2 - 1.54 * Math.tanh(5 * walk),
      );
      track("cat"+i,base.matrix,.32,.62);
      const fur = ["#ee8126", "#ff9e37", "#d86817"][i],
        stripe = "#a74412",
        cream = "#fff0ce";
      const head = 0.414 + (near ? 0.06 : 0) + 0.013 * Math.sin(phase * 3);
      shape(fur, 0, 0.274, 0, 0.165, 0.166, 0.33);
      shape(cream, 0, 0.25, 0.202, 0.14, 0.15, 0.124);
      for (const s of [-1, 1]) {
        for (const k of [-1, 1]) {
          const step = s * k * stride;
          shape(
            fur,
            0.09 * s,
            0.14 + 0.034 * Math.max(0, step),
            0.18 * k + 0.052 * step,
            0.058,
            0.138,
            0.064,
            step * 0.32,
          );
          shape(
            cream,
            0.09 * s,
            0.045 + 0.068 * Math.max(0, step),
            0.18 * k + 0.085 * step + 0.018,
            0.064,
            0.046,
            0.081,
          );
        }
        for (const u of [-0.16, -0.045, 0.07])
          shape(stripe, 0.143 * s, 0.325, u, 0.021, 0.082, 0.024, 0, -s * 0.42);
        shape(
          fur,
          s * 0.117,
          head + 0.145,
          0.285,
          0.095,
          0.182,
          0.083,
          0,
          -s * 0.24,
          true,
        );
        shape(
          "#f3a08b",
          s * 0.117,
          head + 0.147,
          0.326,
          0.054,
          0.126,
          0.045,
          0,
          -s * 0.24,
          true,
        );
        shape("#27201b", s * 0.078, head + 0.015, 0.448, 0.024, 0.034, 0.019);
        shape(cream, s * 0.048, head - 0.05, 0.451, 0.061, 0.049, 0.043);
      }
      shape(fur, 0, head, 0.303, 0.197, 0.177, 0.167);
      shape("#673726", 0, head - 0.022, 0.498, 0.026, 0.019, 0.014);
      for (let j = 0; j < 7; j++) {
        const f = j / 6;
        shape(
          j === 6 ? cream : j % 2 ? stripe : fur,
          0.115 * f * Math.sin(3 * t + i),
          0.275 + 0.347 * f,
          -0.26 - 0.17 * Math.sin(f * 1.92),
          0.052,
          0.075,
          0.055,
          -0.75 * (1 - f),
        );
      }
    });
    const distance = playerFeet.distanceTo(lawn);
    if (distance < 4.3 && !flight.current) flight.current = 0.001;
    if (flight.current) {
      flight.current += Math.min(dt, 0.08);
      // Finish the orbit before descending to each bird's starting point.
      if (distance > 5 && !Number.isFinite(landing.current)) {
        landing.current = 4.9 * Math.ceil((flight.current + 1.4) / 4.9);
      }
      if (flight.current > landing.current + 0.4) {
        flight.current = 0;
        landing.current = Infinity;
      }
    }
    if (camera.position.distanceToSquared(lawn) < 42 ** 2)
      flock.forEach(([x, z], i) => {
        const elapsed = Math.max(
          0,
          Math.min(landing.current, flight.current - i * 0.033),
        );
        const u = elapsed / 4.9;
        const a = u * Math.PI * 2,
          lift = Math.sin(
            (Math.PI / 2) *
              Math.min(1, elapsed / 1.4, (landing.current - elapsed) / 1.4),
          );
        const px = 12 + x + 1.9 * Math.sin(a),
          pz = 28 + z + (z > 0 ? -1 : 1) * 0.76 * (1 - Math.cos(a));
        const air = lift > 0.001;
        place(
          px,
          pz,
          0.052 + lift * (3.2 + (i % 4) * 0.46),
          air
            ? Math.atan2(
                1.9 * Math.cos(a),
                (z > 0 ? -1 : 1) * 0.76 * Math.sin(a),
              )
            : i * 2.4 + 0.27 * Math.sin(t + i),
        );
        track("bird"+i,base.matrix,.22,.4,air);
        const bob = air ? 0 : Math.pow(Math.max(0, Math.cos(t * 2 + i * 5)), 5);
        const grey = ["#8795ab", "#a6acba", "#657189", "#d1cfcb"][i % 4];
        shape(grey, 0, 0.178, 0, 0.115, 0.122, 0.211, -0.23);
        shape(
          "#315e65",
          0,
          0.27 - 0.08 * bob,
          0.135 + 0.05 * bob,
          0.082,
          0.113,
          0.078,
          0.35,
        );
        shape(
          "#414e62",
          0,
          0.363 - 0.2 * bob,
          0.166 + 0.11 * bob,
          0.089,
          0.088,
          0.092,
        );
        shape(
          "#e1a04e",
          0,
          0.35 - 0.21 * bob,
          0.26 + 0.11 * bob,
          0.034,
          0.024,
          0.064,
        );
        shape("#354054", 0, 0.193, -0.219, 0.084, 0.036, 0.15, 0.19);
        for (const s of [-1, 1]) {
          shape(
            "#eeaf57",
            0.075 * s,
            0.38 - 0.2 * bob,
            0.2 + 0.11 * bob,
            0.015,
            0.015,
            0.015,
          );
          if (!air) shape("#b85647", s * 0.046, 0.054, 0, 0.016, 0.055, 0.02);
          const flap = air ? Math.sin(t * 19 + i) * 0.95 : 0;
          const span = air ? 0.199 : 0.052;
          const wx = 0.078 + span * Math.cos(flap);
          shape(
            grey,
            s * wx,
            0.203 + span * Math.sin(flap),
            -0.05,
            span + 0.014,
            air ? 0.039 : 0.091,
            0.166,
            0,
            s * flap,
          );
          shape(
            "#344159",
            s * (wx + span * 0.76 * Math.cos(flap)),
            0.204 + span * 1.76 * Math.sin(flap),
            -0.091,
            air ? 0.082 : 0.017,
            0.033,
            0.094,
            0,
            s * flap,
          );
        }
      });
    for (const mesh of [balls, cones]) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }
  });
  return (
    <>
      <instancedMesh
        ref={round}
        args={[undefined, undefined, 300]}
        frustumCulled={false}
        castShadow
        receiveShadow
      >
        <sphereGeometry args={[1, 9, 7]} />
        <meshStandardMaterial flatShading />
      </instancedMesh>
      <instancedMesh
        ref={pointed}
        args={[undefined, undefined, 12]}
        frustumCulled={false}
        castShadow
      >
        <coneGeometry args={[1, 1, 5]} />
        <meshStandardMaterial flatShading />
      </instancedMesh>
    </>
  );
}
