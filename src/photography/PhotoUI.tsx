import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  Camera,
  CameraRotate,
  Images,
  GridFour,
  CheckCircle,
  MapPin,
  DownloadSimple,
  X,
  Trophy,
  CaretLeft,
  Trash,
  Cat,
  Bird,
  GraduationCap,
  BowlFood,
  Buildings,
  Feather,
  Bank,
  Smiley,
} from "@phosphor-icons/react";
import { useExperience } from "../store/useExperience";
import { cue, unlock } from "../minigames/Kit";
import { secrets, catalog, regularCount, badges, missions, slots, title, areas } from "./missions";
import { savePhoto, type Photo } from "./album";
import {
  SELFIE_POSES,
  usePhoto,
  setPhoto,
  lens,
  openLens,
  leave,
  loadAlbum,
  persist,
  toggleSelfie,
  cycleSelfiePose,
} from "./store";
import "./photo.css";

const icons = [Bank, Cat, Feather, Bird, BowlFood, GraduationCap, Buildings];
function useUrl(blob?: Blob) {
  const [url, update] = useState("");
  useEffect(() => {
    if (!blob) return;
    const src = URL.createObjectURL(blob);
    update(src);
    return () => URL.revokeObjectURL(src);
  }, [blob]);
  return url;
}
function Thumb({ photo }: { photo: Photo }) {
  const url = useUrl(photo.thumb);
  return url ? <img src={url} alt="" /> : null;
}
function notice() {
  return (
    <p role="status">
      Penyimpanan perangkat tidak tersedia. Perubahan hanya berlaku di sesi ini.
      Unduh foto untuk menyimpannya.
    </p>
  );
}
function Picture({
  photo,
  id,
  back,
}: {
  photo: Photo;
  id?: string;
  back: () => void;
}) {
  const s = usePhoto(),
    url = useUrl(photo.blob);
  const [full, expand] = useState(false);
  const ids = s.hits;
  const newSlots = ids.filter((k) => !s.album.images[k]);
  const targets = newSlots.length ? newSlots : ids;
  const replacing = !newSlots.length;
  async function save() {
    if (
      replacing &&
      !confirm("Ganti foto lama untuk " + ids.map(title).join(", ") + "?")
    )
      return;
    await persist(savePhoto(s.album, photo, targets));
    const dest = useExperience.getState().destination;
    if (targets.some((k) => dest === "photo-" + k))
      useExperience.getState().navigateTo(null);
    cue("win");
    setPhoto({ mode: "album", shot: null });
  }
  return (
    <div className="photo-preview">
      <button aria-label="Tutup foto" className="photo-close" onClick={back}>
        <X />
      </button>
      <button
        className={full ? "photo-full" : "photo-print"}
        onClick={() => expand(!full)}
        aria-label={full ? "Perkecil" : "Perbesar foto"}
      >
        {url && <img src={url} alt={id ? title(id) : s.hint} />}
      </button>
      <h2>
        {id
          ? title(id)
          : ids.length
            ? ids.map(title).join(" · ")
            : s.selfie
              ? "Swafoto Kampus"
              : "Foto bebas"}
      </h2>
      <small>
        {id
          ? new Date(photo.date).toLocaleString("id-ID")
          : ids.length
            ? newSlots.length && newSlots.length !== ids.length
              ? "Hanya mengisi slot kosong. Foto lama tetap tersimpan."
              : "Siap masuk album perjalanan"
            : s.hint}
      </small>
      {s.storageError && notice()}
      <div className="photo-row">
        {!id && ids.length > 0 && (
          <button
            className="photo-yellow"
            disabled={s.busy || !s.ready}
            onClick={save}
          >
            <CheckCircle />
            {replacing ? "Ganti foto" : "Simpan"}
          </button>
        )}
        <a
          download={
            (s.selfie && !id ? "Selfie-Jelajah-UMS-" : "Jelajah-UMS-") +
            photo.date +
            "." +
            (photo.blob.type === "image/webp" ? "webp" : "png")
          }
          href={url}
        >
          <DownloadSimple />
          Unduh
        </a>
        <button onClick={back} disabled={s.busy}>
          {id ? "Album" : "Foto ulang"}
        </button>
        {id && (
          <button
            aria-label="Hapus gambar"
            disabled={s.busy}
            onClick={async () => {
              if (
                !confirm("Hapus gambar ini dari slot? Stempel tetap tersimpan.")
              )
                return;
              const images = { ...s.album.images };
              delete images[id];
              await persist({ ...s.album, images });
              back();
            }}
          >
            <Trash />
          </button>
        )}
      </div>
    </div>
  );
}

