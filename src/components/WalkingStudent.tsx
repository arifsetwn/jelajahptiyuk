import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import { WORLD_RADIUS, worldPoint, worldSurfaceTilt } from "../worldGeometry";

export function WalkingStudent() {
  const body = useRef<Group>(null);
  const joints = useRef<(Group | null)[]>([]);
  const stride = useRef(0);
  useFrame(({ clock }, dt) => {
    if (!body.current) return;
    const cycle = (clock.elapsedTime * 0.055 + 0.2) % 2;
    const z = -6 + 35 * (1 - Math.abs(1 - cycle));
    const speed = 35 * 0.055 * Math.cos(19 / WORLD_RADIUS);
    stride.current += (dt * speed * 2 * Math.PI) / 1.34;
    const phase = stride.current;
    body.current.position.copy(
      worldPoint(-19, z, 0.1 + 0.021 * Math.cos(2 * phase)),
    );
    body.current.rotation.set(...worldSurfaceTilt(-19, z));
    if (cycle > 1) body.current.rotateY(Math.PI);
    for (let i = 0; i < 2; i++) {
      const swing = Math.sin(phase + i * Math.PI);
      const lift = Math.max(0, Math.cos(phase + i * Math.PI));
      const limbs = joints.current;
      const hip = limbs[4 * i],
        knee = limbs[4 * i + 1];
      const shoulder = limbs[4 * i + 2],
        elbow = limbs[4 * i + 3];
      if (!hip || !knee || !shoulder || !elbow) continue;
      hip.rotation.x = -0.39 * swing - 0.31 * lift;
      knee.rotation.x = 0.06 + 0.7 * lift;
      shoulder.rotation.x = 0.32 * swing;
      elbow.rotation.x = -0.36 + 0.19 * swing;
    }
  });
  return (
    <group ref={body} name="Mahasiswa jalur FKIP">
      <mesh position={[0, 1.165, 0]} castShadow>
        <cylinderGeometry args={[0.226, 0.18, 0.59, 10]} />
        <meshStandardMaterial color="#b85c48" />
      </mesh>
      <mesh position={[0, 1.57, 0]} scale={[0.13, 0.164, 0.139]} castShadow>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color="#ba805d" />
      </mesh>
      <mesh position={[0, 1.612, -0.015]} scale={[0.14, 0.141, 0.149]}>
        <sphereGeometry args={[1, 12, 6, 0, Math.PI * 2, 0, 1.52]} />
        <meshStandardMaterial color="#352927" />
      </mesh>
      <mesh position={[0, 1.19, -0.2]} castShadow>
        <boxGeometry args={[0.32, 0.42, 0.16]} />
        <meshStandardMaterial color="#32475b" />
      </mesh>
      {[-1, 1].map((s, i) => (
        <group key={s}>
          <group
            position={[s * 0.099, 0.89, 0]}
            ref={(g) => {
              joints.current[4 * i] = g;
            }}
          >
            <mesh position-y={-0.2} castShadow>
              <capsuleGeometry args={[0.093, 0.265, 3, 8]} />
              <meshStandardMaterial color="#344358" />
            </mesh>
            <group
              position-y={-0.407}
              ref={(g) => {
                joints.current[4 * i + 1] = g;
              }}
            >
              <mesh position-y={-0.201} castShadow>
                <capsuleGeometry args={[0.077, 0.32, 3, 8]} />
                <meshStandardMaterial color="#354960" />
              </mesh>
              <mesh position={[0, -0.424, 0.052]}>
                <boxGeometry args={[0.157, 0.116, 0.252]} />
                <meshStandardMaterial color="#eee8da" />
              </mesh>
            </group>
          </group>
          <group
            position={[s * 0.242, 1.38, 0]}
            ref={(g) => {
              joints.current[4 * i + 2] = g;
            }}
          >
            <mesh position-y={-0.122} castShadow>
              <capsuleGeometry args={[0.078, 0.19, 3, 8]} />
              <meshStandardMaterial color="#b85c48" />
            </mesh>
            <group
              position-y={-0.282}
              ref={(g) => {
                joints.current[4 * i + 3] = g;
              }}
            >
              <mesh position-y={-0.143} castShadow>
                <capsuleGeometry args={[0.057, 0.251, 3, 8]} />
                <meshStandardMaterial color="#ba805d" />
              </mesh>
            </group>
          </group>
        </group>
      ))}
    </group>
  );
}
