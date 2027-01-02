export const ghosts = ["pocong", "kuntilanak"] as const;
export type Ghost = (typeof ghosts)[number];
export const night = (hour: number) => hour >= 19 || hour < 5;
export const preview =
  typeof window !== "undefined" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)
    ? ghosts.find(
        (id) => new URLSearchParams(window.location.search).get("ghost") === id,
      )
    : undefined;

export function chance(_id: Ghost, hour: number) {
  return night(hour) ? 0.8 : 0;
}

// A failed roll cannot be retried by rotating the camera or crossing the
// threshold repeatedly. Leave the block before trying again.
export class Visit {
  private rolled = false;
  private next = 0;
  enter(
    id: Ghost,
    hour: number,
    distance: number,
    facing: boolean,
    now: number,
    roll = Math.random,
  ) {
    if (distance > 27 || !night(hour)) this.rolled = false;
    if (
      !night(hour) ||
      !facing ||
      distance < 8 ||
      distance > 25 ||
      this.rolled ||
      now < this.next
    )
      return false;
    this.rolled = true;
    if (roll() >= chance(id, hour)) return false;
    this.next = now + 90;
    return true;
  }
}
