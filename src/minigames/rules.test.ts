// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import {
  advanceReel,
  newReel,
  readCollection,
  COLLECTION_KEY,
} from "../fishing/game";
import { contact, rimY, rimZ, trajectory } from "../sports/flight";
import { targetPower, resolveShot, readRecords } from "../sports/game";
import { useSports } from "../sports/useSports";
import { gameNow, freeze, resume, resetTime } from "./time";

it.each([30, 60, 120])("lands a manual catch at %i fps", (fps) => {
  const reel = newReel(0);
  for (let cycle = 0; cycle < 5; cycle++) {
    for (const held of [true, false]) {
      reel.held = held;
      const end = cycle * 1500 + (held ? 850 : 1500);
      for (let t = reel.time; t < end; t += 1000 / fps)
        advanceReel(reel, t, true);
      advanceReel(reel, end, true);
    }
  }
  expect(reel.broken).toBe(false);
  expect(reel.progress).toBe(1);
  expect(reel.time).toBe(6610);
});
it("breaks an overloaded line", () => {
  const reel = newReel(0);
  reel.held = true;
  advanceReel(reel, 5000, false);
  expect(reel.broken).toBe(true);
  expect(reel.progress).toBeLessThan(1);
});
it("crosses the rim on descent from each position", () => {
  for (let i = 0; i < 5; i++) {
    const shot = resolveShot(
      "basket",
      targetPower(i),
      "center",
      "left",
      targetPower(i),
    );
    expect(shot.code).toBe("clean");
    expect(trajectory(true, i, shot, contact)).toEqual([
      expect.closeTo(0, 6),
      rimY,
      rimZ,
    ]);
    expect(trajectory(true, i, shot, contact - 0.01)[1]).toBeGreaterThan(rimY);
    expect(trajectory(true, i, shot, contact + 0.01)[1]).toBeLessThan(rimY);
  }
});
it("freezes time and keeps keeper commitment through a late change", () => {
  const now = vi.spyOn(performance, "now").mockReturnValue(100);
  try {
    useSports.setState({ nearby: "soccer" });
    const game = useSports.getState();
    game.start("soccer");
    const keeper = useSports.getState().session.keeper;
    game.chooseLane(keeper);
    game.beginShot();
    game.shoot();
    expect(useSports.getState().session.outcome?.code).toBe("saved");
    freeze();
    now.mockReturnValue(3000);
    resume();
    expect(gameNow()).toBe(100);
    game.chooseLane(keeper === "left" ? "right" : "left");
    now.mockReturnValue(3200);
    game.chooseLane(keeper);
    expect(useSports.getState().session.outcome).toMatchObject({
      keeper,
      code: "goal",
    });
  } finally {
    useSports.getState().close();
    now.mockRestore();
    resetTime();
  }
});
it("recovers valid v1 records next to invalid entries", () => {
  const nila = { count: 2, bestCm: 33 };
  localStorage.setItem(COLLECTION_KEY, JSON.stringify({ nila, lele: null }));
  expect(readCollection().collection).toEqual({ nila });
  expect(
    readRecords({
      getItem: () =>
        JSON.stringify({ basket: null, soccer: { sessions: 2, best: 5 } }),
    }).soccer.medal,
  ).toBe("gold");
});

it.each(["basket", "soccer"] as const)(
  "finishes ten %s sessions without double points",
  (kind) => {
    const api = useSports.getState();
    const initial = api.records[kind].sessions;
    useSports.setState({ nearby: kind });
    for (let run = 0; run < 10; run++) {
      api.start(kind);
      for (let i = 0; i < 5; i++) {
        if (kind === "soccer")
          api.chooseLane(
            useSports.getState().session.keeper === "left" ? "right" : "left",
          );
        api.beginShot(0);
        api.shoot(targetPower(i) * 1500);
        api.tick(3000);
        api.tick(4000);
        api.next();
        api.next();
      }
      expect(useSports.getState().session.score).toBe(
        kind === "basket" ? 10 : 5,
      );
      expect(useSports.getState().records[kind].sessions).toBe(
        initial + run + 1,
      );
      api.close();
    }
  },
);
