import { create } from "zustand";
import type { Object3D, Vector3 } from "three";
import type { Role } from "../crowd/routes";

export const voices = {
  student: ["Mahasiswa", "Dari tadi keliling, kelasnya ternyata daring.", "Kamu sudah isi presensi?"],
  lecturer: ["Dosen", "Sudah siap presentasi hari ini?", "Jangan lupa cek jadwal bimbingan, ya."],
  guard: ["Satpam", "Monggo, hati-hati saat menyeberang.", "Selamat datang di UMS!"],
  nurse: ["Perawat", "Jangan lupa minum air putih, ya.", "Kalau capek, istirahat dulu."],
  runner: ["Pelari", "Ayo, satu putaran lagi!", "Ikut lari santai, yuk!"],
  visitor: ["Pengunjung", "Sudah mampir ke Pasar Gede?", "Enak ya, jalan sore di Solo."],
  pupil: ["Pelajar", "Aku lagi cari kampus impian!", "Banyak juga gedungnya, ya!"],
  vendor: ["Pedagang", "Monggo, mampir dulu!", "Lagi cari jajanan, ya?"],
  fishing: ["Pemancing", "Ssst… pelampungnya mulai gerak.", "Ikannya masih malu-malu, nih."],
  becak: ["Tukang becak", "Mau ke Manahan, Mas, Mbak?", "Monggo, keliling Solo naik becak!"],
  graduate: ["Wisudawan", "Tolong fotokan, ya. Toganya sudah lurus?", "Akhirnya wisuda juga!"],
  bakso: ["Penjual bakso", "Bakso panas, siapa yang mau?", "Pakai sambal berapa sendok?"],
} as const;
export type Voice = readonly [string, string, string];
export function crowdVoice(role: Role): Voice {
  if (role === "hoodie" || role === "scarf") return voices.student;
  if (role === "shopper" || role === "tourist") return voices.visitor;
  return voices[role];
}

export type Speaker = { point: Vector3; voice: Voice; head?: Object3D; height?: number };
export const speakers = new Map<string, Speaker>();
const key = "pti-sapaan-npc";
function readPreference() {
  try { return localStorage.getItem(key) !== "off"; } catch { return true; }
}
export const useDialogue = create(() => ({ enabled: readPreference(), quickChat: false }));
export function setDialogue(enabled: boolean) {
  useDialogue.setState({ enabled });
  try { localStorage.setItem(key, enabled ? "on" : "off"); } catch { /* Private mode */ }
}

export class Conversation {
  private history = new Map<string, { time: number; line: number; inside: boolean; last: Vector3 }>();
  private next = 0;
  current?: { id: string; text: string; until: number };

  update(now: number, player: Vector3, candidates: Map<string, Speaker>,
    visible: (speaker: Speaker) => boolean, blocked: boolean) {
    for (const [id, record] of this.history) {
      const speaker = candidates.get(id);
      if (!record.inside) continue;
      if (speaker) record.last.copy(speaker.point);
      if (record.last.distanceToSquared(player) > 4.5 ** 2) record.inside = false;
    }
    if (blocked) return this.current = undefined;
    if (this.current) {
      const speaker = candidates.get(this.current.id);
      if (speaker && now < this.current.until &&
          speaker.point.distanceToSquared(player) <= 4.5 ** 2 && visible(speaker))
        return this.current;
      this.current = undefined;
    }
    if (now < this.next) return;
    let best = 9;
    let selected: string | undefined;
    for (const [id, speaker] of candidates) {
      const distance = speaker.point.distanceToSquared(player);
      const previous = this.history.get(id);
      if (distance > best || previous?.inside || (previous && now - previous.time < 30)) continue;
      if (!visible(speaker)) continue;
      selected = id;
      best = distance;
    }
    if (!selected) return;
    const previous = this.history.get(selected);
    const line = previous ? 3 - previous.line : Math.random() < .5 ? 1 : 2;
    this.history.set(selected, { time: now, line, inside: true, last: candidates.get(selected)!.point.clone() });
    this.next = now + 5;
    return this.current = { id: selected, text: candidates.get(selected)!.voice[line], until: now + 3.5 };
  }
}
