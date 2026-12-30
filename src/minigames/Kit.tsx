import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Pause,
  X,
  Play,
  SpeakerHigh,
  SpeakerSlash,
} from "@phosphor-icons/react";
import { useExperience } from "../store/useExperience";
import { freeze, resume, resetTime, gameNow } from "./time";
import "./games.css";

let audio: AudioContext | undefined;
export function unlock() {
  if (!useExperience.getState().soundEnabled || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    void audio.resume().catch(() => {});
  } catch {
    /* optional */
  }
}
export function cue(
  kind:
    | "net"
    | "rim"
    | "kick"
    | "bite"
    | "win"
    | "miss"
    | "water"
    | "reel"
    | "whistle" | "shutter",
) {
  if (
    !audio ||
    audio.state !== "running" ||
    !useExperience.getState().soundEnabled
  )
    return;
  const ac = audio;
  const notes = {
    net: [740, 988],
    rim: [446, 663, 312],
    kick: [143], shutter:[420,110],
    bite: [880, 1150],
    win: [523, 659, 784, 1047],
    miss: [300, 196],
    water: [500, 790, 460],
    reel: [360, 430],
    whistle: [1510, 1790],
  }[kind];
  notes.forEach((f, i) => {
    const osc = ac.createOscillator(),
      vol = ac.createGain(),
      time = ac.currentTime + i * (kind === "win" ? 0.095 : 0.048);
    osc.type = kind === "rim" || kind === "reel" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(f, time);
    osc.frequency.exponentialRampToValueAtTime(
      kind === "kick" ? 45 : kind === "water" ? f * 1.7 : f * 0.98,
      time + 0.12,
    );
    vol.gain.setValueAtTime(0.0001, time);
    vol.gain.exponentialRampToValueAtTime(0.065, time + 0.007);
    vol.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);
    osc.connect(vol).connect(ac.destination);
    osc.start(time);
    osc.stop(time + 0.25);
  });
}
export function Hold({
  start,
  finish,
  cancel,
  children,
}: {
  start: () => void;
  finish: () => void;
  cancel: () => void;
  children: ReactNode;
}) {
  const id = useRef<number | null>(null);
  return (
    <button
      className="mg-primary"
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0 || id.current !== null) return;
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        start();
      }}
      onPointerUp={(e) => {
        if (id.current !== e.pointerId) return;
        id.current = null;
        const r = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          cancel();
        else finish();
      }}
      onLostPointerCapture={() => {
        if (id.current !== null) {
          id.current = null;
          cancel();
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        if (e.detail === 0) {
          start();
        }
      }}
    >
      {children}
    </button>
  );
}

type Props = {
  name: string;
  kind: string;
  stats: ReactNode;
  children: ReactNode;
  exit: () => void;
  tick: (now: number) => void;
  keyAction: (code: string, down: boolean) => void;
  interrupt: () => void;
  wide?: boolean;
};
export function GameShell(props: Props) {
  const current = useRef(props);
  current.current = props;
  const panel = useRef<HTMLElement>(null);
  const [paused, setPaused] = useState(false);
  const stopped = useRef(false);
  const sound = useExperience((s) => s.soundEnabled);
  function pause() {
    if (stopped.current) return;
    stopped.current = true;
    freeze();
    current.current.interrupt();
    setPaused(true);
  }
  function play() {
    resume();
    stopped.current = false;
    setPaused(false);
    panel.current?.focus();
    unlock();
  }
  useEffect(() => {
    const prior = document.activeElement;
    panel.current?.focus();
    useExperience.getState().setMoveInput({ x: 0, z: 0 });
    const hidden = () => {
      if (document.hidden) pause();
    };
    function keys(e: KeyboardEvent) {
      const down = e.type === "keydown";
      if (e.code === "Escape") {
        if (down && !e.repeat) current.current.exit();
        return;
      }
      if (
        stopped.current ||
        !["Space", "ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].includes(
          e.code,
        )
      )
        return;
      if (
        e.code === "Space" &&
        e.target instanceof HTMLButtonElement &&
        !e.target.classList.contains("mg-primary")
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) current.current.keyAction(e.code, down);
    }
    let frame = 0;
    function update() {
      if (!stopped.current) current.current.tick(gameNow());
      frame = requestAnimationFrame(update);
    }
    frame = requestAnimationFrame(update);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("keydown", keys, true);
    window.addEventListener("keyup", keys, true);
    return () => {
      resetTime();
      cancelAnimationFrame(frame);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("keydown", keys, true);
      window.removeEventListener("keyup", keys, true);
      if (prior instanceof HTMLElement && prior.isConnected)
        prior.focus({ preventScroll: true });
    };
  }, []);
  return (
    <section
      className={"mg " + props.kind + "-game"}
      ref={panel}
      tabIndex={-1}
      aria-label={props.name}
      onPointerDown={unlock}
    >
      <div className="mg-score">
        <b>{props.name}</b>
        {props.stats}
      </div>
      <div className="mg-tools">
        <button
          aria-label={sound ? "Matikan suara" : "Aktifkan suara"}
          onClick={() => {
            useExperience.getState().toggleSound();
            unlock();
          }}
        >
          {sound ? <SpeakerHigh /> : <SpeakerSlash />}
        </button>
        {!paused && (
          <button aria-label="Jeda" onClick={pause}>
            <Pause weight="fill" />
          </button>
        )}
        <button aria-label="Kembali menjelajah" onClick={props.exit}>
          <X />
        </button>
      </div>
      <div
        className={"mg-card" + (props.wide || paused ? " mg-wide" : "")}
        aria-live="polite"
      >
        {paused ? (
          <>
            <h2>Permainan dijeda</h2>
            <button autoFocus className="mg-primary" onClick={play}>
              <Play weight="fill" /> Lanjutkan
            </button>
            <button onClick={props.exit}>Kembali menjelajah</button>
          </>
        ) : (
          props.children
        )}
      </div>
    </section>
  );
}
