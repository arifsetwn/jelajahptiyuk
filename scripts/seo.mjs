import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import sharp from "sharp";
import { locations } from "../src/data/locations.ts";
import { mapsUrl } from "../src/data/maps.ts";

const site = "https://jelajah.ptiums.id/";
const input = readFileSync("dist/index.html", "utf8");
const base = input.match(/href="([^"]*)favicon\.png"/)[1];
const entry = input.match(/<script type="module"[^>]*><\/script>/)[0];
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const name = "Jelajah PTI UMS";
const title = name + " – Game Virtual Tour Kampus 3D Multiplayer";
const desc =
  "Jelajahi kampus UMS dan Kota Solo dalam game 3D multiplayer. Buat avatar, temui teman, kunjungi 15 lokasi, dan mainkan empat mini game gratis di browser.";
const urls = new Set();
const write = (file, data) => writeFileSync("dist/" + file, data);
const logo = "seo/icon-192.png";
const art = "seo/share-1200.png";
copyFileSync("scripts/guide.css", "dist/seo/guide.css");
copyFileSync(
  "node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff2",
  "dist/seo/fredoka.woff2",
);
for (const size of [180, 192, 512])
  await sharp("src/assets/pti-icon.png")
    .resize(size, size, { fit: "contain", background: "#ffffff00" })
    .png()
    .toFile("dist/seo/icon-" + size + ".png");
write(
  "site.webmanifest",
  JSON.stringify({
    name,
    short_name: "Jelajah PTI",
    lang: "id",
    start_url: base,
    scope: base,
    display: "standalone",
    theme_color: "#123e80",
    background_color: "#ceedff",
    icons: [192, 512].map((n) => ({
      src: base + "seo/icon-" + n + ".png",
      sizes: n + "x" + n,
      type: "image/png",
    })),
  }),
);
const games = [
  [
    "basket",
    "Basket",
    "Latih ketepatan lemparan di lapangan basket dekat jalan.",
    "Dekati lapangan, pilih Main lalu Siap lempar.",
    "Tekan Lempar! saat indikator melewati zona hijau.",
    "Ada lima kesempatan untuk meraih total 10 poin.",
  ],
  [
    "sepak-bola",
    "Sepak bola",
    "Uji ketepatan tendanganmu saat menghadapi kiper.",
    "Cari lapangan sepak bola dan pilih arah tendangan.",
    "Perhatikan gerakan kiper sebelum memilih Siap tendang.",
    "Tekan Tendang! saat indikator berada di zona hijau. Kamu punya lima kesempatan.",
  ],
  [
    "memancing",
    "Memancing",
    "Kumpulkan nila, mujair, lele, patin, dan gurame di danau kampus.",
    "Datangi dermaga dan pilih Mancing.",
    "Lempar umpan dan tunggu ikan menyambar.",
    "Saat indikator masuk zona hijau, pilih Tarik! atau tekan Spasi.",
  ],
  [
    "guru-sehari",
    "Guru Sehari",
    "Latih delapan keterampilan dasar mengajar di Lab Microteaching Gedung B.",
    "Datangi Gedung B, lalu pilih Jadi guru atau tekan G.",
    "Baca situasi kelas dan pilih satu dari tiga tindakan.",
    "Amati reaksi siswa dan penjelasannya. Jaga kelas tetap fokus, paham, dan nyaman untuk meraih tiga bintang.",
  ],
  [
    "fotografer-kampus",
    "Fotografer Kampus",
    "Cari sudut menarik di kampus dan selesaikan misi foto.",
    "Buka Album untuk memilih objek yang ingin dicari.",
    "Tekan C atau ikon kamera, lalu seret layar untuk membidik.",
    "Cubit layar untuk memperbesar objek. Tekan Spasi atau tombol rana untuk mengambil foto.",
  ],
];
const link = (path, text) =>
  '<a href="' + base + path + '">' + esc(text) + "</a>";
const play = (place) =>
  '<a class="play" href="' +
  base +
  (place ? "?tujuan=" + place.id : "?main=1") +
  '">' +
  (place ? "Jelajahi dalam game 3D" : "Mulai Jelajah") +
  " →</a>";
const nav =
  link("lokasi/", "Lokasi") +
  link("mini-game/", "Mini game") +
  link("cara-bermain/", "Cara bermain");
const header =
  '<header><a class="brand" href="' +
  base +
  '"><img src="' +
  base +
  logo +
  '" width="38" height="38" alt="">Jelajah PTI UMS</a><nav>' +
  nav +
  "</nav></header>";
const footer =
  "<footer>" +
  link("tentang/", "Tentang proyek") +
  link("kontribusi/", "Kontribusi") +
  link("", "Beranda") +
  "</footer>";
