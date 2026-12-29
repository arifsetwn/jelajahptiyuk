import { Box3, Object3D, Vector3 } from "three";
import type { PolyforkModelId } from "../components/PolyforkModel";

// Design targets in metres, not surveyed dimensions. Preserve proportions.
export const assetMetrics: Record<PolyforkModelId, ["x" | "y" | "z", number]> =
  {
    "campus-shuttle-bus-27dcaa": ["z", 8],
    "town-car-56eeb6": ["z", 4.4],
    "rental-scooter-031ee2": ["z", 1.87],
    "single-engine-light-aircraft-24478f": ["x", 10.9],
    "broadleaf-oak-997c22": ["y", 8],
    "ornamental-front-yard-tree-c6781a": ["y", 4.5],
    "broad-canopy-shade-tree-e7c4a2": ["y", 8.5],
    "tree-in-pit-grate-ea8010": ["y", 8],
    "yard-basketball-post-b71ee3": ["y", 3.5],
    "training-goal-50f1ca": ["x", 3],
    "match-ball-0e675d": ["y", 0.22],
    "bus-shelter-f786b4": ["x", 4],
    "lake-dock-run-f5380e": ["z", 2.39],
    "propped-fishing-rod-072978": ["x", 2.23],
    "tackle-box-efd0ee": ["x", 0.45],
    "maintenance-bucket-f1c8e8": ["y", 0.55],
    "split-log-bench-289780": ["y", 0.45],
    "wooden-rowboat-916981": ["z", 3.4],
    "duck-base": ["z", 0.5],
    "lily-pads-b0c5d0": ["x", 2],
    "pergola-bay-module-1ad452": ["x", 2.4],
    "seminar-table-3c1cf6": ["y", 0.76],
    "laptop-e775ba": ["x", 0.34],
    "campus-planter-box-10970a": ["x", 0.8],
    "cafe-table-set-1868d1": ["y", 0.85],
    "cafe-counter-d8b226": ["y", 1.4],
    "cafe-parasol-61a313": ["y", 2.6],
    "campus-bench-0d6036": ["x", 2],
    "campus-coffee-kiosk-ec2395": ["y", 2.8],
    "ramen-yatai-stall-53974b": ["y", 2.3],
    "sopaipilla-cart-712632": ["y", 2.2],
    "welcome-week-tent-stall-c27020": ["x", 3],
  };

export const BODY_HEIGHT = 0.85;
export const HERO_SCALE = 1.7 / (2.07 + 0.19); // crown to sole, excluding cap
export const HERO_OFFSET = 0.19 * HERO_SCALE - BODY_HEIGHT;

const cache = new WeakMap<Object3D, { factor: number; lift: number }>();
export function calibration(scene: Object3D, id: PolyforkModelId) {
  const cached = cache.get(scene);
  if (cached) return cached;
  const box = new Box3().setFromObject(scene, true);
  const [axis, target] = assetMetrics[id];
  const factor = target / box.getSize(new Vector3())[axis];
  // The dock origin marks the deck. Its piles extend below the water.
  const lift = id === "lake-dock-run-f5380e" ? 0 : -box.min.y * factor;
  const result = { factor, lift };
  cache.set(scene, result);
  return result;
}
