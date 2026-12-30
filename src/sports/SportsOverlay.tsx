import { useEffect, useRef, useState } from "react";
import { Trophy, Basketball, SoccerBall } from "@phosphor-icons/react";
import { GameShell, Hold, cue, unlock } from "../minigames/Kit";
import { useExperience } from "../store/useExperience";
import { useSports } from "./useSports";
import {
  charge,
  lanes,
  MAX_SHOTS,
  medalFor,
  targetPower,
  tolerance,
  type Lane,
} from "./game";
const names = { left: "Kiri", center: "Tengah", right: "Kanan" };
const medals = {
  none: "Terus berlatih",
  gold: "Medali emas",
  silver: "Medali perak",
  bronze: "Medali perunggu",
};
export function SportsOverlay() {
  const store = useSports(),
    s = store.session,
    k = s.kind;
  const blocked = useExperience(
    (v) =>
      !v.started ||
      !!(v.activeLocationId || v.mapOpen || v.helpOpen || v.completionOpen),
  );
  const [tap, setTap] = useState(false),
    [auto, setAuto] = useState(true),
    [help, setHelp] = useState(false);
  const needle = useRef<HTMLElement>(null),
    readout = useRef<HTMLSpanElement>(null);
  const nextAt = useRef(0),
    impact = useRef(false);
  useEffect(() => {
    if (blocked) store.close();
  }, [blocked]);
  useEffect(() => {
    if (s.phase === "aiming") cue("whistle");
    if (s.phase === "summary") cue("win");
  }, [s.phase]);
  if (blocked) return null;
  const nearby = store.nearby;
  if (!k)
    return nearby ? (
      <div className="nearby-prompt sports-prompt">
        <span>
          {nearby === "basket" ? <Basketball /> : <SoccerBall />}{" "}
          {nearby === "basket" ? "Basket Manahan" : "Adu penalti"} · Rekor{" "}
          {store.records[nearby].best}
        </span>
        <button
          onClick={() => {
            unlock();
            store.start(nearby);
          }}
        >
          Main <kbd>E</kbd>
        </button>
      </div>
    ) : null;
  const basket = k === "basket",
    max = basket ? 10 : 5;
  const record = store.records[k],
    target = targetPower(s.attempt),
    range = tolerance(s.assist);
  const ready = s.phase === "ready" || s.phase === "aiming";
  const action = () => {
    unlock();
    const game = useSports.getState();
    if (game.session.phase === "feedback") {
      game.next();
      return;
    }
    if (game.session.phase === "summary") {
      game.close();
      game.start(k);
      return;
    }
    if (game.session.phase === "timing") {
      game.shoot();
      cue("kick");
      return;
    }
    if (!["aiming", "ready"].includes(game.session.phase)) return;
    impact.current = false;
    game.beginShot();
    if (!basket) {
      game.shoot();
      cue("kick");
    }
  };
  const release = () => {
    if (useSports.getState().session.phase === "timing") action();
  };
  function tick(now: number) {
    const game = useSports.getState(),
      current = game.session;
    if (needle.current)
      needle.current.style.left =
        (current.phase === "timing"
          ? charge(now - current.meterStartedAt) * 100
          : 0) + "%";
    if (readout.current)
      readout.current.textContent =
        now - current.meterStartedAt > 350 ? names[current.keeper] : "…";
    if (current.phase === "shooting") {
      if (
        !impact.current &&
        now - current.shotStartedAt >= (basket ? 864 : 648)
      ) {
        impact.current = true;
        cue(current.outcome?.scored ? "net" : basket ? "rim" : "miss");
      }
      game.tick(now);
      if (useSports.getState().session.phase === "feedback")
        nextAt.current = now + 1450;
    } else if (current.phase === "feedback" && auto && now >= nextAt.current)
      game.next();
  }
  function keys(code: string, down: boolean) {
    const lane = (
      {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "center",
        ArrowDown: "center",
      } as Record<string, Lane>
    )[code];
    if (down && lane && !basket) store.chooseLane(lane);
    if (code === "Space") {
      if (down) action();
      else if (!tap) release();
    }
  }
  const dots = (
    <div
      className="mg-mark"
      aria-label={s.history.length + " percobaan selesai"}
    >
      {Array.from({ length: MAX_SHOTS }, (_, i) => (
        <span
          key={i}
          className={!s.history[i] ? "" : s.history[i].scored ? "yes" : "no"}
        >
          {!s.history[i] ? i + 1 : s.history[i].scored ? "✓" : "×"}
        </span>
      ))}
    </div>
  );
  return (
    <GameShell
      kind={k}
      name={basket ? "Basket" : "Penalti"}
      stats={
        <>
          {dots}
          <strong>
            {s.score}/{max}
          </strong>
        </>
      }
      tick={tick}
      keyAction={keys}
      interrupt={store.interrupt}
      exit={store.close}
      wide={s.phase === "summary"}
    >
      {(ready || s.phase === "timing") && (
        <>
          {basket ? (
            <>
              <p>
                {s.phase === "timing"
                  ? "Lepaskan di bagian bergaris"
                  : tap
                    ? "Ketuk untuk mulai, ketuk lagi untuk melepas"
                    : "Tahan lalu lepaskan di bagian bergaris"}
              </p>
              <div className="mg-track" aria-label="Tenaga lemparan">
                <span
                  style={{
                    left: (target - range) * 100 + "%",
                    width: range * 200 + "%",
                  }}
                />
                <i ref={needle} />
              </div>
              {tap ? (
                <button className="mg-primary" onClick={action}>
                  {ready ? "Isi tenaga" : "Lepaskan"}
                </button>
              ) : (
                <Hold start={action} finish={release} cancel={store.interrupt}>
                  {ready ? "Tahan untuk lempar" : "Lepaskan!"}
                </Hold>
              )}
            </>
          ) : (
            <>
              <p>
                {s.assist ? (
                  <>
                    Kiper bergerak ke <span ref={readout} />
                  </>
                ) : (
                  "Baca langkah kiper dan pilih arah kosong."
                )}
              </p>
              <div className="mg-row">
                {lanes.map((l) => (
                  <button
                    key={l}
                    aria-pressed={s.lane === l}
                    onClick={(e) => {
                      store.chooseLane(l);
                      e.currentTarget.closest("section")?.focus();
                    }}
                  >
                    {names[l]}
                  </button>
                ))}
              </div>
              <button className="mg-primary" onClick={action}>
                Tendang
              </button>
            </>
          )}
          <button onClick={() => setHelp(!help)} aria-expanded={help}>
            {help ? "Tutup opsi" : "Bantuan & kontrol"}
          </button>
          {help && (
            <>
              <p>
                Spasi untuk aksi{basket ? "" : ", panah untuk arah"}. Lima
                kesempatan · Rekor {record.best}/{max}
              </p>
              <div className="mg-row">
                <button
                  aria-pressed={s.assist}
                  onClick={() =>
                    useSports.setState({ session: { ...s, assist: !s.assist } })
                  }
                >
                  {basket ? "Zona lebar" : "Petunjuk kiper"}
                </button>
                {basket && (
                  <button
                    aria-pressed={tap}
                    onClick={() => {
                      store.interrupt();
                      setTap(!tap);
                    }}
                  >
                    Dua ketuk
                  </button>
                )}
                <button aria-pressed={auto} onClick={() => setAuto(!auto)}>
                  Lanjut otomatis
                </button>
              </div>
            </>
          )}
        </>
      )}
      {s.phase === "shooting" && (
        <b>{basket ? "Bola melayang…" : "Bola meluncur…"}</b>
      )}
      {s.phase === "feedback" && (
        <>
          <h2>{s.outcome?.message}</h2>
          <button className="mg-primary" onClick={store.next}>
            {s.attempt === 4 ? "Lihat hasil" : "Lanjut"}
          </button>
        </>
      )}
      {s.phase === "summary" && (
        <>
          <strong className="mg-stamp">
            <Trophy weight="fill" />
            {medals[medalFor(k, s.score)]}
          </strong>
          <h2>
            {s.score} dari {max} poin
          </h2>
          {dots}
          <p>
            Rekor {record.best} · {record.sessions} sesi selesai
          </p>
          <p>
            {basket
              ? s.history.filter((o) => o.code === "clean").length +
                " lemparan bersih"
              : lanes
                  .map(
                    (l) =>
                      names[l] +
                      " " +
                      s.history.filter((o) => o.lane === l && o.scored).length +
                      "/" +
                      s.history.filter((o) => o.lane === l).length,
                  )
                  .join(" · ")}
          </p>
          <button className="mg-primary" onClick={action}>
            Main lagi
          </button>
          <button onClick={store.close}>Kembali menjelajah</button>
        </>
      )}
      {store.storageFailed && (
        <small>Rekor hanya tersedia selama sesi ini.</small>
      )}
    </GameShell>
  );
}
