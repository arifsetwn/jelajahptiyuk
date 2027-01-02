// Milestone completion, not an estimate based on elapsed time or download bytes.
export const stages = [
  [0, "Membuka game"],
  [10, "Memuat modul 3D"],
  [25, "Menyiapkan layar"],
  [40, "Memulai fisika"],
  [55, "Menata jalan"],
  [70, "Menata gedung"],
  [85, "Menyiapkan avatar"],
  [95, "Merender kampus"],
  [100, "Siap bermain"],
] as const;

let current = 0;
const listeners = new Set<() => void>();
export const snapshot = () => stages[current];
export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export function reached(percent: typeof stages[number][0]) {
  if (percent <= snapshot()[0]) return;
  current = stages.findIndex(([value]) => value === percent);
  performance.mark("pti-ready-" + percent);
  listeners.forEach(fn => fn());
}
