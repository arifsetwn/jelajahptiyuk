import { createRoot } from "react-dom/client";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { BreadBike, TrainCar } from "./Vehicles";
import { StreetStall, STREET_STALLS } from "../components/CampusBuildings";
import { Landmark } from "../components/Landmark";
const menu = {
  kereta: "Odong-odong",
  motor: "Sari Roti",
  liwet: "Nasi liwet",
  tea: "Es teh",
  angkringan: "Angkringan",
  coffee: "Es kopi",
  kantin: "Kantin",
};
const id = location.hash.slice(1) || "kereta";
for (const [key, name] of Object.entries(menu)) {
  const a = document.createElement("a");
  a.href = "#" + key;
  a.textContent = name;
  if (key === id) a.setAttribute("aria-current", "page");
  document.querySelector("nav")!.append(a);
}
window.onhashchange = () => location.reload();
const stall = STREET_STALLS.find((s) => s.kind === id);
const size =
  (id === "kereta"
    ? 2.25
    : id === "kantin"
      ? 2.55
      : id === "motor"
        ? 1
        : 1.35) * Math.max(1, innerHeight / innerWidth);
const side = id === "kereta" ? 4 : id === "motor" ? 4.4 : 1.5;
const y = id === "kantin" ? 1.6 : stall ? 1.32 : 1;
createRoot(document.querySelector("main")!).render(
  <Canvas
    shadows
    camera={{
      position: [
        side * size,
        y + size * (stall || id === "kantin" ? .38 : 1.45),
        (id === "motor" ? -2.3 : id === "kereta" ? 2.75 : 4.85) * size,
      ],
      fov: 36,
    }}
  >
    <hemisphereLight intensity={2.1} groundColor="#fff0d6" />
    <directionalLight
      castShadow
      position={[4, 8, 3]}
      intensity={2}
      shadow-mapSize={[1024, 1024]}
    />
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <circleGeometry args={[18, 64]} />
      <meshStandardMaterial color="#c8ded8" />
    </mesh>
    {id === "kereta" ? (
      ([0, 1, 2] as const).map((i) => (
        <group key={i} position={[0, 0, (1 - i) * 2.46]}>
          <TrainCar index={i} speed={0.7} />
        </group>
      ))
    ) : id === "motor" ? (
      <BreadBike />
    ) : stall ? (
      <StreetStall {...stall} />
    ) : (
      <Landmark id="kantin" />
    )}
    <OrbitControls target={[0, y, 0]} maxPolarAngle={1.55} />
  </Canvas>,
);
