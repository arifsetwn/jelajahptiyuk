import { create } from "zustand";
import { getLocation } from "../data/locations";
import { useExperience } from "../store/useExperience";

export type TourPhase =
  | "idle"
  | "prompt"
  | "summoning"
  | "intro"
  | "guiding"
  | "explaining"
  | "celebrating"
  | "done";

// Smooth geographical loop covering all 15 official UMS Passport locations
// starting from Gerbang UMS so players can earn every stamp without backtracking.
export const TOUR_STOPS: readonly string[] = [
  "L15", // Griya Mahasiswa
  "L10", // Gedung Induk Siti Walidah
  "L06", // Masjid Fadhlurrahman
  "L13", // Kantor Prodi PTI
  "L03", // Gedung C (FKIP & TU)
  "L05", // Auditorium M. Djazman
  "L04", // Gedung E (Ruang Kuliah PTI)
  "L02", // Gedung B (Lab Komputer PTI)
  "L01", // Bookstore UMS
  "L09", // Masjid Sudalmiyah Rais
  "L14", // MMC
  "L07", // Perpustakaan Pusat
  "L08", // Danau & Kantin Tepi Danau
  "L11", // Edutorium KH Ahmad Dahlan
  "L12", // RS UMS AR Fachruddin
];

export const GATE_ROBOT_SPOT = { x: 2.6, z: 34.5 } as const;

interface TourState {
  phase: TourPhase;
  stopIndex: number;
  lastVisitedId: string | null;
  arrived: boolean;
  waitingForPlayer: boolean;
  promptedAtGate: boolean;
  openPrompt: () => void;
  dismissPrompt: () => void;
  summonRobot: () => void;
  startTour: () => void;
  beginGuiding: () => void;
  setRobotStatus: (arrived: boolean, waitingForPlayer: boolean) => void;
  triggerStopInfo: () => void;
  advanceAfterInfo: () => void;
  resumeAfterCelebrate: () => void;
  skipStop: () => void;
  stopTour: () => void;
}

export function currentTourStop(stopIndex: number) {
  const id = TOUR_STOPS[stopIndex] ?? null;
  return id ? getLocation(id) : null;
}

function nextUnvisitedIndex(fromIndex: number, visited: string[]): number {
  for (let i = fromIndex; i < TOUR_STOPS.length; i++) {
    if (!visited.includes(TOUR_STOPS[i])) return i;
  }
  return fromIndex < TOUR_STOPS.length ? fromIndex : -1;
}

export const useTour = create<TourState>((set, get) => ({
  phase: "idle",
  stopIndex: 0,
  lastVisitedId: null,
  arrived: false,
  waitingForPlayer: false,
  promptedAtGate: false,

  openPrompt: () => {
    const s = get();
    if (s.phase !== "idle") return;
    useExperience.getState().setMoveInput({ x: 0, z: 0 });
    set({ phase: "prompt", promptedAtGate: true });
  },

  dismissPrompt: () => {
    set({ phase: "idle", promptedAtGate: true });
  },

  summonRobot: () => {
    const exp = useExperience.getState();
    const first = nextUnvisitedIndex(0, exp.visitedLocationIds);
    const stopIndex = first >= 0 ? first : 0;
    set({
      phase: "summoning",
      stopIndex,
      arrived: false,
      waitingForPlayer: false,
      promptedAtGate: true,
    });
  },

  startTour: () => {
    const exp = useExperience.getState();
    const first = nextUnvisitedIndex(0, exp.visitedLocationIds);
    const stopIndex = first >= 0 ? first : 0;
    const stopId = TOUR_STOPS[stopIndex];
    exp.setMoveInput({ x: 0, z: 0 });
    exp.navigateTo(stopId);
    set({
      phase: "intro",
      stopIndex,
      arrived: false,
      waitingForPlayer: false,
      promptedAtGate: true,
    });
  },

  beginGuiding: () => {
    const s = get();
    if (s.phase !== "intro") return;
    const stopId = TOUR_STOPS[s.stopIndex];
    if (stopId) useExperience.getState().navigateTo(stopId);
    set({ phase: "guiding" });
  },

  setRobotStatus: (arrived, waitingForPlayer) => {
    const s = get();
    if (s.arrived === arrived && s.waitingForPlayer === waitingForPlayer) return;
    set({ arrived, waitingForPlayer });
  },

  triggerStopInfo: () => {
    const s = get();
    if (s.phase !== "guiding") return;
    const stopId = TOUR_STOPS[s.stopIndex];
    if (!stopId) return;
    const exp = useExperience.getState();
    exp.setMoveInput({ x: 0, z: 0 });
    exp.openLocation(stopId);
    set({ phase: "explaining", arrived: true, waitingForPlayer: false });
  },

  advanceAfterInfo: () => {
    const s = get();
    if (s.phase !== "explaining") return;
    const finishedId = TOUR_STOPS[s.stopIndex] ?? null;
    const visited = useExperience.getState().visitedLocationIds;
    const nextIdx = nextUnvisitedIndex(s.stopIndex + 1, visited);
    if (nextIdx < 0 || nextIdx >= TOUR_STOPS.length) {
      useExperience.getState().navigateTo(null);
      set({
        phase: "done",
        lastVisitedId: finishedId,
        arrived: false,
        waitingForPlayer: false,
      });
      return;
    }
    const nextId = TOUR_STOPS[nextIdx];
    useExperience.getState().navigateTo(nextId);
    set({
      phase: "celebrating",
      stopIndex: nextIdx,
      lastVisitedId: finishedId,
      arrived: false,
      waitingForPlayer: false,
    });
  },

  resumeAfterCelebrate: () => {
    const s = get();
    if (s.phase !== "celebrating") return;
    set({ phase: "guiding" });
  },

  skipStop: () => {
    const s = get();
    if (
      s.phase !== "guiding" &&
      s.phase !== "intro" &&
      s.phase !== "celebrating"
    )
      return;
    const nextIdx = s.stopIndex + 1;
    if (nextIdx >= TOUR_STOPS.length) {
      useExperience.getState().navigateTo(null);
      set({ phase: "done", arrived: false, waitingForPlayer: false });
      return;
    }
    const nextId = TOUR_STOPS[nextIdx];
    useExperience.getState().navigateTo(nextId);
    set({
      phase: "guiding",
      stopIndex: nextIdx,
      arrived: false,
      waitingForPlayer: false,
    });
  },

  stopTour: () => {
    useExperience.getState().navigateTo(null);
    set({
      phase: "idle",
      lastVisitedId: null,
      arrived: false,
      waitingForPlayer: false,
      promptedAtGate: true,
    });
  },
}));
