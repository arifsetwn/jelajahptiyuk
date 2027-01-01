const params = new URLSearchParams(location.search);
const home = document.getElementById("guide-home");
const gameQuery = [
  "main",
  "view",
  "lighting",
  "globe",
  "tujuan",
  "benchmark",
  "scale",
  "batch",
  "map",
  "moderator",
  "promo",
];
if (!home || gameQuery.some((key) => params.has(key))) {
  if (home) {
    document.body.classList.remove("guide");
    home.innerHTML =
      '<p role="status" style="text-align:center;padding:25vh 1rem">Menyiapkan kampus…</p>';
  }
  void import("./bootstrap")
    .then((module) => module.start())
    .catch(() => {
      document.getElementById("root")!.innerHTML =
        '<p style="text-align:center;padding:20vh 1rem">Game gagal dimuat. <a href="./">Kembali ke beranda</a></p>';
    });
}

export {};
