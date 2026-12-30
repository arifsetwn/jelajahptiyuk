import {
  BASKET_DISTANCE,
  BASKET_OFFSETS,
  type Lane,
  type ShotOutcome,
} from "./game";
// GLB rim center scaled from 3 m to 3.5 m, plus court surface height.
export const rimY = 0.1 + (2.391 * 3.5) / 3,
  rimZ = -4.72 + (0.311 * 3.5) / 3;
export const laneX = (lane: Lane) =>
  lane === "left" ? -1.08 : lane === "right" ? 1.08 : 0;
export const contact = 0.72;
export function trajectory(
  basket: boolean,
  attempt: number,
  outcome: ShotOutcome | null,
  fraction: number,
) {
  const x = basket ? (BASKET_OFFSETS[attempt] ?? 0) : 0,
    z = (basket ? (BASKET_DISTANCE[attempt] ?? 1.9) : 1.8) - 0.64;
  const t = Math.min(1, Math.max(0, (fraction - 0.12) / (contact - 0.12)));
  const after = Math.max(0, (fraction - contact) / (1 - contact));
  if (basket) {
    const short = outcome?.code === "short",
      long = outcome?.code === "long",
      lip = outcome?.code === "rim";
    const targetZ = rimZ + (short ? 0.64 : long ? -0.17 : lip ? 0.16 : 0);
    const targetY = rimY + (short ? -0.58 : long ? 0.35 : lip ? 0.13 : 0);
    const bounced = long;
    return [
      (x + 0.39) * (1 - t),
      Math.max(
        0.27,
        1.35 +
          (targetY - 1.35) * t +
          6.8 * t * (1 - t) +
          (bounced ? 0.3 : lip ? 0.38 : short ? -1.2 : -0.55) * after -
          1.66 * after * after,
      ),
      targetZ * t +
        z * (1 - t) +
        (bounced ? 1.55 : lip ? -0.16 : short ? -0.35 : 0) * after,
    ];
  }
  const save = outcome?.code === "saved";
  const tx = laneX(outcome?.lane ?? "center");
  return [
    tx * t * (save ? 0.87 : 1) + 0.34 * (1 - t),
    0.245 + 0.48 * t + 0.64 * t * (1 - t) - 0.35 * after * after,
    z * (1 - t) + (save ? -4.52 : -5.19) * t + (save ? 1.53 : -0.21) * after,
  ];
}
import { gameNow } from "../minigames/time";
import { useSports } from "./useSports";
export function netMotion(kind: "basket" | "soccer") {
  const s = useSports.getState().session;
  if (s.kind !== kind || s.phase !== "shooting" || !s.outcome?.scored) return 0;
  const u =
    ((gameNow() - s.shotStartedAt) / (kind === "basket" ? 1200 : 900) -
      contact) /
    (1 - contact);
  return u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0;
}
