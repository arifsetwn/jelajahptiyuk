import {live} from "../minimap/live";
import { Detailed } from "@react-three/drei";
import { useMemo, useRef } from "react";
import {
  CuboidCollider,
  RigidBody,
  type RapierRigidBody,
  useBeforePhysicsStep,
} from "@react-three/rapier";
import {
  carriageGeometry,
  carriagePose,
  trackGeometry,
} from "./bataraGeometry";

export function BataraKresna() {
  const track = useMemo(trackGeometry, []);
  const cab = useMemo(() => carriageGeometry(true), []);
  const coach = useMemo(() => carriageGeometry(false), []);
  const distantCab = useMemo(() => carriageGeometry(true, true), []);
  const distantCoach = useMemo(() => carriageGeometry(false, true), []);
  const cars = useRef<(RapierRigidBody | null)[]>([]);
  const time = useRef(0);
  useBeforePhysicsStep((world) => {
    time.current += world.timestep;
    cars.current.forEach((body, i) => {
      if (!body) return;
      const pose = carriagePose(i - 1, time.current);
      if (i === 1) live.train.copy(pose.position);
      body.setNextKinematicTranslation(pose.position);
      body.setNextKinematicRotation(pose.rotation);
    });
  });
  return (
    <group name="Batara Kresna">
      <mesh geometry={track} receiveShadow>
        <meshStandardMaterial vertexColors />
      </mesh>
      {[-1, 0, 1].map((index) => {
        const { position, rotation } = carriagePose(index, 0);
        return (
          <RigidBody
            key={index}
            ref={(body) => {
              cars.current[index + 1] = body;
            }}
            type="kinematicPosition"
            colliders={false}
            position={position}
            quaternion={rotation}
          >
            <CuboidCollider args={[1.04, 1.24, 2.85]} position={[0, 1.53, 0]} />
            <Detailed distances={[0, 32]} hysteresis={0.1}>
              <mesh
                geometry={index === 0 ? coach : cab}
                rotation={[0, index < 0 ? Math.PI : 0, 0]}
                castShadow
              >
                <meshStandardMaterial vertexColors flatShading />
              </mesh>
              <mesh
                geometry={index === 0 ? distantCoach : distantCab}
                rotation={[0, index < 0 ? Math.PI : 0, 0]}
              >
                <meshLambertMaterial vertexColors />
              </mesh>
            </Detailed>
          </RigidBody>
        );
      })}
    </group>
  );
}
