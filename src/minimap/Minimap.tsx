import {areas} from "../photography/missions";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, MapTrifold, X, CaretUp } from "@phosphor-icons/react";
import { useExperience } from "../store/useExperience";
import { getLocation } from "../data/locations";
import { renderer } from "./render";
import "./minimap.css";

export function Minimap({ hidden }: { hidden: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    compass = useRef<HTMLSpanElement>(null),
    distance = useRef<HTMLElement>(null);
  const [collapsed, collapse] = useState(false),
    [locked, lock] = useState(false),
    [zoom, setZoom] = useState(1);
  const target = useExperience((s) => s.destination),
    visited = useExperience((s) => s.visitedLocationIds);
  const nearby = useExperience((s) => s.nearbyLocationId);
  const blocked = useExperience(
    (s) =>
      !!(s.mapOpen || s.activeLocationId || s.helpOpen || s.completionOpen),
  );
  const [arrival, setArrival] = useState("");
  const radius = [42, 28, 18, 12][zoom];
  const open = () => useExperience.getState().setMapOpen(true);
  useEffect(() => {
    if (target && nearby === target && !hidden) {
      setArrival(getLocation(target)?.mapLabel ?? "");
      useExperience.getState().navigateTo(null);
    }
  }, [nearby, target, hidden]);
  useEffect(() => {
    if (!arrival) return;
    const timer = setTimeout(() => setArrival(""), 3000);
    return () => clearTimeout(timer);
  }, [arrival]);
  useEffect(() => {
    const el = canvas.current;
    if (!el || blocked || hidden || collapsed) return;
    let draw = renderer(el, radius, locked, visited, target);
    function frame() {
      if (document.hidden) return;
      const { turn, distance: d } = draw();
      if (compass.current)
        compass.current.style.transform = "rotate(" + -turn + "rad)";
      if (distance.current && distance.current.textContent !== d + " m")
        distance.current.textContent = d + " m";
    }
    frame();
    const timer = setInterval(
      frame,
      Math.round(1000 / (window.innerWidth < 768 ? 15 : 20)),
    );
    const observer = new ResizeObserver(() => {
      draw = renderer(el, radius, locked, visited, target);
      frame();
    });
    observer.observe(el);
    return () => {
      clearInterval(timer);
      observer.disconnect();
    };
  }, [hidden, blocked, collapsed, radius, locked, visited, target]);
  if (hidden || blocked) return null;
  return (
    <aside className="mini" aria-label="Minimap">
      {collapsed ? (
        <button aria-label="Tampilkan minimap" onClick={() => collapse(false)}>
          <MapTrifold />
        </button>
      ) : (
        <>
          <button
            className="mini-disc"
            aria-label="Buka peta lengkap dan pilih tujuan"
            onClick={open}
          >
            <canvas ref={canvas} aria-hidden="true" />
          </button>
          <button
            className="mini-north"
            aria-label="Kunci utara di atas"
            title={locked ? "Ikuti kamera" : "Kunci utara di atas"}
            aria-pressed={locked}
            onClick={() => lock(!locked)}
          >
            <span ref={compass}>N</span>
          </button>
          <button
            className="mini-hide"
            aria-label="Kecilkan minimap"
            onClick={() => collapse(true)}
          >
            <CaretUp />
          </button>
          <div className="mini-controls">
            <button
              aria-label="Perkecil peta"
              disabled={zoom === 0}
              onClick={() => setZoom(zoom - 1)}
            >
              <Minus />
            </button>
            <small title="Radius minimap">{radius} m</small>
            <button
              aria-label="Perbesar peta"
              disabled={zoom === 3}
              onClick={() => setZoom(zoom + 1)}
            >
              <Plus />
            </button>
          </div>
          {target && (
            <div className="mini-route">
              <button onClick={open}>
                {areas.find(a=>a.id===target)?.name??getLocation(target)?.mapLabel}
                <b ref={distance} />
              </button>
              <button
                aria-label="Batalkan navigasi"
                onClick={() => useExperience.getState().navigateTo(null)}
              >
                <X />
              </button>
            </div>
          )}
        </>
      )}
      <div role="status">
        {arrival && !target && <small>Tiba di {arrival}</small>}
      </div>
    </aside>
  );
}
