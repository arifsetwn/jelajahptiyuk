import { expect, it } from "vitest";
import { FrameBudget } from "./frameBudget";

it("reduces pixel density in steps and recovers only after sustained headroom", () => {
  const budget = new FrameBudget();
  let cap = 1.5;
  function run(frames: number, fps: number) {
    for (let i = 0; i < frames; i++) cap = budget.sample(1 / fps, cap);
    return cap;
  }
  expect(run(50, 25)).toBe(1.2);
  expect(run(100, 25)).toBe(1);
  expect(run(400, 60)).toBe(1);
  expect(run(120, 60)).toBe(1.2);
  expect(run(520, 60)).toBe(1.5);
});

it("ignores tab suspension and isolated stalls", () => {
  const budget = new FrameBudget();
  for (const dt of [5, 0.2, ...Array(140).fill(1 / 60)])
    expect(budget.sample(dt, 1.5)).toBe(1.5);
});
