import { useEffect } from "react";
import { FastForward, Robot, Sparkle, X } from "@phosphor-icons/react";
import { useExperience } from "../store/useExperience";
import { TOUR_STOPS, currentTourStop, useTour } from "./store";
import "./tour.css";

export function TourUI() {
  const started = useExperience((s) => s.started);
  const completionOpen = useExperience((s) => s.completionOpen);
  const phase = useTour((s) => s.phase);
  const stopIndex = useTour((s) => s.stopIndex);
  const arrived = useTour((s) => s.arrived);
  const { skipStop, stopTour } = useTour.getState();

  // Auto-transition from RoboPTI's intro speech bubble into guiding after 5s
  useEffect(() => {
    if (phase !== "intro") return;
    const timer = window.setTimeout(() => {
      useTour.getState().beginGuiding();
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // Brief friendly pause (~2.5s) after closing a location modal before flying to the next stop
  useEffect(() => {
    if (phase !== "celebrating") return;
    const timer = window.setTimeout(() => {
      useTour.getState().resumeAfterCelebrate();
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (!started) return null;

  const stop = currentTourStop(stopIndex);

  return (
    <>
      {(phase === "summoning" ||
        phase === "guiding" ||
        phase === "intro" ||
        phase === "celebrating") &&
        stop && (
          <div className="tour-dock" role="status">
            <span className="tour-dock-dot" aria-hidden="true">
              <Robot weight="fill" size={16} />
            </span>
            <div className="tour-dock-info">
              <span className="tour-dock-meta">
                {phase === "summoning"
                  ? "Memanggil RoboPTI"
                  : `Tur ${stopIndex + 1}/${TOUR_STOPS.length}${arrived ? " · Sampai" : ""}`}
              </span>
              <strong>
                {phase === "summoning"
                  ? "Sedang menghampirimu..."
                  : stop.mapLabel}
              </strong>
            </div>
            <div className="tour-dock-actions">
              {phase !== "summoning" && (
                <button
                  type="button"
                  className="tour-dock-btn"
                  onClick={skipStop}
                  title="Lewati ke lokasi berikutnya"
                >
                  <FastForward weight="bold" size={14} />
                  <span>Lewati</span>
                </button>
              )}
              <button
                type="button"
                className="tour-dock-btn tour-dock-stop"
                onClick={stopTour}
                title="Berhenti tur dan eksplorasi bebas"
              >
                <X weight="bold" size={14} />
                <span>Berhenti</span>
              </button>
            </div>
          </div>
        )}

      {phase === "done" && !completionOpen && (
        <div className="tour-backdrop" role="dialog" aria-modal="true">
          <div className="tour-card">
            <div className="tour-badge">
              <Sparkle weight="fill" size={18} />
              <span>Tur Kampus Selesai!</span>
            </div>
            <h2>Keren, kamu sudah keliling bersama RoboPTI!</h2>
            <p>
              Semua lokasi utama tur sudah kita kunjungi. Sekarang kamu bebas
              menjelajahi sudut kampus UMS lainnya, Kota Solo, atau main mini
              game!
            </p>
            <div className="tour-actions">
              <button
                type="button"
                className="tour-btn tour-btn-primary"
                onClick={stopTour}
              >
                Lanjut Eksplorasi Bebas
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
