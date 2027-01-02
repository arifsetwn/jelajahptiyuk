import { preview } from "./mystery/rules";
import { reached, snapshot, subscribe } from "./loading";
import { fetchPlayCount } from "./playCount";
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
if (!home || preview || gameQuery.some((key) => params.has(key))) {
  const shell = home ?? document.getElementById("root")!;
  const regular = !["moderator","batch","map","benchmark","scale"].some(key => params.has(key));
  document.body.classList.remove("guide");
  if (regular) {
    shell.innerHTML = `<div style="position:fixed;inset:0;background:#b9def0;color:#123e80;display:grid;place-content:center;justify-items:center;gap:24px;font:700 17px system-ui">
      <div style="width:min(66vw,38vh);aspect-ratio:1;border-radius:50%;background:url('${import.meta.env.BASE_URL}seo/globe.webp') 86.5% 47%/240% auto"></div>
      <span role="status">Membuka game · 0%</span></div>`;
    const label = shell.querySelector("span")!;
    const slow = setTimeout(() => {
      if (!label.isConnected) return;
      const retry = document.createElement("button");
      retry.textContent = "Masih memuat · Coba lagi";
      retry.onclick = () => location.reload();
      label.after(retry);
    }, 18000);
    const unsubscribe = subscribe(() => {
      const [value, message] = snapshot();
      label.textContent = message + " · " + value + "%";
      if (value >= 25) { clearTimeout(slow); unsubscribe(); }
    });
  }
  void import("./bootstrap")
    .then((module) => { reached(10); return module.start(); })
    .catch(() => {
      document.getElementById("root")!.innerHTML =
        '<p style="text-align:center;padding:20vh 1rem">Game gagal dimuat. <button onclick="location.reload()">Coba lagi</button> <a href="./">Kembali ke beranda</a></p>';
    });
} else {
  const badge = document.getElementById("play-count");
  if (badge) void fetchPlayCount().then(label => {
    if (!label) return;
    badge.textContent = label;
    badge.hidden = false;
  });
}

export {};
