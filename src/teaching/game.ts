import {
  scenarios, skills,
  type Choice, type Effect, type Mood, type Quality, type Scenario, type SkillId,
} from "./scenarios";

export const STORAGE_KEY = "jelajah-pti-guru-sehari-v1";
export const ROUNDS = 5;
export const TEACHING_LOCATION = "L02";
export type Meters = Effect;
export type Records = { stars: number; sessions: number; mastered: string[] };
export type Answer = { scenario: Scenario; choice: Choice };
export type Round = { scenario: Scenario; choices: Choice[] };

export const startMeters = (): Meters => ({ fokus: 50, paham: 50, nyaman: 50 });
export const emptyRecords = (): Records => ({ stars: 0, sessions: 0, mastered: [] });

export function shuffle<T>(items: readonly T[], random = Math.random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
/** Satu pembuka, tiga kegiatan inti, satu penutup. Dahulukan yang belum dikuasai. */
export function plan(mastered: readonly string[], random = Math.random): Round[] {
  const core = shuffle(scenarios.filter((s) => s.stage === "inti"), random)
    .sort((a, b) => Number(mastered.includes(a.id)) - Number(mastered.includes(b.id)))
    .slice(0, ROUNDS - 2);
  return [
    ...scenarios.filter((s) => s.stage === "awal"),
    ...core,
    ...scenarios.filter((s) => s.stage === "akhir"),
  ].map((scenario) => ({ scenario, choices: shuffle(scenario.choices, random) }));
}
const clamp = (v: number) => Math.min(100, Math.max(0, v));
export const apply = (m: Meters, e: Effect): Meters => ({
  fokus: clamp(m.fokus + e.fokus),
  paham: clamp(m.paham + e.paham),
  nyaman: clamp(m.nyaman + e.nyaman),
});
export const average = (m: Meters) => Math.round((m.fokus + m.paham + m.nyaman) / 3);
export const starsFor = (m: Meters) => (average(m) >= 85 ? 3 : average(m) >= 60 ? 2 : 1);

const reactions: Record<Quality, readonly Mood[]> = {
  tepat: ["paham", "senang", "tanya", "senang", "paham", "tanya"],
  cukup: ["tenang", "tenang", "paham", "bingung", "tenang", "bingung"],
  kurang: ["cemas", "cemas", "bosan", "bosan", "cemas", "bingung"],
};
export const moodsAfter = (q: Quality) => reactions[q];

export const skillDone = (skill: SkillId, mastered: readonly string[]) =>
  scenarios.filter((s) => s.skill === skill).every((s) => mastered.includes(s.id));
export const skillIds = Object.keys(skills) as SkillId[];
export const skillCount = (mastered: readonly string[]) =>
  skillIds.filter((id) => skillDone(id, mastered)).length;

export function readRecords(storage: Pick<Storage, "getItem">): Records {
  try {
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) ?? "null");
    if (!raw || typeof raw !== "object") return emptyRecords();
    const whole = (v: unknown, max: number) =>
      Number.isInteger(v) ? Math.min(max, Math.max(0, v as number)) : 0;
    return {
      stars: whole(raw.stars, 3),
      sessions: whole(raw.sessions, Number.MAX_SAFE_INTEGER),
      mastered: Array.isArray(raw.mastered)
        ? scenarios.map((s) => s.id).filter((id) => raw.mastered.includes(id))
        : [],
    };
  } catch {
    return emptyRecords();
  }
}
