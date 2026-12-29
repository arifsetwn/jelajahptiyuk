import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { BuildingMaterials } from "./SurfaceMaterial";
import { Landmark } from "./Landmark";
import type { LandmarkId } from "./landmarkGeometry";
const second = {
  b: ["Gedung B", 3.6, 15],
  c: ["Gedung C", 2.8, 13],
  e: ["Gedung E", 2.8, 13],
  pti: ["Kantor PTI", 1.6, 9],
  auditorium: ["Auditorium", 2.5, 18],
  masjid: ["Masjid", 3.1, 14],
  griya: ["Griya Mahasiswa", 3, 15],
} as const;
const third = {
  library: ["Perpustakaan", 2.8, 13],
  mmc: ["MMC", 2.6, 11],
  sudalmiyah: ["Masjid Kampus 2", 3, 14],
  danau: ["Danau Salsabila", 0.65, 23],
  kantin: ["Kantin", 1.7, 13],
  hospital: ["RS UMS", 3.5, 16],
} as const;
const fourth = {
  pasar: ["Pasar Gede", 2.6, 19],
  keraton: ["Keraton", 2.6, 19],
  pura: ["Mangkunegaran", 2.8, 19],
  agung: ["Masjid Agung", 3, 20],
  loji: ["Loji Gandrung", 2.7, 18],
  manahan: ["Manahan", 1.5, 20],
  slamet: ["Slamet Riyadi", 2.5, 10],
} as const;
const sites = {
  ...fourth,
  ...third,
  ...second,
  walidah: ["Siti Walidah", 4, 23],
  edutorium: ["Edutorium", 3, 22],
  store: ["UMS Store", 2.7, 13],
  gate: ["Gerbang UMS", 3, 19],
} as const;
export function BatchPreview() {
  const query = new URLSearchParams(location.search);
  const batch = Number(query.get("batch"));
  const keys = (Object.keys(sites) as LandmarkId[]).filter(
    (k) => (k in fourth ? 4 : k in third ? 3 : k in second ? 2 : 1) === batch,
  );
  const id = keys.find((k) => k === query.get("model")) ?? keys[0];
  const [, y, distance] = sites[id];
  const d = distance * Math.max(1, window.innerHeight / window.innerWidth);
  const hall = id === "auditorium";
  const angle = Number(query.get("angle") ?? (hall ? 0.82 : 0.17));
  return (
    <main style={{ height: "100dvh", background: "#cee4f1" }}>
      <Canvas
        shadows
        camera={{
          position: [
            Math.sin(angle) * d,
            y +
              d *
                (id === "manahan"
                  ? 0.64
                  : id === "danau"
                    ? 0.72
                    : hall
                      ? 0.38
                      : 0.14),
            Math.cos(angle) * d,
          ],
          fov: 38,
          near: 0.1,
          far: 300,
        }}
      >
        <hemisphereLight args={["#fffaff", "#ecdab9", 1.65]} />
        <directionalLight
          position={[6, 13, 10]}
          intensity={2.1}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
        />
        <BuildingMaterials><Landmark id={id} /></BuildingMaterials>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[36, 100]} />
          <meshStandardMaterial color="#a3bd87" />
        </mesh>
        <OrbitControls
          target={[0, y, 0]}
          maxPolarAngle={Math.PI / 2}
          minDistance={4}
          maxDistance={Math.max(46, d * 1.35)}
        />
      </Canvas>
      <nav
        style={{
          position: "absolute",
          bottom: 16,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          gap: 6,
          flexWrap: "wrap",
        }}
      >
        {keys.map((key) => (
          <a
            key={key}
            href={"?batch=" + batch + "&model=" + key}
            style={{
              background: key === id ? "#fadc72" : "#172944",
              color: key === id ? "#172944" : "white",
              padding: "9px 13px",
              borderRadius: 22,
              fontSize: 14,
              textDecoration: "none",
            }}
          >
            {sites[key][0]}
          </a>
        ))}
      </nav>
    </main>
  );
}
