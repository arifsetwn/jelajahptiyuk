import { useEffect, useState, useRef } from "react";
import { Fish, Medal } from "@phosphor-icons/react";
import { GameShell, Hold, unlock, cue } from "../minigames/Kit";
import { useExperience } from "../store/useExperience";
import { useSports } from "../sports/useSports";
import { FISH, indicatorAt, reelProgress } from "./game";
import { useFishing, reel } from "./useFishing";

export function Album() {
  const collection = useFishing((s) => s.collection);
  return (
    <ul className="mg-list">
      {FISH.map((f) => (
        <li key={f.id}>
          <b>
            <svg
              width="34"
              height="20"
              viewBox="0 0 40 24"
              aria-hidden="true"
              style={{ verticalAlign: "middle", marginRight: 5 }}
              fill={collection[f.id] ? f.color : "#687994"}
            >
              <ellipse
                cx="23"
                cy="12"
                rx={f.id === "lele" ? 16 : 14}
                ry={
                  f.id === "gurame"
                    ? 11
                    : f.id === "lele"
                      ? 5
                      : f.id === "nila"
                        ? 9
                        : 7
                }
              />
              <path
                d={
                  f.id === "patin" ? "M13 12L0 1 4 12 0 23Z" : "M14 12L2 5V19Z"
                }
              />
              <circle cx="31" cy="11" r="1.6" fill="#17283d" />
              {f.id === "lele" && (
                <path stroke="#687994" d="M35 14l4 6M33 14l2 7" />
              )}
            </svg>
            {f.name}
          </b>
          <span>
            {collection[f.id]
              ? collection[f.id].count +
                " ekor · " +
                collection[f.id].bestCm +
                " cm"
              : "Belum ditemukan"}
          </span>
        </li>
      ))}
    </ul>
  );
}
export function FishingOverlay() {
  const game = useFishing(),
    s = game.session,
    phase = s.phase;
  const busy = useSports((v) => !!v.nearby || v.session.phase !== "idle");
  const blocked = useExperience(
    (v) =>
      !v.started ||
      !!(v.activeLocationId || v.mapOpen || v.helpOpen || v.completionOpen),
  );
  const [album, setAlbum] = useState(false),
    [easy, setEasy] = useState(false),
    [tap, setTap] = useState(false);
  const marker = useRef<HTMLElement>(null),
    progress = useRef<HTMLProgressElement>(null),
    hint = useRef<HTMLParagraphElement>(null),
    last = useRef(0);
  const count = Object.keys(game.collection).length,
    fish = FISH.find((f) => f.id === s.fishId);
  useEffect(() => {
    if (blocked) game.close();
  }, [blocked]);
  useEffect(() => {
    if (phase === "idle") setAlbum(false);
    if (phase === "timing") cue("bite");
    if (phase === "result") cue(s.result?.caught ? "win" : "miss");
  }, [phase]);
  if (blocked) return null;
  if (phase === "idle")
    return game.nearby && !busy ? (
      <div className="nearby-prompt fishing-prompt">
        <span>
          <Fish /> Danau UMS · {count}/5
        </span>
        <button onClick={game.start}>
          Mancing <kbd>E</kbd>
        </button>
      </div>
    ) : null;
  function tick(now: number) {
    game.tick(now);
    if (marker.current)
      marker.current.style.left =
        (phase === "timing" ? indicatorAt(now - s.biteAt!) : reel.tension) *
          100 +
        "%";
    if (progress.current && phase === "reeling") {
      progress.current.value = s.manual
        ? reel.progress
        : reelProgress(now - s.reelStartedAt!);
      if (hint.current && s.manual) {
        const text =
          reel.tension > 0.76
            ? "Kendurkan!"
            : reel.tension < 0.15
              ? "Senar kendur, gulung!"
              : reel.held
                ? "Menggulung…"
                : "Tahan untuk menggulung";
        if (hint.current.textContent !== text) hint.current.textContent = text;
        if (reel.held && now - last.current > 540) {
          last.current = now;
          cue("reel");
        }
      }
    }
  }
  const cast = () => {
    unlock();
    game.ready();
    game.cast(undefined, !easy);
    cue("water");
  };
  const grip = (held: boolean) => {
    game.tick();
    reel.held = held;
  };
  const toggle = () => grip(!reel.held);
  function keys(code: string, down: boolean) {
    if (code !== "Space" || album) return;
    const state = useFishing.getState().session;
    if (state.phase === "reeling" && state.manual) {
      if (!tap) grip(down);
      else if (down) toggle();
      return;
    }
    if (!down) return;
    if (state.phase === "ready" || state.phase === "result") cast();
    if (state.phase === "timing") game.pull();
  }
  const track = (width: number) => (
    <div className="mg-track">
      <span
        style={{ left: (1 - width) * 50 + "%", width: width * 100 + "%" }}
      />
      <i ref={marker} />
    </div>
  );
  return (
    <GameShell
      kind="fishing"
      name="Danau UMS"
      stats={<strong>{count}/5 ikan</strong>}
      exit={game.close}
      tick={tick}
      keyAction={keys}
      interrupt={() => {
        reel.held = false;
      }}
      wide={album}
    >
      {album ? (
        <>
          <h2>Koleksi ikan</h2>
          <Album />
          <button onClick={() => setAlbum(false)}>Kembali</button>
        </>
      ) : (
        <>
          {phase === "ready" && (
            <>
              <h2>Mancing di dermaga</h2>
              <p>
                {easy
                  ? "Tarik di zona bergaris. Ikan digulung otomatis."
                  : "Saat pelampung tenggelam, tarik lalu jaga tegangan senar."}
              </p>
              <div className="mg-row">
                <button aria-pressed={!easy} onClick={() => setEasy(false)}>
                  Manual
                </button>
                <button aria-pressed={easy} onClick={() => setEasy(true)}>
                  Santai
                </button>
              </div>
              <button className="mg-primary" onClick={cast}>
                Lempar umpan
              </button>
            </>
          )}
          {phase === "waiting" && <p>Perhatikan pelampung…</p>}
          {phase === "timing" && fish && (
            <>
              <h2>Ikan menyambar!</h2>
              {!s.manual && track(fish.zone)}
              <button
                className="mg-primary fishing-primary"
                onClick={() => game.pull()}
              >
                Tarik!
              </button>
            </>
          )}
          {phase === "reeling" && (
            <>
              <h2>Tarik ikannya!</h2>
              <progress aria-label="Jarak tarikan" max="1" ref={progress} />
              {s.manual && (
                <>
                  <p ref={hint}>Jaga tegangan</p>
                  {track(0.55)}
                  {tap ? (
                    <button className="mg-primary" onClick={toggle}>
                      Gulung / kendurkan
                    </button>
                  ) : (
                    <Hold
                      start={() => grip(true)}
                      finish={() => grip(false)}
                      cancel={() => grip(false)}
                    >
                      Tahan untuk gulung
                    </Hold>
                  )}
                </>
              )}
            </>
          )}
          {phase === "result" && (
            <>
              {s.result?.caught && fish ? (
                <>
                  <strong className="mg-stamp">
                    <Medal />
                    {s.result.isNew
                      ? "Spesies baru"
                      : s.result.record
                        ? "Rekor baru"
                        : fish.rarity}
                  </strong>
                  <h2>{fish.name} tertangkap!</h2>
                  <p>
                    {s.result.cm} cm · {fish.rarity} · Rekor{" "}
                    {game.collection[fish.id]?.bestCm} cm
                  </p>
                </>
              ) : (
                <>
                  <h2>Ikannya lepas…</h2>
                  <p>
                    {s.reason ??
                      (s.manual
                        ? "Tarik segera setelah pelampung tenggelam."
                        : "Tarik saat penunjuk di zona bergaris.")}
                  </p>
                </>
              )}
              <button className="mg-primary" onClick={cast}>
                Lempar lagi
              </button>
            </>
          )}
          {(phase === "ready" || phase === "result") && (
            <div className="mg-row">
              <button onClick={() => setAlbum(true)}>Koleksi {count}/5</button>
              {phase === "ready" && !easy ? (
                <button aria-pressed={tap} onClick={() => setTap(!tap)}>
                  Dua ketuk
                </button>
              ) : (
                <button onClick={phase === "result" ? game.ready : game.close}>
                  {phase === "result" ? "Pilih mode" : "Selesai"}
                </button>
              )}
            </div>
          )}
        </>
      )}
      {game.storageFailed && (
        <small>Koleksi hanya tersedia selama sesi ini.</small>
      )}
    </GameShell>
  );
}
