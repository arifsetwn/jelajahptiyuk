import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Group } from "three";
import { canteen, coffee, kiosks } from "../data/roadNetwork";
import { worldPoint, worldSurfaceTilt } from "../worldGeometry";
import { playerFeet } from "../crowd/routes";
import { usePhoto } from "../photography/store";
import { useExperience } from "../store/useExperience";

const spots = (
  [
    [kiosks.liwet[0], kiosks.liwet[2], "Monggo, nasi liwetnya masih hangat!"],
    [
      kiosks.angkringan[0],
      kiosks.angkringan[2],
      "Nasi kucing sama sate telur, Mas, Mbak?",
    ],
    [kiosks.tea[0], kiosks.tea[2], "Es teh Solo, gulanya biasa atau sedikit?"],
    [coffee.x, coffee.z, "Ngopi dulu sebelum kuliah?"],
    [canteen.x, canteen.z, "Monggo, pilih menu favoritmu!"],
  ] as const
).map(([x, z, text]) => ({
  point: worldPoint(x, z),
  rotation: worldSurfaceTilt(x, z),
  text,
}));

export function Greeting() {
  const bubble = useRef<Group>(null),
    label = useRef<HTMLSpanElement>(null);
  const last = useRef(""),
    until = useRef(0);
  useFrame(({ clock }) => {
    const g = bubble.current,
      l = label.current;
    if (!g || !l) return;
    const s = useExperience.getState();
    const active =
      s.started &&
      s.cameraMode === "follow" &&
      !s.mapOpen &&
      !s.helpOpen &&
      !s.activeLocationId &&
      !s.completionOpen &&
      usePhoto.getState().mode === "off";
    let best = 3.6,
      near;
    if (active)
      for (const spot of spots) {
        const d = playerFeet.distanceTo(spot.point);
        if (d < best) {
          near = spot;
          best = d;
        }
      }
    if (!near) {
      l.hidden = true;
      if (!spots.some((a) => playerFeet.distanceTo(a.point) < 4.2))
        last.current = "";
      return;
    }
    if (near.text !== last.current) {
      last.current = l.textContent = near.text;
      until.current = clock.elapsedTime + 3.5;
      g.position.copy(near.point);
      g.rotation.set(...near.rotation);
      g.translateY(near === spots[4] ? 3.75 : 3.13);
    }
    l.hidden = clock.elapsedTime > until.current;
  });
  return (
    <group ref={bubble}>
      <Html center zIndexRange={[9, 0]} style={{ pointerEvents: "none" }}>
        <span
          hidden
          ref={label}
          style={{
            background: "#123d85",
            color: "white",
            padding: "8px 14px",
            border: "2px solid white",
            borderRadius: 18,
            whiteSpace: "nowrap",
            fontSize: "clamp(11px,3vw,14px)",
            fontWeight: 700,
          }}
        />
      </Html>
    </group>
  );
}
