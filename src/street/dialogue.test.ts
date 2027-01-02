import { it, expect } from "vitest";
import { Vector3 } from "three";
import { Conversation, voices, type Speaker } from "./dialogue";

function setup() {
  const chat = new Conversation();
  const player = new Vector3();
  const point = new Vector3(3, 0, 0);
  const people = new Map<string, Speaker>([["a", { point, voice: voices.becak }]]);
  const poll = (now: number, blocked = false, visible = true) =>
    chat.update(now, player, people, () => visible, blocked);
  return { poll, point, people };
}

it("locks the nearest NPC until expiry despite someone passing closer", () => {
  const { poll, people } = setup();
  const first = poll(0);
  expect(first?.id).toBe("a");
  people.set("b", { point: new Vector3(1, 0, 0), voice: voices.student });
  expect(poll(3)).toEqual(first);
  expect(poll(3.5)).toBeUndefined();
  expect(poll(4.9)).toBeUndefined();
  expect(poll(5)?.id).toBe("b");
});

it("requires both leaving and cooldown before rotating the dialogue", () => {
  const { poll, point } = setup();
  const first = poll(0);
  point.x = 4.4;
  expect(poll(1)).toEqual(first);
  point.x = 4.6;
  expect(poll(2)).toBeUndefined();
  point.x = 2;
  expect(poll(29)).toBeUndefined();
  expect(poll(30)?.text).not.toBe(first?.text);
  expect(poll(65)).toBeUndefined();
});

it("cancels on a modal or Quick Chat without resuming a stale greeting", () => {
  const { poll } = setup();
  expect(poll(0, true)).toBeUndefined();
  expect(poll(1)).toBeDefined();
  expect(poll(2, true)).toBeUndefined();
  expect(poll(10)).toBeUndefined();
});

it("ignores hidden speakers and drops evicted actors", () => {
  const { poll, people } = setup();
  expect(poll(0, false, false)).toBeUndefined();
  expect(poll(1)).toBeDefined();
  people.clear();
  expect(poll(2)).toBeUndefined();
});

it("keeps each voice short and varied", () => {
  for (const [, a, b] of Object.values(voices)) {
    expect(a).not.toBe(b);
    expect(Math.max(a.length, b.length)).toBeLessThanOrEqual(72);
  }
});

it("drops an active greeting when the graduation stage is culled", () => {
  const chat = new Conversation();
  const player = new Vector3();
  const people = new Map<string, Speaker>();
  const poll = (t: number) => chat.update(t, player, people, () => true, false);
  expect(poll(0)).toBeUndefined();
  const point = new Vector3(-27, 0, -51);
  people.set("graduation", { point, voice: voices.graduate });
  expect(poll(1)).toBeUndefined();
  player.copy(point);
  expect(poll(2)?.id).toBe("graduation");
  people.delete("graduation");
  expect(poll(2.1)).toBeUndefined();
});
