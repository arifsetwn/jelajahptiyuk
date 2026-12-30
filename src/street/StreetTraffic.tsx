import { Greeting } from "./Greeting";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CuboidCollider,
  RigidBody,
  type RapierRigidBody,
} from "@react-three/rapier";
import { Group } from "three";
import { live } from "../minimap/live";
import { playerFeet } from "../crowd/routes";
import { useExperience } from "../store/useExperience";
import { useFishing } from "../fishing/useFishing";
import { useSports } from "../sports/useSports";
import { TrainCar, BreadBike } from "./Vehicles";
import { parade, bakery, trip, advanceTrip, ahead } from "./routes";

export function StreetTraffic() {
  const bodies = useRef<(RapierRigidBody | null)[]>([]);
  const groups = useRef<(Group | null)[]>([]);
  const train = useMemo(() => trip(-10, 5), []);
  const bread = useMemo(() => trip(12, 24, 78), []);
  const initial = useMemo(
    () =>
      [0, 1, 2, 3].map((i) =>
        i === 3
          ? bakery.pose(bread.distance)
          : parade.pose(train.distance - i * 2.46),
      ),
    [bread, train],
  );
  useFrame(({ camera }, delta) => {
    const state = useExperience.getState();
    const paused =
      !state.started ||
      state.helpOpen ||
      state.mapOpen ||
      state.activeLocationId ||
      state.completionOpen ||
      document.hidden ||
      useFishing.getState().session.phase !== "idle" ||
      useSports.getState().session.phase !== "idle";
    const dt = paused ? 0 : Math.min(0.1, delta);
    if (dt) {
      advanceTrip(
        train,
        dt,
        parade.length,
        2.2,
        6,
        ahead(playerFeet, parade.pose(train.distance), true),
      );
      const bike = bakery.pose(bread.distance);
      advanceTrip(
        bread,
        dt,
        bakery.length,
        4,
        4,
        ahead(playerFeet, bike, false) ||
          [live.bus, live.blueBus, live.motor, live.car, live.becak].some((p) =>
            ahead(p, bike, true),
          ),
      );
    }
    for (const i of [0, 1, 2, 3]) {
      const pose =
        i === 3
          ? bakery.pose(bread.distance)
          : parade.pose(train.distance - i * 2.46);
      if (i === 0) live.parade.copy(pose.position);
      if (i === 3) live.bread.copy(pose.position);
      const body = bodies.current[i];
      body?.setNextKinematicTranslation(pose.position);
      body?.setNextKinematicRotation(pose.rotation);
      const group = groups.current[i];
      if (group)
        group.visible =
          camera.position.distanceToSquared(pose.position) < 46 ** 2;
    }
  });
  return (
    <>
      <Greeting />
      {([0, 1, 2, 3] as const).map((i) => (
        <RigidBody
          key={i}
          type="kinematicPosition"
          colliders={false}
          position={initial[i].position}
          quaternion={initial[i].rotation}
          ref={(body) => {
            bodies.current[i] = body;
          }}
        >
          <CuboidCollider
            args={i === 3 ? [0.46, 0.82, 0.98] : [0.72, 1.04, 1.07]}
            position={[0, i === 3 ? 0.82 : 1.04, 0]}
          />
          <group
            ref={(group) => {
              groups.current[i] = group;
            }}
          >
            {i === 3 ? (
              <BreadBike motion={bread} />
            ) : (
              <TrainCar index={i} motion={train} />
            )}
          </group>
        </RigidBody>
      ))}
    </>
  );
}
