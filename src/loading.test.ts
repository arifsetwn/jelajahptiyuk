import { expect, it } from "vitest";
import { reached, snapshot, subscribe } from "./loading";

it("reports only completed milestones, never going backwards on remount", () => {
  const changes: number[] = [];
  const stop = subscribe(() => changes.push(snapshot()[0]));
  expect(snapshot()[0]).toBe(0);
  reached(10);
  reached(40);
  reached(25);
  reached(40);
  reached(95);
  expect(changes).toEqual([10,40,95]);
  reached(100);
  expect(snapshot()[0]).toBe(100);
  stop();
});
