import { Brain, ChalkboardTeacher, CheckCircle, Circle, Eye, Heart, Star } from "@phosphor-icons/react";
import { Component, lazy, Suspense, useEffect, type ReactNode } from "react";
import { GameShell, cue, unlock } from "../minigames/Kit";
import { useExperience } from "../store/useExperience";
import { average, skillCount, skillDone, skillIds, starsFor, type Meters } from "./game";
import { skills, type Quality } from "./scenarios";
import { useTeaching } from "./useTeaching";
import "./teaching.css";

const Classroom = lazy(() => import("./Classroom"));
const verdict: Record<Quality, string> = {
  tepat: "Langkah yang tepat!",
  cukup: "Cukup baik, bisa lebih kuat",
  kurang: "Coba pendekatan lain",
};
const meterList = [
  ["fokus", "Fokus", Eye],
  ["paham", "Paham", Brain],
  ["nyaman", "Nyaman", Heart],
] as const;

// Permainan tetap bisa diselesaikan lewat teks jika kelas 3D gagal dimuat.
class RoomBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function MetersView({ meters }: { meters: Meters }) {
  return (
    <div className="teach-meters">
      {meterList.map(([key, label, Icon]) => (
        <label key={key}>
          <Icon weight="fill" aria-hidden="true" />
          <span>{label}</span>
          <progress max={100} value={meters[key]} aria-label={label} />
        </label>
      ))}
    </div>
  );
}

function Choices() {
  const { session, choose } = useTeaching();
  const round = session.rounds[session.index];
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const index = ["1", "2", "3"].indexOf(e.key);
      if (index < 0 || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      unlock();
      choose(index);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [choose]);
  return (
    <>
      <small>Situasi {session.index + 1} dari {session.rounds.length}</small>
      <h2>{round.scenario.title}</h2>
      <p>{round.scenario.story}</p>
      <div className="teach-choices">
        {round.choices.map((choice, i) => (
          <button key={choice.text} onClick={() => { unlock(); choose(i); }}>
            <kbd>{i + 1}</kbd>
            <span>{choice.text}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function Stars({ count }: { count: number }) {
  return (
    <strong className="mg-stamp teach-stars" aria-label={count + " dari 3 bintang"}>
      {[1, 2, 3].map((n) => <Star key={n} weight={n <= count ? "fill" : "regular"} aria-hidden="true" />)}
    </strong>
  );
}

export function TeachingOverlay() {
  const { session: s, records, storageFailed, start, begin, next, close } = useTeaching();
  const active = s.phase !== "idle";
  const last = s.answers.at(-1);
  const blocked = useExperience(
    (v) => !v.started || !!(v.activeLocationId || v.mapOpen || v.helpOpen || v.completionOpen),
  );
  useEffect(() => {
    if (active && blocked) close();
  }, [active, blocked, close]);
  useEffect(() => {
    if (s.phase === "feedback" && last)
      cue(last.choice.quality === "tepat" ? "net" : last.choice.quality === "cukup" ? "reel" : "miss");
    if (s.phase === "summary") cue("win");
  }, [s.phase, last]);
  if (!active || blocked) return null;
  const primary = () => {
    unlock();
    if (s.phase === "intro") begin();
    else if (s.phase === "feedback") next();
    else if (s.phase === "summary") start();
  };
  const stars = starsFor(s.meters);
  return (
    <>
      <div className="teach-room" aria-hidden="true">
        <RoomBoundary>
          <Suspense fallback={<span>Menyiapkan kelas…</span>}><Classroom /></Suspense>
        </RoomBoundary>
      </div>
      <GameShell
        name="Guru Sehari"
        kind="teach"
        stats={<MetersView meters={s.meters} />}
        exit={close}
        tick={() => {}}
        keyAction={(code, down) => { if (down && code === "Space") primary(); }}
        interrupt={() => {}}
        wide
      >
        {s.phase === "intro" && (
          <>
            <h2><ChalkboardTeacher weight="duotone" aria-hidden="true" /> Hari pertamamu mengajar</h2>
            <p>
              Hadapi {s.rounds.length} situasi kelas Informatika. Pilih tindakanmu, lalu amati
              reaksi siswa. Jaga kelas tetap fokus, paham, dan nyaman.
            </p>
            <p>Keterampilan mengajar dikuasai: <b>{skillCount(records.mastered)}/{skillIds.length}</b></p>
            <button className="mg-primary" onClick={primary}>Masuk kelas</button>
          </>
        )}
        {s.phase === "choosing" && <Choices key={s.index} />}
        {s.phase === "feedback" && last && (
          <>
            <small>Keterampilan: {skills[last.scenario.skill]}</small>
            <h2 className={"teach-" + last.choice.quality}>{verdict[last.choice.quality]}</h2>
            <p><b>{last.choice.reaction}</b></p>
            <p>{last.choice.why}</p>
            <button className="mg-primary" onClick={primary}>
              {s.index === s.rounds.length - 1 ? "Lihat hasil" : "Situasi berikutnya"}
            </button>
          </>
        )}
        {s.phase === "summary" && (
          <>
            <Stars count={stars} />
            <h2>{stars === 3 ? "Kelas yang hidup!" : stars === 2 ? "Kelas berjalan baik" : "Terus berlatih, Bu/Pak Guru"}</h2>
            <p>Suasana kelas akhir {average(s.meters)}/100 · {s.answers.filter((a) => a.choice.quality === "tepat").length} dari {s.answers.length} langkah tepat</p>
            <button className="mg-primary" onClick={primary}>Mengajar lagi</button>
            <button onClick={close}>Kembali menjelajah</button>
            <h3>Keterampilan dikuasai {skillCount(records.mastered)}/{skillIds.length}</h3>
            <ul className="teach-skills">
              {skillIds.map((id) => {
                const done = skillDone(id, records.mastered);
                return (
                  <li key={id} className={done ? "done" : ""}>
                    {done ? <CheckCircle weight="fill" aria-hidden="true" /> : <Circle aria-hidden="true" />}
                    {skills[id]}
                    <span className="sr-only">{done ? ", dikuasai" : ", belum dikuasai"}</span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {storageFailed && <small>Kemajuan hanya tersedia selama sesi ini.</small>}
      </GameShell>
    </>
  );
}
