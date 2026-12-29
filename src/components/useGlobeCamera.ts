import { FollowCamera } from "./followCamera";
import { useFishing } from "../fishing/useFishing";
import { useSports } from "../sports/useSports";
import { useEffect, useRef } from "react";
import { Quaternion, Vector3 } from "three";
import { useExperience } from "../store/useExperience";

export function useGlobeCamera(canvas: HTMLCanvasElement | undefined) {
  const view = useRef({
    follow: new FollowCamera(),
    dragging: false,
    rotation: new Quaternion(),
    zoom: 1,
    active: false,
  });
  useEffect(() => {
    if (!canvas) return;
    const points = new Map<number, Vector3>();
    const enabled = () => useExperience.getState().cameraMode === "overview";
    const canOrbit = () => {
      const s = useExperience.getState();
      return (
        s.started &&
        s.cameraMode === "follow" &&
        !s.mapOpen &&
        !s.helpOpen &&
        !s.activeLocationId &&
        !s.completionOpen &&
        useFishing.getState().session.phase === "idle" &&
        useSports.getState().session.phase === "idle"
      );
    };
    let orbitPointer: number | undefined;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (!enabled()) {
        if (!canOrbit() || orbitPointer !== undefined) return;
        orbitPointer = e.pointerId;
        view.current.dragging = true;
      }
      canvas.setPointerCapture(e.pointerId);
      points.set(e.pointerId, new Vector3(e.clientX, e.clientY, 0));
    };
    const up = (e: PointerEvent) => {
      if (orbitPointer === e.pointerId) {
        orbitPointer = undefined;
        view.current.dragging = false;
      }
      points.delete(e.pointerId);
    };
    const zoom = (factor: number) => {
      view.current.zoom = Math.max(
        0.42,
        Math.min(1.45, view.current.zoom * factor),
      );
    };
    const move = (e: PointerEvent) => {
      const old = points.get(e.pointerId);
      if (!old) return;
      if (orbitPointer === e.pointerId) {
        if (canOrbit())
          view.current.follow.drag(
            (e.clientX - old.x) / Math.max(canvas.clientWidth, 1),
            (e.clientY - old.y) / Math.max(canvas.clientHeight, 1),
          );
        old.set(e.clientX, e.clientY, 0);
        return;
      }
      if (!enabled()) return;
      const next = new Vector3(e.clientX, e.clientY, 0);
      const other = [...points.values()].find((p) => p !== old);
      if (other)
        zoom(
          Math.max(1, old.distanceTo(other)) /
            Math.max(1, next.distanceTo(other)),
        );
      else {
        const scale = 3 / Math.min(canvas.clientWidth, canvas.clientHeight);
        const delta = next.clone().sub(old);
        const axis = new Vector3(delta.y, -delta.x, 0).normalize();
        view.current.rotation
          .multiply(
            new Quaternion().setFromAxisAngle(axis, delta.length() * scale),
          )
          .normalize();
      }
      old.copy(next);
    };
    const wheel = (e: WheelEvent) => {
      if (enabled()) {
        e.preventDefault();
        zoom(Math.exp(e.deltaY * 0.001));
      }
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("lostpointercapture", up);
    canvas.addEventListener("wheel", wheel, { passive: false });
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
      canvas.removeEventListener("wheel", wheel);
    };
  }, [canvas]);
  return view;
}
