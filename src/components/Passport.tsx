import {PhotoLink} from "../photography/PhotoUI";
import { Album } from "../fishing/FishingOverlay";
import { useSports } from "../sports/useSports";
import { useTeaching } from "../teaching/useTeaching";
import { skillCount, skillIds } from "../teaching/game";
import { useFishing } from "../fishing/useFishing";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowsOut,
  CaretLeft,
  CaretRight,
  X,
  CheckCircle,
  Lock,
  Trophy,
  MapPin,
  Lightbulb,
  Buildings,
  MapTrifold,
  ArrowRight,
} from "@phosphor-icons/react";
import { getLocation, locations } from "../data/locations";
import { useExperience } from "../store/useExperience";
import { awards, mapsUrl, recommend } from "./passportData";
import "@fontsource/plus-jakarta-sans/latin-400.css";
import "./passport.css";

export function Sheet({
  name,
  close,
  children,
  full = false,
  move,
}: {
  name: string;
  close: () => void;
  children: ReactNode;
  full?: boolean;
  move?: (step: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!;
    const previous = document.activeElement;
    d.showModal();
    return () => {
      d.close();
      if (previous instanceof HTMLElement)
        previous.focus({ preventScroll: true });
    };
  }, []);
  useLayoutEffect(() => {
    ref.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [full]);
  return (
    <dialog
      ref={ref}
      aria-label={name}
      className={"pass " + (full ? "pass-full" : "")}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (move && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
          e.preventDefault();
          move(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <button
        className="pass-close"
        aria-label={full ? "Keluar layar penuh" : "Tutup " + name}
        onClick={close}
      >
        <X size={21} weight="bold" />
      </button>
      {children}
    </dialog>
  );
}

function Progress({ count }: { count: number }) {
  return (
    <div className="pass-progress">
      Stempel terkumpul{" "}
      <strong>
        {count} / {locations.length}
      </strong>
      <progress
        value={count}
        max={locations.length}
        aria-label="Progres kunjungan"
      />
    </div>
  );
}

function Detail({
  place,
  fresh = false,
  back,
}: {
  place: (typeof locations)[number];
  fresh?: boolean;
  back?: () => void;
}) {
  const visited = useExperience((s) => s.visitedLocationIds);
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const touch = useRef<React.Touch | null>(null);
  const photos = place.photos ?? [];
  const move = (step: number) =>
    setIndex((i) => (i + step + photos.length) % photos.length);
  const close = back ?? useExperience.getState().closeLocation;
  const next = recommend(place.id, visited);
  const award = fresh && awards.find(([n]) => n === visited.length);
  const url = (src: string) =>
    import.meta.env.BASE_URL + src.replace(/^\//, "");
  const expand = useRef<HTMLButtonElement>(null);
  function exit() {
    if (!full) return close();
    setFull(false);
    requestAnimationFrame(() => expand.current?.focus());
  }
  return (
    <Sheet
      name={place.title}
      close={exit}
      full={full}
      move={photos.length > 1 ? move : undefined}
    >
      <div className={"pass-body " + (fresh ? "pass-new" : "")}>
        <div className="pass-media">
          {photos.length > 0 ? (
            <>
              <div
                className="pass-image"
                onTouchStart={(e) => (touch.current = e.touches[0])}
                onTouchEnd={(e) => {
                  const start = touch.current,
                    end = e.changedTouches[0];
                  if (!start || !end) return;
                  const dx = start.clientX - end.clientX;
                  if (
                    Math.abs(dx) > 45 &&
                    Math.abs(dx) > Math.abs(start.clientY - end.clientY)
                  )
                    move(Math.sign(dx));
                }}
              >
                <img
                  key={index}
                  src={url(photos[index])}
                  decoding="async"
                  alt={place.title + " · Foto " + (index + 1)}
                />
                {photos.length > 1 && (
                  <>
                    <button
                      aria-label="Foto sebelumnya"
                      onClick={() => move(-1)}
                    >
                      <CaretLeft />
                    </button>
                    <button
                      aria-label="Foto berikutnya"
                      onClick={() => move(1)}
                    >
                      <CaretRight />
                    </button>
                  </>
                )}
                <span aria-live="polite">
                  {index + 1} / {photos.length}
                </span>
                {!full && (
                  <button
                    ref={expand}
                    aria-label="Foto layar penuh"
                    onClick={() => setFull(true)}
                  >
                    <ArrowsOut />
                  </button>
                )}
              </div>
              {!full && photos.length > 1 && (
                <div className="pass-thumbs">
                  {photos.map((p, i) => (
                    <button
                      key={p}
                      aria-label={"Lihat foto " + (i + 1)}
                      aria-pressed={i === index}
                      onClick={() => setIndex(i)}
                    >
                      <img
                        src={url(p.replace("/photos/", "/photos/thumbs/"))}
                        alt=""
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <Buildings size={90} />
          )}
          {!full && <Progress count={visited.length} />}
        </div>
        {!full && (
          <article>
            <div className="pass-meta">
              {place.id.slice(1)} ·{" "}
              {place.category === "pti_fkip" ? "PTI & FKIP" : "Ikon UMS"}{" "}
              <b>
                <CheckCircle weight="fill" />
                {fresh ? "Baru ditemukan" : "Dikunjungi"}
              </b>
            </div>
            <h2>{place.title}</h2>
            <p>{place.shortDescription}</p>
            <section>
              <strong>
                <Buildings /> Fungsi utama
              </strong>
              {place.primaryFunction}
            </section>
            <section>
              <strong>
                <Lightbulb /> Fakta menarik
              </strong>
              {place.interestingFact}
            </section>
            <div className="pass-links">
              <a
                href={mapsUrl(place)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MapPin />
                Google Maps ↗
              </a>
              {place.id === "L08" && (
                <a
                  href="https://maps.app.goo.gl/AmM9sQrCPDZbzKK88"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Peta kantin ↗
                </a>
              )}
              {place.links?.map((l) => (
                <a
                  key={l.url}
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {l.label} ↗
                </a>
              ))}
              {place.link && (
                <a href={place.link} target="_blank" rel="noopener noreferrer">
                  {place.linkLabel ?? place.title} ↗
                </a>
              )}
            </div>
            {award && (
              <strong className="pass-award">
                <Trophy weight="fill" /> Pencapaian baru · {award[1]}
              </strong>
            )}
          </article>
        )}
      </div>
      {!full && (
        <footer>
          {next && (
            <button
              onClick={() => {
                if (!back) close();
                useExperience.getState().setMapOpen(true, next.id);
              }}
            >
              <MapTrifold size={24} />
              <span>
                Berikutnya di peta
                <br />
                <b>{next.mapLabel}</b>
              </span>
            </button>
          )}
          <button onClick={close}>
            {back ? "Kembali ke paspor" : "Lanjut jelajah"} <ArrowRight />
          </button>
        </footer>
      )}
    </Sheet>
  );
}

export function LocationModal() {
  const place = getLocation(useExperience((s) => s.activeLocationId));
  const fresh = useExperience((s) => s.discovery);
  return place ? <Detail key={place.id} place={place} fresh={fresh} /> : null;
}

export function PassportModal() {
  const visited = useExperience((s) => s.visitedLocationIds);
  const [activities, showActivities] = useState(false);
  const [id, review] = useState<string | null>(null);
  const place = getLocation(id);
  const close = () => useExperience.getState().setMapOpen(false);
  if (place) return <Detail place={place} back={() => review(null)} />;
  return (
    <Sheet name="Paspor Jelajah" close={close}>
      <div className="pass-book">
        <h2>Paspor Jelajah</h2>
        <div className="mg-row">
          {["Kunjungan", "Aktivitas"].map((name, i) => (
            <button
              key={name}
              className="activity-tab"
              aria-pressed={activities === !!i}
              onClick={() => showActivities(!!i)}
            >
              {name}
            </button>
          ))}
        </div>
        {activities ? (
          <Activities />
        ) : (
          <>
            <Progress count={visited.length} />
            <div className="pass-awards">
              {awards.map(([n, label]) => (
                <div key={n} className={visited.length >= n ? "earned" : ""}>
                  <Trophy weight="fill" />
                  {label}
                  <small>
                    {visited.length >= n ? "Diraih" : n + " stempel"}
                  </small>
                </div>
              ))}
            </div>
            <p>
              Pilih stempel untuk melihat kembali tempat yang sudah kamu
              kunjungi.
            </p>
            <div className="pass-grid">
              {[...locations]
                .sort((a, b) => a.id.localeCompare(b.id))
                .map((l) => {
                  const has = visited.includes(l.id);
                  return (
                    <button
                      key={l.id}
                      disabled={!has}
                      onClick={() => review(l.id)}
                      aria-label={
                        l.title + (has ? ", dikunjungi" : ", terkunci")
                      }
                    >
                      <strong>
                        {has ? <CheckCircle weight="fill" /> : <Lock />}
                        {l.id.slice(1)}
                      </strong>
                      {l.mapLabel}
                    </button>
                  );
                })}
            </div>
          </>
        )}
      </div>
      <footer>
        <button onClick={close}>
          Lanjut jelajah <ArrowRight />
        </button>
      </footer>
    </Sheet>
  );
}

function Activities() {
  const mastered = useTeaching((s) => s.records.mastered);
  const { basket, soccer } = useSports((s) => s.records);
  const count = useFishing((s) => Object.keys(s.collection).length);
  const medal = {
    none: "Belum ada medali",
    bronze: "Perunggu",
    silver: "Perak",
    gold: "Emas",
  };
  return (
    <>
      <PhotoLink/>
      <h3>Rekor sepanjang waktu</h3>
      <div className="pass-awards">
        {[
          [
            "Tangan Emas",
            basket.best,
            10,
            "Basket dekat Manahan · " + medal[basket.medal],
          ],
          ["Lima Gol", soccer.best, 5, "Mini soccer · " + medal[soccer.medal]],
          ["Sahabat Danau", count, 5, "Dermaga UMS · jenis ikan"],
          ["Guru Sehari", skillCount(mastered), skillIds.length, "Gedung B · keterampilan mengajar"],
        ].map(([title, value, max, location]) => (
          <div key={title} className={value === max ? "earned" : ""}>
            <Trophy weight="fill" />
            {title}
            <b>
              {value}/{max}
            </b>
            <small>{location}</small>
          </div>
        ))}
      </div>
      <h3>Koleksi ikan</h3>
      <Album />
      <p>
        Aktivitas ini opsional. Kumpulkan 15 stempel lokasi untuk menyelesaikan
        tur.
      </p>
    </>
  );
}
