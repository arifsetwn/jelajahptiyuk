import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { Group } from "three";
import { VoxelHero } from "./VoxelHero";

function GreetingHero({ reducedMotion }: { reducedMotion: boolean }) {
  const character = useRef<Group>(null);
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const leftLeg = useRef<Group>(null);
  const rightLeg = useRef<Group>(null);

  useFrame(({ clock }) => {
    const time = reducedMotion ? 0 : clock.elapsedTime;
    if (character.current) {
      character.current.position.y = Math.sin(time * 2) * 0.035;
      character.current.rotation.y = -0.2 + Math.sin(time * 0.8) * 0.04;
    }
    if (rightArm.current) {
      rightArm.current.rotation.z = 2.1 + Math.sin(time * 4) * 0.2;
      rightArm.current.rotation.x = -0.15;
    }
    if (leftArm.current) leftArm.current.rotation.z = -0.1 + Math.sin(time * 2) * 0.035;
  });

  return (
    <group ref={character} dispose={null}>
      <VoxelHero leftArm={leftArm} rightArm={rightArm} leftLeg={leftLeg} rightLeg={rightLeg} />
    </group>
  );
}

export function LandingCharacter() {
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setVisible(desktop.matches);
      setReducedMotion(motion.matches);
    };
    update();
    desktop.addEventListener("change", update);
    motion.addEventListener("change", update);
    return () => {
      desktop.removeEventListener("change", update);
      motion.removeEventListener("change", update);
    };
  }, []);

  return (
    <div className="landing-character-stage" aria-hidden="true">
      <div className="landing-character-shadow" />
      <div className="landing-character">
        {visible && (
          <Canvas orthographic camera={{ position: [0, 0, 7], zoom: 132 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }}>
            <ambientLight intensity={1.5} />
            <directionalLight position={[-3, 5, 5]} intensity={2.4} />
            <directionalLight position={[3, 2, -3]} intensity={1} />
            <group position={[0, -1.02, 0]} rotation={[0.06, 0, 0]}>
              <GreetingHero reducedMotion={reducedMotion} />
            </group>
          </Canvas>
        )}
      </div>
      <div className="landing-character-greeting">Hai! Yuk jelajah kampus <span>↗</span></div>
    </div>
  );
}
