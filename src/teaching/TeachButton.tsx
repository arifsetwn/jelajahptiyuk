import { useEffect } from "react";
import { unlock } from "../minigames/Kit";
import { useExperience } from "../store/useExperience";
import { useTeaching } from "./useTeaching";

/** Hanya dipasang saat ajakan Gedung B terlihat, jadi tombol G tidak aktif di tempat lain. */
export function TeachButton() {
  function enter() {
    unlock();
    useExperience.getState().setMoveInput({ x: 0, z: 0 });
    useTeaching.getState().start();
  }
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.code !== "KeyG" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      enter();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
  return <button type="button" className="teach-enter" onClick={enter}>Jadi guru <kbd>G</kbd></button>;
}
