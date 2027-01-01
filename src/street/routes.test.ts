import { it, expect } from "vitest";
import { Vector3 } from "three";
import { CENTER, WORLD_RADIUS, mapPoint } from "../worldGeometry";
import { bakery, parade, advanceTrip, ahead, trip, roadDriver } from "./routes";
it("keeps both circuits grounded and continuous across their seams", () => {
  for (const path of [parade, bakery]) {
    for (let i = -10; i < path.length * 2; i += 0.25) {
      const a = path.pose(i),
        b = path.pose(i + 0.25);
      expect(a.position.distanceTo(CENTER)).toBeCloseTo(
        WORLD_RADIUS + 0.115,
        4,
      );
      expect(a.position.distanceTo(b.position)).toBeLessThan(0.27);
      if (path === parade)
        expect(a.position.distanceTo(path.pose(i - 2.46).position)).toBeCloseTo(
          2.46,
          1,
        );
    }
  }
});
it("yields to a player, stops on schedule and resumes on two laps", () => {
  for (const [path, v, wait] of [
    [parade, 2.2, 6],
    [bakery, 4, 4],
  ] as const) {
    const t = trip(0, 5);
    const pose = path.pose(0);
    const front = new Vector3(0, 0, 2)
      .applyQuaternion(pose.rotation)
      .add(pose.position);
    advanceTrip(t, 0.1, path.length, v, wait, ahead(front, pose, true));
    expect(t.distance).toBe(0);
    for (let lap = 0; lap < 2; lap++) {
      for (let i = 0; i < 2000 && !t.wait; i++)
        advanceTrip(t, 0.1, path.length, v, wait, false);
      expect(t.distance).toBeCloseTo(5 + lap * path.length);
      expect(t.wait).toBe(wait);
      for (let i = 0; i <= 10 * wait; i++)
        advanceTrip(t, 0.1, path.length, v, wait, false);
      expect(t.wait).toBe(0);
    }
  }
});
it("serves the kiosks and the road by the bus stop every lap", () => {
  const t = trip(12, 24, 78);
  for (const target of [24, 78, 24 + bakery.length, 78 + bakery.length]) {
    for (let i = 0; i < 1500 && t.distance < target - 0.00001; i++)
      advanceTrip(t, 0.1, bakery.length, 4, 4, false);
    expect(t.distance).toBeCloseTo(target);
    expect(t.wait).toBe(4);
    const p = mapPoint(
      bakery.pose(t.distance).position.sub(CENTER).normalize(),
    );
    expect(Math.abs(p.x + 16)).toBeLessThan(2);
    expect(Math.min(Math.abs(p.z + 32), Math.abs(p.z + 13))).toBeLessThan(1);
  }
});

it("brakes before the avatar, waits and resumes without catching up", () => {
  for (const [speed, width, nose] of [[5,1.37,4], [9,.87,2.2], [6,.48,1], [3,.51,1.15]]) {
    const advance = roadDriver(d => bakery.pose(d), speed, width, nose);
    const player = bakery.pose(10).position;
    for (let i = 0; i < 100; i++) advance(player, .1);
    const stopped = advance(player, .1);
    expect(stopped.step).toBe(0);
    expect(stopped.distance).toBeGreaterThan(1);
    expect(stopped.pose.position.distanceTo(player)).toBeGreaterThan(nose);
    const side = new Vector3(width + 1, 0, nose).applyQuaternion(stopped.pose.rotation).add(stopped.pose.position);
    const moving = advance(side, 10);
    expect(moving.step).toBeGreaterThan(0);
    expect(moving.step).toBeLessThan(.1);
  }
});