function page(path, label, description, content, extra = [], parent) {
  const url = site + path;
  if (urls.has(url)) throw Error("URL ganda " + url);
  urls.add(url);
  const crumbs = [["", name], ...(parent ? [parent] : []), [path, label]];
  const data = [
    {
      "@type": "WebSite",
      "@id": site + "#website",
      name,
      url: site,
      inLanguage: "id",
    },
    ...extra,
  ];
  if (path)
    data.push({
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map(([slug, text], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: text,
        item: site + slug,
      })),
    });
  const heading = esc(path ? label + " | " + name : title);
  const body =
    header +
    "<main>" +
    (path
      ? '<div class="crumb">' +
        crumbs
          .slice(0, -1)
          .map(([slug, text]) => link(slug, text))
          .join(" / ") +
        "</div><h1>" +
        esc(label) +
        "</h1><p>" +
        esc(description) +
        "</p>"
      : "") +
    content +
    "</main>" +
    footer;
  mkdirSync("dist/" + path, { recursive: true });
  write(
    path + "index.html",
    `<!doctype html>
<html lang="id"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${heading}</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}"><meta name="theme-color" content="#123e80">
<link rel="icon" href="${base}favicon.png"><link rel="apple-touch-icon" href="${base}seo/icon-180.png">
<link rel="manifest" href="${base}site.webmanifest">
<meta property="og:type" content="website"><meta property="og:locale" content="id_ID">
<meta property="og:url" content="${url}"><meta property="og:site_name" content="${name}">
<meta property="og:title" content="${heading}"><meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${site + art}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Dua avatar bertemu di depan gerbang UMS">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${heading}">
<meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${site + art}">
<link rel="preload" href="${base}seo/fredoka.woff2" as="font" type="font/woff2" crossorigin>
${path ? "" : '<link rel="preload" as="image" fetchpriority="high" href="' + base + 'seo/globe.webp">'}
<link rel="stylesheet" href="${base}seo/guide.css">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": data }).replaceAll("<", "\\u003c")}</script>
${path ? "" : entry}</head>
<body class="guide">${path ? body : '<div id="root"><div id="guide-home">' + body + "</div></div>"}</body></html>`,
  );
}
const photo = (p) => "seo/" + p.slug + ".webp";
const tiles = (places) =>
  '<div class="grid">' +
  places
    .map(
      (p) =>
        '<a class="tile" href="' +
        base +
        "lokasi/" +
        p.slug +
        '/"><img loading="lazy" width="480" height="300" src="' +
        base +
        "seo/" +
        p.slug +
        '-small.webp" alt=""><b>' +
        esc(p.title) +
        "</b></a>",
    )
    .join("") +
  "</div>";
const list = (games) =>
  "<ul>" +
  games
    .map(([slug, t]) => "<li>" + link("mini-game/" + slug + "/", t) + "</li>")
    .join("") +
  "</ul>";
const faq =
  "<h2>Pertanyaan umum</h2><h3>Perlu menginstal aplikasi?</h3><p>Tidak. Gunakan browser dengan WebGL aktif. Di ponsel, pilih kualitas Ringan jika gerakan terasa lambat.</p><h3>Bagaimana cara bertemu teman?</h3><p>Masuk bersama dari perangkat masing-masing. Titik toska di minimap menunjukkan pemain lain. Dekati avatarnya untuk membuka Quick Chat.</p>";
