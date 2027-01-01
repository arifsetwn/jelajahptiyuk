import { create } from "zustand";
export const options = {
  hair: [
    "Pendek rapi",
    "Belah tengah",
    "Belah samping",
    "Ikal",
    "Cepak",
    "Panjang",
    "Ponytail",
    "Bob pendek",
    "Gundul",
  ],
  hijab: ["Tanpa hijab", "Segi empat", "Pashmina", "Panjang", "Sporty"],
  shade: [
    "Hitam",
    "Putih",
    "Navy",
    "Mocca",
    "Dusty pink",
    "Sage",
    "Lavender",
    "Abu-abu",
  ],
  hat: ["Tanpa topi", "Topi PTI", "Baseball", "Bucket hat", "Beanie"],
  glasses: ["Tanpa kacamata", "Bulat", "Kotak", "Transparan", "Hitam"],
  bag: ["Tanpa tas", "Ransel PTI", "Sling bag", "Tote bag", "Outdoor"],
};
export const shades = [
  "#222331",
  "#fff7e8",
  "#243967",
  "#996853",
  "#db8ca0",
  "#8eae92",
  "#ac98d7",
  "#86919e",
];
export type StyleKey = keyof typeof options;
export type Avatar = Record<StyleKey, number> & { name: string };
export const initial: Avatar = {
  name: "",
  hair: 0,
  hijab: 0,
  shade: 2,
  hat: 1,
  glasses: 0,
  bag: 1,
};
export function validName(name: string) {
  return (
    /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,15}$/u.test(name) &&
    !/(anjing|bangsat|kontol|memek|admin|moderator)/i.test(
      name.normalize("NFKC").replace(/[ ._-]/g, ""),
    )
  );
}
export function validAvatar(a: unknown): a is Avatar {
  if (!a || typeof a !== "object") return false;
  const v = a as Avatar;
  return (
    typeof v.name === "string" &&
    validName(v.name) &&
    (Object.keys(options) as StyleKey[]).every(
      (k) => Number.isInteger(v[k]) && v[k] >= 0 && v[k] < options[k].length,
    )
  );
}
export const key = "pti-avatar-v1";
function read() {
  try {
    const a = JSON.parse(localStorage.getItem(key) || "null");
    if (validAvatar(a)) return a;
  } catch {}
  return initial;
}
export const useAvatar = create(() => ({
  saved: read(),
  editing: false,
  enter: false,
  temporary: false,
}));
export function editAvatar(enter = false) {
  useAvatar.setState({ editing: true, enter });
}
export function saveAvatar(saved: Avatar) {
  if (!validAvatar(saved)) return;
  let temporary = false;
  try {
    localStorage.setItem(key, JSON.stringify(saved));
  } catch {
    temporary = true;
  }
  useAvatar.setState({ saved, temporary });
}
