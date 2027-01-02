import {useAvatar} from "../avatar/profile";
import { create } from "zustand";
import { useExperience } from "../store/useExperience";
import { useFishing } from "../fishing/useFishing";
import { useSports } from "../sports/useSports";
import { teachingActive } from "../teaching/useTeaching";
import { access, type Album, type Photo } from "./album";
import { staticSubjects } from "./missions";
import { Vector3, type Matrix4 } from "three";
export type SelfiePose = "wave" | "cheer" | "relax";

export const SELFIE_POSES: readonly { id: SelfiePose; label: string }[] = [
  { id: "wave", label: "Dadah" },
  { id: "cheer", label: "Hore" },
  { id: "relax", label: "Santai" },
];

export const lens = {
  yaw: 0,
  pitch: 0,
  zoom: 1,
  alignInit: false,
  points: staticSubjects(),
  fresh: new Set<string>(),
  request: false,
  version: 0,
};
export const usePhoto = create(() => ({
  mystery: (() => {
    try { return localStorage.getItem("pti-night-seen") === "1"; }
    catch { return false; }
  })(),
  mode: "off" as "off" | "aim" | "album" | "preview",
  album: { done: [], images: {} } as Album,
  ready: false,
  storageError: false,
  zoom: 1,
  selfie: false,
  pose: "wave" as SelfiePose,
  paused: false,
  busy: false,
  hint: "Arahkan kamera ke subjek",
  hits: [] as string[],
  shot: null as Photo | null,
  grid: false,
  assist: true,
  wear: true,
}));
export const setPhoto = usePhoto.setState;
export function toggleSelfie() {
  const s = usePhoto.getState();
  if (s.mode !== "aim" || s.busy || s.paused) return;
  const next = !s.selfie;
  lens.zoom = 1;
  lens.pitch = next ? 0.14 : 0;
  lens.alignInit = true;
  setPhoto({
    selfie: next,
    zoom: 1,
    hits: [],
    hint: next ? "Atur sudut selfie · Ketuk rana" : "Arahkan kamera ke subjek",
  });
}
export function cycleSelfiePose() {
  const s = usePhoto.getState();
  const idx = SELFIE_POSES.findIndex((p) => p.id === s.pose);
  const next = SELFIE_POSES[(idx + 1) % SELFIE_POSES.length].id;
  setPhoto({ pose: next });
}
export function openLens() {
  const s = useExperience.getState();
  if (
    !s.started ||
    s.flying ||
    s.mapOpen ||
    s.helpOpen || s.boardOpen || useAvatar.getState().editing ||
    s.activeLocationId ||
    s.completionOpen ||
    s.cameraMode !== "follow" ||
    useFishing.getState().session.phase !== "idle" ||
    useSports.getState().session.phase !== "idle" ||
    teachingActive() ||
    usePhoto.getState().mode !== "off"
  )
    return;
  s.setMoveInput({ x: 0, z: 0 });
  lens.version++;
  lens.request = false;
  lens.zoom = 1;
  lens.pitch = 0;
  lens.alignInit = true;
  setPhoto({
    zoom: 1,
    selfie: false,
    mode: "aim",
    paused: false,
    hits: [],
    hint: "Arahkan kamera ke subjek",
    shot: null,
  });
}
export function leave() {
  lens.version++;
  lens.request = false;
  lens.alignInit = false;
  setPhoto({ mode: "off", selfie: false, paused: false, busy: false, shot: null, hits: [] });
}
export function track(
  id: string,
  m: Matrix4,
  y: number,
  height: number,
  active = true,
  x = 0,
  z = 0,
) {
  if (usePhoto.getState().mode !== "aim") return;
  lens.fresh.add(id);
  const entry = lens.points.get(id);
  if (entry) {
    entry.p.set(x, y, z).applyMatrix4(m);
    entry.active = active;
  } else
    lens.points.set(id, {
      p: new Vector3(x, y, z).applyMatrix4(m),
      height,
      active,
      dynamic: true,
    });
}
let init: Promise<void> | undefined;
export function loadAlbum() {
  return (init ??= access().then(
    (album) => setPhoto({ album, ready: true }),
    () => setPhoto({ ready: true, storageError: true }),
  ));
}
export async function persist(album: Album) {
  if (usePhoto.getState().busy || !usePhoto.getState().ready) return;
  setPhoto({ busy: true });
  try {
    await access(album);
    setPhoto({ album, storageError: false });
  } catch {
    setPhoto({ album, storageError: true });
  } finally {
    setPhoto({ busy: false });
  }
}
