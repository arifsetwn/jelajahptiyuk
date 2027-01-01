import { clone as cloneRig } from "three/examples/jsm/utils/SkeletonUtils.js";
import { calibration } from "../data/assetMetrics";
import { useGLTF } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useExperience } from "../store/useExperience";

export const POLYFORK_MODEL_IDS = [
  // Fase 1: Kendaraan, pepohonan, & olahraga
  "campus-shuttle-bus-27dcaa",
  "town-car-56eeb6",
  "rental-scooter-031ee2",
  "single-engine-light-aircraft-24478f",
  "broadleaf-oak-997c22",
  "ornamental-front-yard-tree-c6781a",
  "broad-canopy-shade-tree-e7c4a2",
  "tree-in-pit-grate-ea8010",
  "yard-basketball-post-b71ee3",
  "training-goal-50f1ca",
  "match-ball-0e675d",
  // Fase 2: Halte, danau/mancing, perahu, coworking, food court, taman, & warung
  "bus-shelter-f786b4",
  "lake-dock-run-f5380e",
  "propped-fishing-rod-072978",
  "tackle-box-efd0ee",
  "maintenance-bucket-f1c8e8",
  "split-log-bench-289780",
  "wooden-rowboat-916981",
  "duck-base",
  "lily-pads-b0c5d0",
  "pergola-bay-module-1ad452",
  "seminar-table-3c1cf6",
  "laptop-e775ba",
  "campus-planter-box-10970a",
  "cafe-table-set-1868d1",
  "cafe-counter-d8b226",
  "cafe-parasol-61a313",
  "campus-bench-0d6036",
  "campus-coffee-kiosk-ec2395",
  "ramen-yatai-stall-53974b",
  "sopaipilla-cart-712632",
  "welcome-week-tent-stall-c27020",
  // Fase 1 & 2 Aset Lokal Indonesia (chalidade/character-3d)
  "angkringan-jogja",
  "gerobak-bakso-mie",
  "gerobak-gorengan",
  "gerobak-es-teh",
  "stand-kopi-susu",
  "stand-bazar-bambu",
  "bangku-kayu",
  "halte-bis",
  "pangkalan-ojol",
  "koperasi-desa-tutup",
  "minimarket-sebelah",
  "warung-madura",
  "tenda-penyetan",
  "bus-putih",
  "mobil-lcgc",
  "mobil-ambulans",
  "motor-matic-ramping",
  "becak",
  "pohon-beringin",
  "pohon-kelapa",
  "bebek-jawa",
  "kucing-oren",
] as const;

export type PolyforkModelId = (typeof POLYFORK_MODEL_IDS)[number];

export function polyforkModelUrl(id: PolyforkModelId) {
  return `${import.meta.env.BASE_URL}models/${id}.glb`;
}

// Prime the vehicles at the gate. Other models load when first mounted.
if (typeof window !== "undefined") {
  for (const id of ["bus-putih","mobil-lcgc","motor-matic-ramping"] as const)
    useGLTF.preload(polyforkModelUrl(id));
}

interface PolyforkModelProps {
  id: PolyforkModelId;
  position?: [number, number, number];
  rotation?: [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
  tint?: string;
  recolorMap?: Record<string, string>;
  onSceneReady?: (scene: THREE.Object3D) => void;
}

export function PolyforkModel({
  id,
  position,
  rotation,
  castShadow = true,
  receiveShadow = true,
  tint,
  recolorMap,
  onSceneReady,
}: PolyforkModelProps) {
  const quality = useExperience((state) => state.quality);
  const { scene } = useGLTF(polyforkModelUrl(id));
  const recolorKey = recolorMap ? JSON.stringify(recolorMap) : "";

  const cloned = useMemo(() => {
    // A regular clone leaves rigged animals bound to bones in the cached GLB.
    const root =
      id === "duck-base" || id === "bebek-jawa" || id === "kucing-oren"
        ? cloneRig(scene)
        : scene.clone(true);
    const tintColor = tint ? new THREE.Color(tint) : null;
    const recolorEntries = recolorMap
      ? Object.entries(recolorMap).map(([fromHex, toHex]) => ({
          from: new THREE.Color(fromHex),
          to: new THREE.Color(toHex),
        }))
      : null;
    const sample = new THREE.Color();

    root.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      if (recolorEntries && recolorEntries.length > 0 && node.geometry?.attributes?.color) {
        const clonedGeom = node.geometry.clone();
        const attr = clonedGeom.attributes.color as THREE.BufferAttribute;
        for (let i = 0; i < attr.count; i += 1) {
          sample.fromBufferAttribute(attr, i);
          for (const { from, to } of recolorEntries) {
            if (
              Math.abs(sample.r - from.r) < 0.035 &&
              Math.abs(sample.g - from.g) < 0.035 &&
              Math.abs(sample.b - from.b) < 0.035
            ) {
              attr.setXYZ(i, to.r, to.g, to.b);
              break;
            }
          }
        }
        attr.needsUpdate = true;
        node.geometry = clonedGeom;
      }
      if (tintColor && node.material) {
        const cloneMat = (mat: THREE.Material) => {
          const next = mat.clone();
          if ("color" in next && next.color instanceof THREE.Color) {
            next.color.multiply(tintColor);
          }
          return next;
        };
        node.material = Array.isArray(node.material)
          ? node.material.map(cloneMat)
          : cloneMat(node.material);
      }
    });
    return root;
  }, [scene, tint, recolorKey]);

  useEffect(() => {
    const allowCast = castShadow && quality === "detail";
    cloned.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      node.castShadow = allowCast;
      node.receiveShadow = receiveShadow;
    });
  }, [cloned, castShadow, receiveShadow, quality]);

  useEffect(() => {
    onSceneReady?.(cloned);
  }, [cloned, onSceneReady]);

  useEffect(() => () => {
    if (id === "duck-base") cloned.traverse(node => {
      if (node instanceof THREE.SkinnedMesh) node.skeleton.dispose();
    });
  }, [cloned, id]);

  const {factor, lift} = calibration(scene, id);
  return <group position={position} rotation={rotation}>
    <group position={[0,lift,0]} scale={factor}><primitive object={cloned} /></group>
  </group>;
}
