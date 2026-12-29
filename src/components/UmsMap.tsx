import { useState } from "react";
import { sites, features, toLonLat } from "../data/umsLayout";
import "./umsMap.css";

const views = {
  all: { label: "Kampus 1 + 2", box: [-565, -362, 745, 552] },
  kampus_1: { label: "Kampus 1", box: [-539, -120, 319, 297] },
  kampus_2: { label: "Kampus 2", box: [-265, -351, 416, 452] },
  edutorium: { label: "Edutorium & RS", box: [-208, -1500, 423, 422] },
};
type View = keyof typeof views;
const labelOffsets: Record<string, [number, number]> = {
  L02: [-23, -20],
  L13: [1, -2],
  L05: [-7, 13],
  L06: [29, 21],
  L04: [-13, 1],
  L15: [9, 0],
};
export function UmsMap() {
  const [view, setView] = useState<View>("all");
  const [selected, pick] = useState("L10");
  const current = sites.find((s) => s.id === selected)!;
  const [left, top, width, height] = views[view].box;
  const scale = Math.max(width / 635, height / 480);
  const visible = sites.filter((s) =>
    view === "all" ? s.campusArea !== "edutorium" : s.campusArea === view,
  );
  const [lon, lat] = toLonLat(current.x, current.z);
  const choose = (v: View) => {
    setView(v);
    pick(
      v === "all" || v === "kampus_2"
        ? "L10"
        : v === "kampus_1"
          ? "L13"
          : "L11",
    );
  };
  const link = current.way
    ? "https://www.openstreetmap.org/way/" + current.way
    : "https://www.openstreetmap.org/#map=18/" +
      lat.toFixed(6) +
      "/" +
      lon.toFixed(6);
  const bar = width > 500 ? 100 : 50;
  return (
    <section className="ums-atlas" aria-label="Denah geografis UMS">
      <div className="ums-tabs">
        {(Object.keys(views) as View[]).map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={view === key}
            onClick={() => choose(key)}
          >
            {views[key].label}
          </button>
        ))}
      </div>
      <div className="ums-grid">
        <div>
          <div className="ums-paper">
            <svg
              viewBox={[left, top, width, height].join(" ")}
              aria-label="Tapak gedung dan jalan dengan utara di atas"
            >
              {features.map((f) => {
                const linear = ["river", "street", "main"].includes(f.kind);
                const Tag = linear ? "polyline" : "polygon";
                return (
                  <Tag
                    key={f.id}
                    points={f.shape}
                    className={
                      "osm-" +
                      f.kind +
                      (f.id === current.way ? " osm-picked" : "")
                    }
                  />
                );
              })}
              {visible
                .filter((s) => !s.way)
                .map((s) => (
                  <circle
                    key={s.id}
                    cx={s.x}
                    cy={s.z}
                    r={view === "all" ? 20 : 15}
                    stroke={s.source === "Denah UMS" ? "#30559d" : "#a44720"}
                    strokeDasharray="3 3"
                    fill={s.id === selected ? "#ffcf7e" : "none"}
                    strokeWidth={1.3}
                  />
                ))}
              {view !== "edutorium" && (
                <g className="ums-context" fontSize={scale * 13}>
                  {view !== "kampus_1" && (
                    <text x={-146} y={-277}>
                      Fakultas Teknik
                    </text>
                  )}
                  {view !== "kampus_2" && (
                    <text x={-474} y={-39}>
                      Farmasi
                    </text>
                  )}
                  {view === "all" && (
                    <>
                      <text x={-410} y={-160} fontSize={20}>
                        KAMPUS 1
                      </text>
                      <text x={-39} y={-314} fontSize={20}>
                        KAMPUS 2
                      </text>
                      <text transform="translate(-248 -61) rotate(-80)">
                        Jl. Garuda Mas
                      </text>
                      <text transform="translate(-91 127) rotate(-7)">
                        Jl. Ahmad Yani
                      </text>
                    </>
                  )}
                </g>
              )}
              {view === "edutorium" && (
                <text className="ums-context" x={0} y={-1457} fontSize={12}>
                  Jl. Adi Sucipto
                </text>
              )}
              <g
                transform={
                  "translate(" +
                  (left + width - 32 * scale) +
                  " " +
                  (top + 35 * scale) +
                  ") scale(" +
                  scale +
                  ")"
                }
                fill="#163854"
              >
                <text textAnchor="middle" y={-9} fontWeight="800" fontSize={14}>
                  U
                </text>
                <path d="M0 0 L-8 23 L0 18 L8 23Z" />
              </g>
              <g
                transform={
                  "translate(" +
                  (left + 21 * scale) +
                  " " +
                  (top + height - 21 * scale) +
                  ")"
                }
                fill="#163854"
              >
                <path
                  d={"M0 -6V0H" + bar + "V-6"}
                  stroke="currentColor"
                  strokeWidth={2 * scale}
                  fill="none"
                />
                <text
                  x={bar / 2}
                  y={-10 * scale}
                  textAnchor="middle"
                  fontSize={14 * scale}
                  fontWeight="700"
                >
                  {bar} m
                </text>
              </g>
              {visible.map((s) => {
                const [dx, dz] =
                  view === "all" ? (labelOffsets[s.id] ?? [0, 0]) : [0, 0];
                const active = s.id === selected;
                return (
                  <g
                    key={s.id}
                    className="ums-marker"
                    role="button"
                    tabIndex={0}
                    aria-label={s.mapLabel}
                    aria-pressed={active}
                    onClick={() => pick(s.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        pick(s.id);
                      }
                    }}
                  >
                    {(dx !== 0 || dz !== 0) && (
                      <path
                        d={"M" + s.x + " " + s.z + "l" + dx + " " + dz}
                        stroke="#304f69"
                        strokeWidth={1.8}
                      />
                    )}
                    <g
                      transform={
                        "translate(" +
                        (s.x + dx) +
                        " " +
                        (s.z + dz) +
                        ") scale(" +
                        scale +
                        ")"
                      }
                    >
                      {active && <circle r="21" fill="#102f4c" opacity=".25" />}
                      <circle
                        r="15"
                        fill={
                          s.source === "OSM"
                            ? "#0c6961"
                            : s.source === "Denah UMS"
                              ? "#30559d"
                              : "#a44720"
                        }
                        stroke="white"
                        strokeWidth="2.5"
                      />
                      <text
                        textAnchor="middle"
                        y={5}
                        fontSize={14}
                        fontWeight="800"
                        fill="white"
                      >
                        {s.id.slice(1)}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
            <div className="ums-key">
              <span>OSM</span>
              <span>Denah UMS</span>
              <span>Perkiraan prodi</span>
            </div>
          </div>
          <div className="ums-note" aria-live="polite">
            <strong>
              {current.id.slice(1)} · {current.title}
            </strong>
            <p>{current.note}</p>
            <a href={link} target="_blank" rel="noreferrer">
              {current.way ? "Lihat objek OSM" : "Lihat sekitar lokasi"} ↗
            </a>
          </div>
        </div>
        <div className="ums-index">
          {visible.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={s.id === selected}
              onClick={() => pick(s.id)}
            >
              <b>{s.id.slice(1)}</b>
              {s.mapLabel}
            </button>
          ))}
          {view === "all" && (
            <button
              className="ums-more"
              type="button"
              onClick={() => choose("edutorium")}
            >
              ↑ Edutorium & RS · 1,3 km ke utara dari Siti Walidah
            </button>
          )}
        </div>
      </div>
      <footer>
        Lingkaran putus-putus menunjukkan posisi perkiraan. Geometri ©{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          OpenStreetMap contributors
        </a>{" "}
        · ODbL 1.0 ·{" "}
        <a
          href="https://daa.ums.ac.id/dokumen/data_buku/2024/fix/6.%20PANDUAN%20AKADEMIK%20FAKULTAS%20GEOGRAFI%202024-2025.pdf#page=186"
          target="_blank"
          rel="noreferrer"
        >
          Denah UMS 2024/2025, hlm. 172
        </a>
        . Gunakan denah ini untuk mengenali letak kawasan.
      </footer>
    </section>
  );
}
export function UmsMapPage() {
  return (
    <main className="ums-page">
      <div>
        <header>
          <small>UNIVERSITAS MUHAMMADIYAH SURAKARTA</small>
          <h1>Denah kampus UMS</h1>
          <a
            href={
              location.protocol === "file:"
                ? "https://ptiums.id/jelajah/"
                : import.meta.env.BASE_URL
            }
          >
            Buka jelajah 3D ↗
          </a>
        </header>
        <UmsMap />
      </div>
    </main>
  );
}
