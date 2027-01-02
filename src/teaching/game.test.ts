// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  ROUNDS, STORAGE_KEY, apply, average, emptyRecords, moodsAfter, plan,
  readRecords, skillCount, skillIds, starsFor, startMeters,
} from "./game";
import { scenarios, students, type Quality } from "./scenarios";
import { useTeaching } from "./useTeaching";
import { useExperience } from "../store/useExperience";

const core = scenarios.filter((s) => s.stage === "inti");
function sessions() {
  const out = [];
  for (let a = 0; a < core.length; a++)
    for (let b = a + 1; b < core.length; b++)
      for (let c = b + 1; c < core.length; c++)
        out.push([scenarios[0], core[a], core[b], core[c], scenarios.at(-1)!]);
  return out;
}
const play = (list: typeof scenarios, quality: Quality) =>
  list.reduce((m, s) => apply(m, s.choices.find((c) => c.quality === quality)!.effect), startMeters());

describe("situasi kelas", () => {
  it("melatih kedelapan keterampilan dengan tiga mutu pilihan", () => {
    expect(new Set(scenarios.map((s) => s.skill))).toEqual(new Set(skillIds));
    expect(new Set(scenarios.map((s) => s.id)).size).toBe(scenarios.length);
    for (const s of scenarios) {
      expect(s.choices.map((c) => c.quality).sort()).toEqual(["cukup", "kurang", "tepat"]);
      expect(s.moods).toHaveLength(students.length);
    }
    for (const q of ["tepat", "cukup", "kurang"] as const)
      expect(moodsAfter(q)).toHaveLength(students.length);
  });
  it("tidak membocorkan jawaban lewat pilihan yang paling panjang", () => {
    for (const s of scenarios) {
      const longest = [...s.choices].sort((a, b) => b.text.length - a.text.length)[0];
      expect(longest.quality, s.id).not.toBe("tepat");
    }
  });
  it("memberi bintang yang konsisten pada setiap kombinasi sesi", () => {
    expect(sessions()).toHaveLength(35);
    for (const list of sessions()) {
      expect(starsFor(play(list, "tepat"))).toBe(3);
      expect(starsFor(play(list, "cukup"))).toBe(2);
      expect(starsFor(play(list, "kurang"))).toBe(1);
    }
  });
});

describe("susunan sesi", () => {
  it("dibuka, diisi tiga kegiatan inti, lalu ditutup", () => {
    const rounds = plan([]);
    expect(rounds).toHaveLength(ROUNDS);
    expect(rounds.map((r) => r.scenario.stage)).toEqual(["awal", "inti", "inti", "inti", "akhir"]);
  });
  it("menguasai semua keterampilan dalam tiga sesi sempurna", () => {
    let mastered: string[] = [];
    for (let i = 0; i < 3; i++)
      mastered = [...new Set([...mastered, ...plan(mastered).map((r) => r.scenario.id)])];
    expect(skillCount(mastered)).toBe(8);
  });
  it("membutuhkan pembuka dan penutup untuk keterampilan yang sama", () => {
    expect(skillCount(["buka"])).toBe(0);
    expect(skillCount(["buka", "tutup"])).toBe(1);
  });
});

describe("alur permainan", () => {
  beforeEach(() => {
    localStorage.clear();
    useTeaching.setState({ records: emptyRecords(), storageFailed: false });
    useTeaching.getState().close();
  });
  function finish(quality: Quality) {
    const game = useTeaching.getState();
    game.start();
    game.begin();
    for (let i = 0; i < ROUNDS; i++) {
      const s = useTeaching.getState().session;
      game.choose(s.rounds[s.index].choices.findIndex((c) => c.quality === quality));
      game.next();
    }
  }
  it("menyimpan bintang dan keterampilan, tanpa menurunkan rekor", () => {
    finish("tepat");
    expect(useTeaching.getState().session.phase).toBe("summary");
    expect(average(useTeaching.getState().session.meters)).toBeGreaterThanOrEqual(85);
    useTeaching.getState().close();
    finish("kurang");
    const saved = readRecords(localStorage);
    expect(saved).toMatchObject({ stars: 3, sessions: 2 });
    expect(saved.mastered).toHaveLength(ROUNDS);
  });
  it("mengabaikan jawaban ganda dan langkah di luar giliran", () => {
    const game = useTeaching.getState();
    game.choose(0);
    expect(useTeaching.getState().session.phase).toBe("idle");
    game.start();
    game.choose(0);
    expect(useTeaching.getState().session.phase).toBe("intro");
    game.begin();
    game.choose(0);
    game.choose(1);
    game.start();
    expect(useTeaching.getState().session.answers).toHaveLength(1);
  });
  it("menahan stempel saat mengajar dan berhenti ketika peta dibuka", () => {
    useExperience.setState({ activeLocationId: null, mapOpen: false, visitedLocationIds: [] });
    useTeaching.getState().start();
    useExperience.getState().openLocation("L02");
    expect(useExperience.getState().activeLocationId).toBeNull();
    useExperience.getState().setMapOpen(true);
    expect(useTeaching.getState().session.phase).toBe("idle");
    useExperience.getState().setMapOpen(false);
  });
  it("menolak data simpanan yang rusak", () => {
    localStorage.setItem(STORAGE_KEY, "{rusak");
    expect(readRecords(localStorage)).toEqual(emptyRecords());
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ stars: 99, sessions: -4, mastered: ["buka", "asing", 7] }));
    expect(readRecords(localStorage)).toEqual({ stars: 3, sessions: 0, mastered: ["buka"] });
  });
});