page(
  "",
  name,
  desc,
  `<section class="intro"><div><div class="byline">Pendidikan Teknik Informatika<br>Universitas Muhammadiyah Surakarta</div><h1>Jelajah <strong>PTI UMS</strong></h1><p>Jelajahi kampus 3D dan Kota Solo bersama temanmu.</p>${play()} <a class="explore" href="${base}?globe=1">Lihat globe 3D</a><p class="byline">15 lokasi · 4 mini game · Multiplayer</p><strong class="byline" id="play-count" hidden></strong></div><a class="planet-link" aria-label="Buka globe interaktif dan pengaturan avatar" href="${base}?globe=1"></a></section>
<h2>Kenali kampus UMS</h2><p>Dari laboratorium PTI hingga Edutorium, temukan cerita setiap gedung dan kumpulkan stempel di Paspor Jelajah.</p>${tiles(locations.filter((p) => ["L02", "L10", "L11"].includes(p.id)))}<p>${link("lokasi/", "Lihat semua lokasi →")}</p><h2>Mini game</h2>${list(games)}${faq}`,
  [
    {
      "@type": ["VideoGame", "WebApplication"],
      name,
      url: site,
      description: desc,
      image: site + art,
      inLanguage: "id",
      applicationCategory: "GameApplication",
      operatingSystem: "Web",
      playMode: "https://schema.org/MultiPlayer",
      offers: { "@type": "Offer", price: "0", priceCurrency: "IDR" },
    },
  ],
);
page(
  "lokasi/",
  "Lokasi kampus UMS",
  "Kenali 15 lokasi di peta permainan. Pilih gedung untuk melihat foto, fungsi, fakta menarik, dan rute dalam game.",
  tiles(locations),
);
for (const p of locations) {
  const src = sharp("public" + p.photos[0]).rotate();
  for (const width of [480, 960])
    await src
      .clone()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 79 })
      .toFile(
        "dist/" + (width === 480 ? "seo/" + p.slug + "-small.webp" : photo(p)),
      );
  const related = locations
    .filter((x) => x.id !== p.id && x.campusArea === p.campusArea)
    .slice(0, 3);
  page(
    "lokasi/" + p.slug + "/",
    p.title,
    p.shortDescription,
    `<div class="pair"><img class="photo" src="${base + photo(p)}" srcset="${base}seo/${p.slug}-small.webp 480w, ${base + photo(p)} 960w" sizes="(max-width:720px) 90vw, 520px" alt="${esc(p.title)}"><section><h2>Fungsi utama</h2><p>${esc(p.primaryFunction)}</p><h2>Fakta menarik</h2><p>${esc(p.interestingFact)}</p>${play(p)}<p><a href="${esc(mapsUrl(p))}">Buka Google Maps ↗</a></p></section></div><h2>Lokasi lain</h2>${tiles(related)}`,
    [
      {
        "@type": "Place",
        name: p.title,
        image: site + photo(p),
        description: p.shortDescription,
        hasMap: mapsUrl(p),
      },
    ],
    ["lokasi/", "Lokasi"],
  );
}
page(
  "mini-game/",
  "Mini game kampus",
  "Pelajari kontrol empat permainan yang bisa kamu temukan saat berkeliling UMS.",
  list(games) + play(),
);
for (const [slug, t, d, ...steps] of games)
  page(
    "mini-game/" + slug + "/",
    t,
    d,
    "<h2>Cara bermain</h2><ol>" +
      steps.map((step) => "<li>" + step + "</li>").join("") +
      "</ol>" +
      play(
        slug === "memancing" ? locations.find((p) => p.id === "L08") : null,
      ) +
      "<h2>Coba permainan lain</h2>" +
      list(games.filter((g) => g[0] !== slug)),
    [],
    ["mini-game/", "Mini game"],
  );
page(
  "cara-bermain/",
  "Cara bermain",
  "Buat avatar dengan nama panggilan hingga 16 karakter, lalu pilih rambut atau hijab dan aksesori favoritmu.",
  "<h2>Jelajahi kampus</h2><ol><li>Gunakan WASD, tombol panah, atau joystick di kiri bawah ponsel.</li><li>Ketuk minimap untuk memilih tujuan dan ikuti garis oranye.</li><li>Berhenti di dekat pintu. Tekan E atau tombol informasi untuk mendapatkan stempel.</li></ol>" +
    play() +
    faq,
);
page(
  "tentang/",
  "Tentang Jelajah PTI UMS",
  desc,
  '<h2>Mengenal PTI</h2><p>Tur ini memperkenalkan Pendidikan Teknik Informatika Universitas Muhammadiyah Surakarta melalui miniatur interaktif. Jarak dan bentuk bangunan disederhanakan untuk permainan. Untuk perjalanan langsung, gunakan tautan Google Maps di halaman lokasi.</p><p><a href="https://pti.ums.ac.id/">Situs program studi PTI UMS</a></p>' +
    play(),
  [
    {
      "@type": "Organization",
      name: "Pendidikan Teknik Informatika Universitas Muhammadiyah Surakarta",
      url: "https://pti.ums.ac.id/",
    },
  ],
);
page(
  "kontribusi/",
  "Kontribusi",
  "Bantu kembangkan Jelajah PTI UMS dengan memperbaiki informasi gedung, menambah aset, atau menguji permainan.",
  '<h2>Mulai di GitHub</h2><p>Buat fork dan cabang untuk perubahanmu. Jalankan tes, sertakan tangkapan layar jika tampilan berubah, lalu kirim pull request.</p><a href="https://github.com/arifsetwn/jelajahptiyuk/blob/main/cara_kontribusi.md">Panduan kontribusi dan contoh prompt AI →</a>',
);
write(
  "robots.txt",
  "User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /socket.io/\nSitemap: " +
    site +
    "sitemap.xml\n",
);
write(
  "sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    [...urls].map((url) => "<url><loc>" + url + "</loc></url>").join("\n") +
    "</urlset>",
);
console.log(urls.size, "halaman SEO");
