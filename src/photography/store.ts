import {useAvatar} from "../avatar/profile";
import { create } from "zustand";
import { useExperience } from "../store/useExperience";
import { useFishing } from "../fishing/useFishing";
import { useSports } from "../sports/useSports";
import { teachingActive } from "../teaching/useTeaching";
import { access, type Album, type Photo } from "./album";
import { staticSubjects } from "./missions";
import { Vector3, type Matrix4 } from "three";
export const lens = {
  yaw: 0,
  pitch: 0,
  zoom: 1,
  points: staticSubjects(),
  fresh: new Set<string>(),
  request: false,
  version: 0,
};
export const usePhoto = create(() => ({
  mode: "off" as "off" | "aim" | "album" | "preview",
  album: { done: [], images: {} } as Album,
  ready: false,
  storageError: false,
  zoom: 1,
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
  setPhoto({
    zoom: 1,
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
  setPhoto({ mode: "off", paused: false, busy: false, shot: null, hits: [] });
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
