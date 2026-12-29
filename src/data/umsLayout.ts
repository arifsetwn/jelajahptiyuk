import survey from "./ums-osm.json";
import { locations } from "./locations";

// Local metres from Siti Walidah. +x east, +z south, matching the game's axes.
// Position is a label anchor within the site, never a surveyed entrance.
type Anchor = [
  x: number,
  z: number,
  way: number | null,
  source: "OSM" | "Denah UMS" | "Arahan prodi",
  note: string,
];
export const anchors: Record<string, Anchor> = {
  L01: [-269, -94, 1544803408, "OSM", "UMS Store di sisi timur laut Kampus 1."],
  L02: [
    -327,
    -4,
    665270907,
    "Denah UMS",
    "Gedung B di utara auditorium. Tapak tanpa nama dicocokkan dengan denah.",
  ],
  L03: [
    -397,
    39,
    665270908,
    "Denah UMS",
    "Blok FKIP yang memanjang di barat auditorium. Huruf C mengikuti denah.",
  ],
  L04: [
    -468,
    121,
    null,
    "Denah UMS",
    "Perkiraan Gedung E di barat daya Kampus 1, dekat aliran sungai.",
  ],
  L05: [
    -353,
    43,
    665270906,
    "OSM",
    "Auditorium di antara Gedung C dan kompleks masjid.",
  ],
  L06: [
    -300,
    49,
    590942097,
    "OSM",
    "Masjid di sisi timur auditorium. Nama OSM menggunakan ejaan Fadlurrahman.",
  ],
  L07: [
    -119,
    -216,
    375650292,
    "OSM",
    "Perpustakaan di sisi utara masjid Kampus 2.",
  ],
  L08: [
    81,
    -35,
    1150499897,
    "OSM",
    "Titik merujuk ke danau di sebelah timur Siti Walidah. Kantin belum dipetakan terpisah.",
  ],
  L09: [
    -133,
    -173,
    579797734,
    "Denah UMS",
    "OSM menyebut Mushola Kampus 2. Penempatan mengikuti masjid nomor 11 pada denah.",
  ],
  L10: [
    0,
    0,
    839533953,
    "OSM",
    "Pusat kotak pembatas Gedung Induk Siti Walidah menjadi acuan seluruh koordinat.",
  ],
  L11: [
    0,
    -1283,
    332095140,
    "OSM",
    "Poligon OSM mencakup kawasan Edutorium. Bentuk gedung utama belum dipisahkan.",
  ],
  L12: [
    110,
    -1277,
    null,
    "Arahan prodi",
    "RS UMS di sebelah timur Edutorium. Titik mewakili area, bukan pintu rumah sakit.",
  ],
  L13: [
    -321,
    28,
    null,
    "Arahan prodi",
    "Kantor PTI ditempatkan di area FKIP dekat Masjid Fadhlurrahman.",
  ],
  L14: [
    -210,
    -260,
    null,
    "Arahan prodi",
    "MMC di sisi barat Kampus 2, dekat Fakultas Teknik dan Jalan Garuda Mas.",
  ],
  L15: [
    -435,
    121,
    null,
    "Denah UMS",
    "Griya Mahasiswa di timur Gedung E, dekat sungai.",
  ],
};
export const sites = locations
  .map((location) => {
    const [x, z, way, source, note] = anchors[location.id];
    return { ...location, x, z, way, source, note };
  })
  .sort((a, b) => a.id.localeCompare(b.id));
export const layers = [
  "campus",
  "venue",
  "field",
  "water",
  "river",
  "street",
  "main",
  "building",
];
export const features = survey.features
  .map((f) => ({ ...f, shape: f.points.map((p) => p.join(",")).join(" ") }))
  .sort((a, b) => layers.indexOf(a.kind) - layers.indexOf(b.kind));
export function toLonLat(x: number, z: number) {
  return [survey.origin[0] + x / 110359, survey.origin[1] - z / 110594];
}
