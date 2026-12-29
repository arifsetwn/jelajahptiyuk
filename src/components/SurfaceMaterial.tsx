import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { DoubleSide, MeshStandardMaterial } from "three";
import { useExperience } from "../store/useExperience";
import { surfaceMaps, skyReflection, type Finish } from "./surfaceMaps";

export function SurfaceMaterial({
  kind,
  color,
  slot,
}: {
  kind: Finish;
  color?: string;
  slot?: number;
}) {
  const detail = useExperience((s) => s.quality === "detail");
  const maps = useMemo(() => surfaceMaps(kind, detail), [kind, detail]);
  useEffect(
    () => () => {
      maps.map.dispose();
      maps.normalMap?.dispose();
    },
    [maps],
  );
  return (
    <meshStandardMaterial
      key={detail ? "normal" : "color"}
      attach={slot === undefined ? "material" : "material-" + slot}
      vertexColors={!color}
      color={color ?? "#ffffff"}
      side={DoubleSide}
      roughness={kind === "tile" ? 0.72 : 0.94}
      {...maps}
    />
  );
}

// One material palette per canvas. Distant geometry has no material groups.
function palette(detail: boolean) {
  const envMap = detail ? skyReflection() : null;
  const common = { vertexColors: true, side: DoubleSide } as const;
  const plaster = new MeshStandardMaterial({
    ...common,
    roughness: 0.94,
    ...surfaceMaps("plaster", detail),
  });
  const tile = new MeshStandardMaterial({
    ...common,
    roughness: 0.74,
    ...surfaceMaps("tile", detail),
  });
  const metal = new MeshStandardMaterial({
    ...common,
    metalness: 0.54,
    roughness: 0.38,
    envMap,
  });
  const glass = new MeshStandardMaterial({
    ...common,
    metalness: 0.24,
    roughness: 0.19,
    envMap,
    envMapIntensity: 1.35,
  });
  const buildings = [plaster, metal, glass, tile];
  return {
    buildings,
    gate: [plaster, metal, tile],
    dispose() {
      envMap?.dispose();
      buildings.forEach((m) => {
        m.map?.dispose();
        m.normalMap?.dispose();
        m.dispose();
      });
    },
  };
}
const Palette = createContext<ReturnType<typeof palette> | null>(null);
export function BuildingMaterials({ children }: { children: ReactNode }) {
  const detail = useExperience((s) => s.quality === "detail");
  const value = useMemo(() => palette(detail), [detail]);
  useEffect(() => () => value.dispose(), [value]);
  return <Palette.Provider value={value}>{children}</Palette.Provider>;
}
export function useBuildingMaterials(gate: boolean) {
  const value = useContext(Palette);
  return gate ? value?.gate : value?.buildings;
}
