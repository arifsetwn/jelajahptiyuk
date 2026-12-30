export type SportKind = "basket" | "soccer";
export type Lane = "left" | "center" | "right";
export type Phase =
  "idle" | "ready" | "aiming" | "timing" | "shooting" | "feedback" | "summary";
export type Medal = "none" | "bronze" | "silver" | "gold";
export interface ShotOutcome {
  code: "clean" | "rim" | "short" | "long" | "saved" | "goal" | "wide";
  scored: boolean;
  message: string;
  lane: Lane;
  keeper: Lane;
  power: number;
}
export interface SportsSession {
  phase: Phase;
  kind: SportKind | null;
  attempt: number;
  score: number;
  lane: Lane;
  meterStartedAt: number;
  shotStartedAt: number;
  outcome: ShotOutcome | null;
  history: ShotOutcome[];
  keeper: Lane;
  assist: boolean;
}
export interface SportRecord {
  best: number;
  medal: Medal;
  sessions: number;
}
export type SportsRecords = Record<SportKind, SportRecord>;
export const STORAGE_KEY = "jelajah-pti-sports-v1";
export const MAX_SHOTS = 5;
export const BASKET_OFFSETS = [0, -1.35, 1.35, 0, 0] as const;
export const BASKET_DISTANCE = [1.9, 2.35, 2.35, 3.5, 1.9] as const;
export const emptySession = (): SportsSession => ({
  phase: "idle",
  kind: null,
  attempt: 0,
  score: 0,
  lane: "center",
  meterStartedAt: 0,
  shotStartedAt: 0,
  outcome: null,
  history: [],
  keeper: "center",
  assist: false,
});
export const emptyRecords = (): SportsRecords => ({
  basket: { best: 0, medal: "none", sessions: 0 },
  soccer: { best: 0, medal: "none", sessions: 0 },
});

// A complete trip across the meter takes 1.5 seconds.
export function meterAt(elapsedMs: number): number {
  const cycle = ((elapsedMs % 3000) + 3000) % 3000;
  return cycle <= 1500 ? cycle / 1500 : (3000 - cycle) / 1500;
}
export function keeperAt(timeMs: number): Lane {
  const cycle = Math.floor(timeMs / 850) % 4;
  return (["left", "center", "right", "center"] as Lane[])[cycle];
}
export function medalFor(kind: SportKind, score: number): Medal {
  if (score === (kind === "basket" ? 10 : 5)) return "gold";
  if (score >= (kind === "basket" ? 6 : 3)) return "silver";
  if (score >= (kind === "basket" ? 4 : 2)) return "bronze";
  return "none";
}
export const lanes: Lane[] = ["left", "center", "right"];
export const pickKeeper = () => lanes[Math.floor(Math.random() * 3)];
export const targetPower = (attempt: number) =>
  0.45 + ((BASKET_DISTANCE[attempt] ?? 1.9) - 1.9) * 0.1;
export const tolerance = (assist: boolean) => (assist ? 0.2 : 0.12);
export const charge = (ms: number) => Math.max(0, Math.min(1, ms / 1500));
export function resolveShot(
  kind: SportKind,
  power: number,
  lane: Lane,
  keeper: Lane,
  target = 0.5,
  assist = false,
): ShotOutcome {
  const shot = { power, lane, keeper };
  if (kind === "soccer") {
    if (Math.abs(power - 0.5) > 0.175)
      return {
        ...shot,
        code: "wide",
        scored: false,
        message: "Tendangan melebar.",
      };
    return lane === keeper
      ? { ...shot, code: "saved", scored: false, message: "Ditepis kiper!" }
      : { ...shot, code: "goal", scored: true, message: "Gol! +1" };
  }
  if (Math.abs(power - target) > tolerance(assist))
    return power < target
      ? {
          ...shot,
          code: "short",
          scored: false,
          message: "Lemparan terlalu pendek.",
        }
      : {
          ...shot,
          code: "long",
          scored: false,
          message: "Lemparan terlalu jauh.",
        };
  return Math.abs(power - target) < 0.045
    ? { ...shot, code: "clean", scored: true, message: "Masuk bersih! +2" }
    : { ...shot, code: "rim", scored: true, message: "Masuk! +2" };
}

export function readRecords(
  storage: Pick<Storage, "getItem"> | null,
): SportsRecords {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return emptyRecords();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return emptyRecords();
    const source = parsed as Record<string, unknown>;
    const result = emptyRecords();
    for (const kind of ["basket", "soccer"] as const) {
      const value = source[kind] as Record<string, unknown> | undefined;
      if (
        !value ||
        typeof value.best !== "number" ||
        !Number.isInteger(value.best) ||
        value.best < 0 ||
        value.best > (kind === "basket" ? 10 : 5) ||
        typeof value.sessions !== "number" ||
        !Number.isInteger(value.sessions) ||
        value.sessions < 0
      )
        continue;
      result[kind] = {
        best: value.best,
        sessions: value.sessions,
        medal: medalFor(kind, value.best),
      };
    }
    return result;
  } catch {
    return emptyRecords();
  }
}
