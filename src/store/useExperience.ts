import { benchmark } from "../data/visualMode";
import { useFishing } from "../fishing/useFishing";
import { useSports } from "../sports/useSports";
import { teachingActive, useTeaching } from "../teaching/useTeaching";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { locations } from "../data/locations";
import {
  DEFAULT_TIME_OF_DAY,
  currentLocalHour,
  normalizeHour,
} from "../components/dayCycle";
import type { CameraMode, GraphicsQuality } from "../types";

interface MoveInput {
  x: number;
  z: number;
}

interface ExperienceState {
  started: boolean;
  flying: boolean;
  launch: () => void;
  activeLocationId: string | null;
  nearbyLocationId: string | null;
  visitedLocationIds: string[];
  mapOpen: boolean;
  mapView: "map" | "passport";
  mapTarget: string | null;
  destination: string | null;
  navigateTo: (id: string | null) => void;
  discovery: boolean;
  openPassport: () => void;
  boardOpen: boolean;
  boardNear: boolean;
  helpOpen: boolean;
  completionOpen: boolean;
  soundEnabled: boolean;
  quality: GraphicsQuality;
  cameraMode: CameraMode;
  cameraHeight: number;
  timeOfDay: number;
  moveInput: MoveInput;
  assetsLoaded: boolean;
  setAssetsLoaded: (loaded: boolean) => void;
  start: () => void;
  setNearbyLocation: (id: string | null) => void;
  openLocation: (id: string) => void;
  closeLocation: () => void;
  setMapOpen: (open: boolean, target?: string) => void;
  setHelpOpen: (open: boolean) => void;
  setCompletionOpen: (open: boolean) => void;
  toggleSound: () => void;
  toggleQuality: () => void;
  toggleCamera: () => void;
  setCameraHeight: (height: number) => void;
  setTimeOfDay: (hour: number) => void;
  setMoveInput: (input: MoveInput) => void;
  resetProgress: () => void;
}

export const campusPreview = typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).get("view") === "kampus1";
function initialTimeOfDay(): number {
  if (typeof window !== "undefined") {
    const raw = new URLSearchParams(window.location.search).get("jam");
    if (raw !== null && raw.trim() !== "" && Number.isFinite(Number(raw))) {
      return normalizeHour(Number(raw));
    }
  }
  return benchmark ? DEFAULT_TIME_OF_DAY : currentLocalHour();
}
export const useExperience = create<ExperienceState>()(
  persist(
    (set, get) => ({
      started: campusPreview,
      flying: false,
      launch: () => {
        if (get().assetsLoaded && !get().started && !get().flying)
          set({ flying: true, helpOpen: false });
      },
      activeLocationId: null,
      nearbyLocationId: null,
      visitedLocationIds: [],
      mapOpen: false,
      mapView: "map",
      mapTarget: null,
      destination: null,
      navigateTo: (id) => set({destination:id, mapTarget:null, mapOpen:false, cameraMode:"follow"}),
      discovery: false,
      openPassport: () => set({ mapOpen: true, mapView: "passport", mapTarget: null }),
      boardOpen: false, boardNear: false,
      helpOpen: false,
      completionOpen: false,
      soundEnabled: false,
      quality: "detail",
      cameraMode: campusPreview?"overview":"follow",
      cameraHeight: 18,
      timeOfDay: initialTimeOfDay(),
      moveInput: { x: 0, z: 0 },
      assetsLoaded: false,
      setAssetsLoaded: (loaded) => set({ assetsLoaded: loaded }),
      start: () => {
        if (get().assetsLoaded) set({ started: true, flying: false, helpOpen: false });
      },
      setNearbyLocation: (id) => {
        if (get().nearbyLocationId !== id) set({ nearbyLocationId: id });
      },
      openLocation: (id) => {
        if (useFishing.getState().session.phase !== "idle" || useSports.getState().session.phase !== "idle" || teachingActive()) return;
        if (get().activeLocationId === id || get().mapOpen || !locations.some(l => l.id === id)) return;
        const visited = get().visitedLocationIds;
        set({
          activeLocationId: id, discovery: !visited.includes(id),
          mapOpen: false,
          visitedLocationIds: visited.includes(id) ? visited : [...visited, id],
        });
      },
      closeLocation: () => {
        const complete = get().visitedLocationIds.length === locations.length;
        set({ activeLocationId: null, completionOpen: complete && get().discovery, discovery: false });
      },
      setMapOpen: (open, target) => { if (open) { useFishing.getState().close(); useSports.getState().close(); useTeaching.getState().close(); } set({ mapOpen: open, mapView: "map", mapTarget: target ?? get().destination, helpOpen: false }); },
      setHelpOpen: (open) => { if (open) { useFishing.getState().close(); useSports.getState().close(); useTeaching.getState().close(); } set({ helpOpen: open, mapOpen: false }); },
      setCompletionOpen: (open) => set({ completionOpen: open }),
      toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
      toggleQuality: () =>
        set((state) => ({ quality: state.quality === "detail" ? "light" : "detail" })),
      toggleCamera: () =>
        set((state) => ({ cameraMode: state.cameraMode === "follow" ? "overview" : "follow" })),
      setCameraHeight: (height) => set({ cameraHeight: Math.min(30, Math.max(12, height)) }),
      setTimeOfDay: (hour) => set({ timeOfDay: normalizeHour(hour) }),
      setMoveInput: (input) => set({ moveInput: input }),
      resetProgress: () => set({ visitedLocationIds: [], completionOpen: false, destination:null }),
    }),
    {
      name: benchmark ? "jelajah-pti-visual-test" : "jelajah-pti-ums-progress-v2",
      partialize: (state) => ({
        visitedLocationIds: state.visitedLocationIds,
        soundEnabled: state.soundEnabled,
        quality: state.quality,
        cameraHeight: state.cameraHeight,
      }),
    },
  ),
);