export function PhotoLink() {
  const n = usePhoto((s) => regularCount(s.album.done));
  return (
    <button
      className="photo-link"
      onClick={() => {
        useExperience.getState().setMapOpen(false);
        lens.zoom = 1;
        lens.pitch = 0;
        setPhoto({ mode: "album", zoom: 1, shot: null, hits: [] });
      }}
    >
      <Camera weight="fill" />
      Album Foto · {n}/9
    </button>
  );
}
function AlbumView({
  back,
  select,
}: {
  back: () => void;
  select: (id: string) => void;
}) {
  const { album, storageError, ready, busy, wear, mystery } = usePhoto();
  const unlocked = mystery || secrets.some(m => album.done.includes(m.id));
  const awards = [...badges(album.done), ...(unlocked ?
    [["Pemburu Misteri", true] as const] : [])];
  const count = missions.filter((m) =>
    slots(m).every((id) => album.done.includes(id)),
  ).length;
  return (
    <article className="photo-book">
      <header>
        <button aria-label="Kembali" onClick={back}>
          <CaretLeft />
        </button>
        <div>
          <small>FOTOGRAFER KAMPUS</small>
          <h2>Album perjalanan</h2>
        </div>
        <button aria-label="Kembali menjelajah" onClick={leave}>
          <X />
        </button>
      </header>
      <p>
        {count}/7 misi selesai · {regularCount(album.done)}/9 stempel
        {unlocked && ` · ${secrets.filter(m => album.done.includes(m.id)).length}/2 foto rahasia`}
      </p>
      <progress max="9" value={regularCount(album.done)} aria-label="Stempel foto" />
      {storageError && notice()}
      <div className="photo-row">
        <button
          className="photo-yellow"
          onClick={() => {
            if (useExperience.getState().cameraMode === "overview")
              useExperience.getState().toggleCamera();
            setPhoto({ mode: "aim" });
          }}
        >
          <Camera />
          Buka kamera
        </button>
        <button onClick={() => leave()}>Jelajahi kampus</button>
      </div>
      <p>
        Seret atau gunakan panah untuk membidik. Tekan Spasi untuk memotret.
        Bantuan memberi waktu ekstra saat penjual bakso mengetuk mangkuk.
      </p>
      <div className="photo-pages">
        {(unlocked ? catalog : missions).map((m, i) => {
          const Icon = icons[i] ?? Camera;
          const list = slots(m);
          const target = list.find((id) => !album.done.includes(id)) ?? list[0];
          return (
            <section key={m.id}>
              <div className="photo-slots">
                {list.map((id) => (
                  <button
                    key={id}
                    className="photo-slot"
                    aria-label={title(id)}
                    onClick={() => (album.images[id] ? select(id) : guide(id))}
                  >
                    {album.images[id] ? (
                      <Thumb photo={album.images[id]} />
                    ) : (
                      <Icon size={40} weight="duotone" />
                    )}
                    {album.done.includes(id) && <CheckCircle weight="fill" />}
                  </button>
                ))}
              </div>
              <h3>{m.name}</h3>
              <p>{m.hint}</p>
              <button onClick={() => guide(target)}>
                <MapPin />
                Tunjukkan area
              </button>
            </section>
          );
        })}
      </div>
      <h3>Lencana perjalanan</h3>
      <div className="photo-row">
        {awards.map(([name, won]) => (
          <span className={won ? "won" : ""} key={name}>
            <Trophy weight="fill" />
            {name}
            {won ? " ✓" : ""}
          </span>
        ))}
      </div>
      {count === 7 && (
        <button aria-pressed={wear} onClick={() => setPhoto({ wear: !wear })}>
          {wear ? "Lepas" : "Pakai"} kamera avatar
        </button>
      )}
      {album.done.length > 0 && (
        <button
          disabled={!ready || busy}
          onClick={() => {
            if (
              confirm(
                "Reset seluruh stempel dan foto album ini? Progres tur tetap aman.",
              )
            )
              void persist({ images: {}, done: [] });
          }}
        >
          Reset album dan lencana
        </button>
      )}
    </article>
  );
}
function guide(id: string) {
  useExperience.getState().navigateTo("photo-" + id);
  leave();
}
function snap() {
  const s = usePhoto.getState();
  if (s.busy || s.paused || s.mode !== "aim") return;
  unlock();
  cue("shutter");
  lens.request = true;
  setPhoto({ busy: true });
}
function zoom(value: number) {
  const selfie = usePhoto.getState().selfie;
  lens.zoom = selfie
    ? Math.max(0.5, Math.min(1.5, value))
    : Math.max(1, Math.min(3, value));
  setPhoto({ zoom: lens.zoom });
}
function aim(x: number, y: number) {
  const s = usePhoto.getState();
  if (s.selfie) {
    lens.yaw -= x / lens.zoom;
    lens.pitch = Math.max(-0.18, Math.min(0.72, lens.pitch - y / lens.zoom));
    return;
  }
  lens.yaw += x / lens.zoom;
  lens.pitch = Math.max(-1.43, Math.min(1.43, lens.pitch + y / lens.zoom));
}
function Viewfinder() {
  const s = usePhoto(),
    points = useRef(new Map<number, [number, number]>());
  const [showSelfieTip, setShowSelfieTip] = useState(() => !s.selfie);
  useEffect(() => {
    if (!showSelfieTip) return;
    const timer = window.setTimeout(() => setShowSelfieTip(false), 2400);
    return () => window.clearTimeout(timer);
  }, [showSelfieTip]);
  const target = useExperience((a) => a.destination);
  const task = areas.find((a) => a.id === target);
  const pointers = points.current;
  const distance = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  };
  function move(e: PointerEvent) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const old = pointers.size === 2 ? distance() : 0;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (old > 1) zoom((lens.zoom * distance()) / old);
    else if (pointers.size === 1)
      aim((e.clientX - p[0]) * 0.005, (e.clientY - p[1]) * 0.005);
  }
  return (
    <>
      <div
        className={"photo-view" + (s.grid ? " grid-on" : "")}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pointers.set(e.pointerId, [e.clientX, e.clientY]);
        }}
        onLostPointerCapture={(e) => pointers.delete(e.pointerId)}
        onPointerMove={move}
        onWheel={(e) => zoom(lens.zoom * Math.exp(-e.deltaY * 0.002))}
      />
      <div className="photo-top">
        <button onClick={leave} aria-label="Tutup kamera">
          <X />
        </button>
        <strong>
          {s.selfie ? "Mode Selfie" : (task?.name ?? "Fotografer Kampus")}
        </strong>
        <div className="photo-top-actions">
          <div className="photo-selfie-wrap">
            {showSelfieTip && !s.selfie && (
              <span className="photo-selfie-tip" aria-hidden="true">
                Selfie!
              </span>
            )}
            <button
              aria-label={s.selfie ? "Kamera belakang (F)" : "Kamera depan / Selfie (F)"}
              aria-pressed={s.selfie}
              onClick={() => {
                setShowSelfieTip(false);
                toggleSelfie();
              }}
              disabled={s.busy}
            >
              <CameraRotate weight="bold" />
            </button>
          </div>
          <button
            aria-label="Kisi"
            aria-pressed={s.grid}
            onClick={() => setPhoto({ grid: !s.grid })}
          >
            <GridFour />
          </button>
        </div>
      </div>
      {(!s.selfie || s.hits.length > 0) && (
        <div className={"photo-focus" + (s.hits.length ? " sharp" : "")} />
      )}
      <div className="photo-bar">
        <strong role="status" className={s.hits.length ? "focused" : ""}>
          {s.hits.length ? <CheckCircle weight="fill" /> : null}
          {s.hits.includes("cart") ? "🥣 " : ""}
          {s.busy
            ? "Memproses…"
            : s.selfie && !s.hits.length
              ? "Seret untuk putar sudut · F balik kamera"
              : s.assist && s.hint === "Arahkan kamera ke subjek"
                ? "Seret untuk membidik · Ketuk rana"
                : s.hint}
        </strong>
        <div className="photo-zoom">
          {(s.selfie ? [0.5, 1] : [1, 2, 3]).map((z) => (
            <button
              key={z}
              aria-pressed={Math.abs(s.zoom - z) < 0.15}
              onClick={() => zoom(z)}
            >
              {z}×
            </button>
          ))}
          {s.selfie && (
            <button
              className="photo-pose-btn"
              aria-label="Ganti pose selfie"
              onClick={cycleSelfiePose}
            >
              <Smiley weight="bold" />
              {SELFIE_POSES.find((p) => p.id === s.pose)?.label ?? "Dadah"}
            </button>
          )}
        </div>
        <div className="photo-row">
          <button onClick={() => setPhoto({ mode: "album" })} disabled={s.busy}>
            <Images />
            Album {regularCount(s.album.done)}/9
          </button>
          <button
            className="photo-shutter"
            aria-label="Potret"
            onClick={snap}
            disabled={s.busy}
          >
            <Camera weight="fill" />
          </button>
          <button
            aria-pressed={s.assist}
            onClick={() => setPhoto({ assist: !s.assist })}
          >
            Bantuan
          </button>
        </div>
      </div>
    </>
  );
}
export function PhotoUI() {
  const s = usePhoto(),
    panel = useRef<HTMLDivElement>(null);
  const [id, select] = useState("");
  const restore = useRef(false);
  const active = s.mode !== "off";
  function back() {
    if (s.busy && !s.paused) return;
    if (s.paused) {
      setPhoto({ paused: false });
      return;
    }
    if (id) {
      select("");
      return;
    }
    if (s.mode === "aim") leave();
    else setPhoto({ mode: "aim", shot: null });
  }
  useEffect(() => {
    void loadAlbum();
  }, []);
  useEffect(() => {
    if (!active) {
      select("");
      if (restore.current)
        document
          .querySelector<HTMLButtonElement>(
            '[aria-label="Fotografer Kampus (C)"]',
          )
          ?.focus({ preventScroll: true });
      restore.current = false;
      return;
    }
    restore.current = true;
    panel.current?.focus();
  }, [s.mode, s.paused, id, active]);
  useEffect(() => {
    function pause() {
      if (usePhoto.getState().mode === "aim") {
        lens.request = false;
        lens.version++;
        setPhoto({ paused: true, busy: false });
      }
    }
    function hidden() {
      if (document.hidden) pause();
    }
    function key(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!active) {
        if (e.code === "KeyC" && !e.repeat) openLens();
        return;
      }
      if (e.code === "Escape" || e.code === "KeyC") {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) back();
        return;
      }
      if (s.mode !== "aim" || s.paused) return;
      if (
        e.code === "Space" &&
        e.target instanceof HTMLButtonElement &&
        e.target.matches(":focus-visible")
      )
        return;
      if (e.code === "Space") {
        if (!e.repeat) snap();
      } else if (e.code === "KeyF") {
        if (!e.repeat) toggleSelfie();
      } else if (e.key === "+" || e.key === "=") zoom(lens.zoom + 0.25);
      else if (e.key === "-") zoom(lens.zoom - 0.25);
      else if (e.key.startsWith("Arrow"))
        aim(
          e.key === "ArrowLeft" ? 0.055 : e.key === "ArrowRight" ? -0.055 : 0,
          e.key === "ArrowUp" ? 0.055 : e.key === "ArrowDown" ? -0.055 : 0,
        );
      else return;
      e.preventDefault();
      e.stopPropagation();
    }
    window.addEventListener("keydown", key, true);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [active, s.mode, s.paused, s.busy, id]);
  if (!active) return null;
  return (
    <div
      className="photo-ui"
      role="dialog"
      aria-label="Fotografer Kampus"
      ref={panel}
      tabIndex={-1}
    >
      {s.paused ? (
        <div className="photo-preview">
          <h2>Kamera dijeda</h2>
          <button onClick={back}>Lanjutkan</button>
          <button onClick={leave}>Keluar</button>
        </div>
      ) : s.mode === "preview" && s.shot ? (
        <Picture photo={s.shot} back={back} />
      ) : s.mode === "album" ? (
        id && s.album.images[id] ? (
          <Picture photo={s.album.images[id]} id={id} back={back} />
        ) : (
          <AlbumView back={back} select={select} />
        )
      ) : (
        <Viewfinder />
      )}
    </div>
  );
}
