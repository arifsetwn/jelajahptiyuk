import { it, expect } from "vitest";
import { Visit, night, chance } from "./rules";
import {
  allSlots,
  regularCount,
  classify,
  photoSlots,
  badges,
} from "../photography/missions";

it("gives both ghosts an 80% chance throughout the night", () => {
  expect([4.99, 5, 18.99, 19, 23].map(night)).toEqual([
    true,
    false,
    false,
    true,
    true,
  ]);
  for (const id of ["pocong", "kuntilanak"] as const) {
    for (const hour of [19, 22, 0, 2, 4.99]) expect(chance(id, hour)).toBe(0.8);
    for (const hour of [5, 12, 18.99]) expect(chance(id, hour)).toBe(0);
    expect(new Visit().enter(id, 19, 12, true, 0, () => 0.799)).toBe(true);
  }
});
it("rolls once per approach and respects cooldown after leaving", () => {
  const v = new Visit();
  const enter = (d: number, t: number, f = true, r = 0) =>
    v.enter("pocong", 20, d, f, t, () => r);
  expect(enter(7, 0)).toBe(false);
  expect(enter(12, 1, false)).toBe(false);
  expect(enter(12, 2, true, 0.8)).toBe(false);
  expect(enter(12, 3)).toBe(false);
  enter(28, 4);
  expect(enter(12, 5)).toBe(true);
  enter(28, 6);
  expect(enter(12, 94)).toBe(false);
  expect(enter(12, 95)).toBe(true);
});
it("keeps bonus subjects separate from the regular album", () => {
  expect(
    classify(
      new Map([
        ["pocong", true],
        ["kuntilanak", false],
      ]),
      false,
    ).hits,
  ).toEqual(["pocong"]);
  expect(photoSlots).toEqual([...allSlots, "pocong", "kuntilanak"]);
  expect(regularCount(photoSlots)).toBe(9);
  expect(badges(allSlots)[3][1]).toBe(true);
});
