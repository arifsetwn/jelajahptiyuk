import { create } from "zustand";
import {
  STORAGE_KEY, apply, emptyRecords, plan, readRecords, startMeters, starsFor,
  type Answer, type Meters, type Records, type Round,
} from "./game";

export type TeachingPhase = "idle" | "intro" | "choosing" | "feedback" | "summary";
export type TeachingSession = {
  phase: TeachingPhase;
  rounds: Round[];
  index: number;
  meters: Meters;
  answers: Answer[];
};
interface TeachingState {
  session: TeachingSession;
  records: Records;
  storageFailed: boolean;
  start: () => void;
  begin: () => void;
  choose: (index: number) => void;
  next: () => void;
  close: () => void;
}
const emptySession = (): TeachingSession => ({
  phase: "idle", rounds: [], index: 0, meters: startMeters(), answers: [],
});
const getStorage = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};
const initial = getStorage();

export const useTeaching = create<TeachingState>((set, get) => ({
  session: emptySession(),
  records: initial ? readRecords(initial) : emptyRecords(),
  storageFailed: !initial,
  start: () => {
    if (!["idle", "summary"].includes(get().session.phase)) return;
    set({ session: { ...emptySession(), phase: "intro", rounds: plan(get().records.mastered) } });
  },
  begin: () => {
    const s = get().session;
    if (s.phase === "intro") set({ session: { ...s, phase: "choosing" } });
  },
  choose: (index) => {
    const s = get().session;
    const round = s.rounds[s.index];
    const choice = round?.choices[index];
    if (s.phase !== "choosing" || !choice) return;
    set({
      session: {
        ...s,
        phase: "feedback",
        meters: apply(s.meters, choice.effect),
        answers: [...s.answers, { scenario: round.scenario, choice }],
      },
    });
  },
  next: () => {
    const s = get().session;
    if (s.phase !== "feedback") return;
    if (s.index < s.rounds.length - 1) {
      set({ session: { ...s, phase: "choosing", index: s.index + 1 } });
      return;
    }
    const prior = get().records;
    const fresh = s.answers.filter((a) => a.choice.quality === "tepat").map((a) => a.scenario.id);
    const records: Records = {
      stars: Math.max(prior.stars, starsFor(s.meters)),
      sessions: prior.sessions + 1,
      mastered: [...new Set([...prior.mastered, ...fresh])],
    };
    set({ session: { ...s, phase: "summary" }, records });
    try {
      const storage = getStorage();
      if (!storage) throw new Error("storage unavailable");
      storage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      set({ storageFailed: true });
    }
  },
  close: () => set({ session: emptySession() }),
}));
export const teachingActive = () => useTeaching.getState().session.phase !== "idle";
