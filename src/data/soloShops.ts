import { WORLD_RADIUS, HALF_CIRCLE } from "../worldGeometry";
// Coordinates in the Solo chart. Centre the full GLB including forecourts.
export const soloShops = [
  { id: "koperasi-desa-tutup", name: "Koperasi Desa", x: -26, z: 31.2,
    w: 9.36, d: 6.5, h: 3.38, offset: [-0.468, 0, -0.3315], facing: 1,
    greeting: "Monggo, mau ambil sembako?", seller: "vendor" },
  { id: "minimarket-sebelah", name: "Sebelah Mart", x: 11, z: -39.6,
    w: 9.36, d: 11.83, h: 4.03, offset: [0.013, 0, -2.08], facing: 1,
    greeting: "Sekalian isi pulsa, Kak?", seller: "visitor" },
  { id: "warung-madura", name: "Warung Madura", x: -17, z: 36,
    w: 4.2, d: 3.2, h: 2.5, offset: [0, 0, -0.325], facing: 1,
    greeting: "Mampir dulu, warungnya buka 24 jam!", seller: "vendor" },
  { id: "tenda-penyetan", name: "Tenda Penyetan", x: 25, z: 32,
    w: 4.2, d: 3.1, h: 2.5, offset: [0.01, 0, 0], facing: -1,
    greeting: "Pedese biasa, sedang, apa level skripsi?", seller: "scarf" },
] as const;

export function shopEntrance(shop: (typeof soloShops)[number]) {
  const x = shop.x - shop.facing * shop.w * 0.25;
  return [x, shop.z + shop.facing * (shop.d / 2 + 0.55) / Math.cos(x / WORLD_RADIUS) + HALF_CIRCLE] as const;
}
