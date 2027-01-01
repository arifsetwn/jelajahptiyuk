import { describe, it, expect } from "vitest";
import { initial, validName, validAvatar, options } from "./profile";
import { wardrobe } from "./parts";
describe("Avatar PTI", () => {
  it("validates names and rejects broken saved styles", () => {
    expect(validName("Ayu PTI")).toBe(true);
    expect(validName("a".repeat(16))).toBe(true);
    for (const name of ["", "a".repeat(17), "@arti", "A.d.min", "<script>"])
      expect(validName(name)).toBe(false);
    const profile = { ...initial, name: "Budi" };
    expect(validAvatar(profile)).toBe(true);
    expect(validAvatar({ ...profile, bag: -1 })).toBe(false);
    expect(validAvatar({ ...profile, hijab: 1.5 })).toBe(false);
    expect(validAvatar({ ...profile, hat: options.hat.length })).toBe(false);
  });
  it("hides hair under hijab and removes optional items", () => {
    const bare = { ...initial, hat: 0, bag: 0, hair: 8 };
    expect(wardrobe(bare)).toEqual([]);
    for (const [hijab] of options.hijab.entries()) {
      if (hijab)
        expect(wardrobe({ ...bare, hijab })).toEqual(
          wardrobe({ ...bare, hijab, hair: 5 }),
        );
    }
  });
});
