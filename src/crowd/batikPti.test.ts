import * as T from "three";
import { describe, expect, it } from "vitest";
import {
  batikShirtMask,
  getBatikSkirtGeometry,
  isScarfHijab,
  isScarfLowerTunic,
  prepareBatikGeometry,
  usesBatikPti,
} from "./batikPti";

describe("Batik PTI UMS NPC outfit selection", () => {
  it("always dresses student and scarf NPCs on Prodi PTI and FKIP routes in batik", () => {
    expect(
      usesBatikPti({ role: "student", id: 1, route: { name: "Prodi PTI" } }),
    ).toBe(true);
    expect(
      usesBatikPti({ role: "scarf", id: 3, route: { name: "Gedung C" } }),
    ).toBe(true);
    expect(
      usesBatikPti({ role: "student", id: 5, route: { name: "Gedung E" } }),
    ).toBe(true);
  });

  it("excludes Solo routes and non-student roles from Batik PTI", () => {
    expect(
      usesBatikPti({
        role: "student",
        id: 2,
        route: { name: "Masjid Agung", solo: true },
      }),
    ).toBe(false);
    expect(
      usesBatikPti({ role: "guard", id: 2, route: { name: "Prodi PTI" } }),
    ).toBe(false);
    expect(
      usesBatikPti({ role: "lecturer", id: 2, route: { name: "Prodi PTI" } }),
    ).toBe(false);
  });

  it("assigns Batik PTI to a subset of students across other campus routes", () => {
    expect(
      usesBatikPti({ role: "student", id: 0, route: { name: "Gerbang" } }),
    ).toBe(true);
    expect(
      usesBatikPti({ role: "student", id: 1, route: { name: "Gerbang" } }),
    ).toBe(false);
    expect(
      usesBatikPti({ role: "scarf", id: 4, route: { name: "Siti Walidah" } }),
    ).toBe(true);
  });
});

describe("Batik PTI UMS shirt & hijab vertex classification", () => {
  const rgb = (hex: string) => [
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  ] as const;

  it("isolates student.glb teal shirt while excluding skin, backpack, hair, and pants", () => {
    const [sr, sg, sb] = rgb("#47869a");
    expect(batikShirtMask("student", sr, sg, sb, 1.2, 0.1)).toBe(1);

    const [dr, dg, db] = rgb("#25545f");
    expect(batikShirtMask("student", dr, dg, db, 1.05, 0.05)).toBe(1);

    // Skin
    const [kr, kg, kb] = rgb("#d69273");
    expect(batikShirtMask("student", kr, kg, kb, 1.3, 0.05)).toBe(0);

    // Brown backpack
    const [br, bg, bb] = rgb("#4a3a24");
    expect(batikShirtMask("student", br, bg, bb, 1.2, -0.22)).toBe(0);

    // Dark pants
    const [pr, pg, pb] = rgb("#20201e");
    expect(batikShirtMask("student", pr, pg, pb, 0.82, 0.05)).toBe(0);
  });

  it("isolates scarf.glb upper shirt at normal hem length and marks lower tunic dark", () => {
    const [tr, tg, tb] = rgb("#746739");
    expect(batikShirtMask("scarf", tr, tg, tb, 1.0, 0.1)).toBe(1);

    const [tr2, tg2, tb2] = rgb("#3b3319");
    expect(batikShirtMask("scarf", tr2, tg2, tb2, 0.8, 0.05)).toBe(1);

    // Inner front chest (#182032) is also batik so the shirt looks buttoned
    const [nr, ng, nb] = rgb("#182032");
    expect(batikShirtMask("scarf", nr, ng, nb, 1.1, 0.14)).toBe(1);
    expect(batikShirtMask("scarf", nr, ng, nb, 0.7, 0.14)).toBe(0);
    expect(isScarfLowerTunic(nr, ng, nb, 0.7)).toBe(true);

    // Below hip hem (y < 0.78) is NOT batik, it is recolored as dark lower outfit
    expect(batikShirtMask("scarf", tr, tg, tb, 0.6, 0.05)).toBe(0);
    expect(isScarfLowerTunic(tr, tg, tb, 0.6)).toBe(true);
    expect(isScarfLowerTunic(tr, tg, tb, 0.85)).toBe(false);

    // Skin
    const [kr, kg, kb] = rgb("#be734e");
    expect(batikShirtMask("scarf", kr, kg, kb, 1.1, 0.05)).toBe(0);

    // Terracotta hijab
    const [hr, hg, hb] = rgb("#973d2f");
    expect(batikShirtMask("scarf", hr, hg, hb, 1.4, 0.0)).toBe(0);
    expect(isScarfHijab(hr, hg, hb, 1.4)).toBe(true);
    expect(isScarfHijab(kr, kg, kb, 1.4)).toBe(false);
  });

  it("handles normalized Uint8 COLOR_0 attributes and extends scarf lower tunic into a long skirt", () => {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [0, 1.0, 0.1, 0, 1.45, 0.0, 0, 1.5, 0.08, 0.2, 0.4, 0.15],
        3,
      ),
    );
    // Vertex 0: scarf shirt (#746739), Vertex 1: hijab (#973d2f), Vertex 2: skin (#be734e), Vertex 3: lower skirt hem (#746739 at y=0.40)
    geo.setAttribute(
      "color",
      new T.BufferAttribute(
        new Uint8Array([
          0x74, 0x67, 0x39,
          0x97, 0x3d, 0x2f,
          0xbe, 0x73, 0x4e,
          0x74, 0x67, 0x39,
        ]),
        3,
        true,
      ),
    );

    const prepared = prepareBatikGeometry(geo, "scarf");
    const mask = prepared.getAttribute("aBatik");
    expect(mask.getX(0)).toBe(1);
    expect(mask.getX(1)).toBe(0);
    expect(mask.getX(2)).toBe(0);
    expect(mask.getX(3)).toBe(0);

    // Hijab & skirt recolored dark charcoal, skin preserved
    const col = prepared.getAttribute("color");
    expect(col.getX(1)).toBeLessThan(0.15);
    expect(col.getX(2)).toBeCloseTo(0xbe / 255, 2);
    expect(col.getX(3)).toBeLessThan(0.15);

    // Old open-front cardigan flap is tucked inward inside the closed black skirt
    const pos = prepared.getAttribute("position");
    expect(pos.getX(3)).toBeLessThan(0.2);

    // Closed 360-degree skinned skirt geometry spans ankle (0.12) to hip (0.79) with valid skin weights
    const skirt = getBatikSkirtGeometry();
    const sPos = skirt.getAttribute("position");
    const sW = skirt.getAttribute("skinWeight");
    let minY = Infinity,
      maxY = -Infinity;
    for (let i = 0; i < sPos.count; i++) {
      minY = Math.min(minY, sPos.getY(i));
      maxY = Math.max(maxY, sPos.getY(i));
      const sum = sW.getX(i) + sW.getY(i) + sW.getZ(i) + sW.getW(i);
      expect(sum).toBeCloseTo(1, 5);
    }
    expect(minY).toBeCloseTo(0.12, 2);
    expect(maxY).toBeCloseTo(0.79, 2);
  });
});
