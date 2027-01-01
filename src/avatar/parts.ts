import {
  CAP,
  BACKPACK,
  PALETTE,
  type Part,
} from "../components/voxelHeroParts";
import { shades, type Avatar } from "./profile";
export function wardrobe({ hair, hijab, shade, hat, glasses, bag }: Avatar) {
  const parts: Part[] = [];
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    shape?: Part["shape"],
  ) => parts.push({ p: [x, y, z], s: [w, h, d], c, shape });
  const sides = [-1, 1];
  const dark = "#231d24",
    ink = "#17223b",
    cloth = shades[shade];
  if (hijab) {
    if (hat) box(0, 2.03, 0, 0.96, 0.18, 0.84, cloth);
    else box(0, 2.075, -0.02, 0.98, 0.31, 0.91, cloth, "crown");
    box(
      0,
      hat ? 1.68 : 1.65,
      -0.39,
      0.94,
      hat ? 0.68 : 0.62,
      0.16,
      cloth,
      hat ? undefined : "soft",
    );
    for (const i of sides) {
      box(
        0.414 * i,
        hat ? 1.71 : 1.695,
        0.02,
        0.13,
        hat ? 0.57 : 0.54,
        0.79,
        cloth,
        hat ? undefined : "soft",
      );
      box(0.35 * i, 1.43, 0.1, 0.14, 0.16, 0.58, cloth);
    }
    box(0, 1.36, 0.04, 0.77, 0.15, 0.68, cloth);
    if (hijab !== 4) {
      box(0, 1.28, 0.29, 0.68, 0.13, 0.18, cloth);
      if (hijab === 2) box(0.25, 1.08, 0.31, 0.22, 0.4, 0.115, cloth);
      else
        box(
          0,
          hijab === 3 ? 1.11 : 1.19,
          0.29,
          hijab === 3 ? 0.74 : 0.37,
          hijab === 3 ? 0.31 : 0.13,
          0.12,
          cloth,
        );
    }
  } else if (hair !== 8) {
    const c = hair === 4 ? "#352a29" : dark;
    if (hat) box(0, 2.025, 0, 0.84, 0.12, 0.76, c);
    else {
      const height = hair === 4 ? 0.22 : hair === 3 ? 0.35 : 0.3;
      box(
        0,
        1.91 + height / 2,
        0,
        hair === 5 || hair === 7 ? 0.94 : 0.89,
        height,
        0.83,
        c,
        "crown",
      );
    }
    box(0, 1.81, -0.36, 0.8, 0.41, 0.08, c);
    for (const i of sides) {
      box(0.403 * i, 1.9, -0.02, 0.05, 0.21, 0.64, c);
      if (hair === 1 || hair === 5 || hair === 7)
        box(0.216 * i, 1.961, 0.362, 0.3, 0.105, 0.072, c);
      if (hair === 5 || hair === 7)
        box(
          0.417 * i,
          hair === 5 ? 1.61 : 1.73,
          0,
          0.087,
          hair === 5 ? 0.75 : 0.54,
          0.73,
          c,
          hat ? undefined : "soft",
        );
    }
    if (hair === 2) {
      box(-0.12, 1.946, 0.35, 0.52, 0.089, 0.1, c);
      box(0.3, 1.97, 0.36, 0.15, 0.07, 0.08, c);
    }
    if (hair === 3)
      for (let i = -2; i <= 2; i++)
        box(
          i * 0.158,
          1.99 + 0.035 * (i % 2),
          0.35,
          0.155,
          0.134,
          0.112,
          i % 2 ? dark : "#392926",
        );
    if (hair === 0) box(0, 1.966, 0.36, 0.64, 0.065, 0.07, c);
    if (hair === 5 || hair === 7)
      box(
        0,
        bag && hair === 5 ? 1.63 : 1.54,
        -0.46,
        0.75,
        hair === 5 ? (bag ? 0.44 : 0.62) : 0.27,
        0.13,
        c,
      );
    if (hair === 6) {
      box(0, 1.8, -0.46, 0.19, 0.15, 0.17, "#ffbe37");
      box(0, 1.58, -0.59, 0.28, 0.52, 0.21, c);
    }
  }
  const w = hijab ? 1.05 : 0.91;
  if (hat === 1 || hat === 2)
    for (const part of CAP) {
      const [x, y, z] = part.p;
      const [a, b, d] = part.s;
      box(
        x,
        y + 0.032,
        z * (hijab ? 1.14 : 1.08),
        (a * w) / 0.84,
        b,
        d * (hijab ? 1.14 : 1.08),
        hat === 1
          ? part.c
          : part.c === PALETTE.string
            ? "#ffd655"
            : part.c === PALETTE.capTop
              ? "#365190"
              : ink,
      );
    }
  if (hat === 3) {
    box(0, 2.02, 0, w + 0.21, 0.088, 1.08, "#b87d39");
    box(0, 2.16, 0, w, 0.21, 0.91, "#ffe09a");
    box(0, 2.1, 0, w + 0.01, 0.05, 0.92, ink);
  }
  if (hat === 4) {
    box(0, 2.06, 0, w + 0.04, 0.17, 0.95, "#883343");
    box(0, 2.22, 0, w, 0.16, 0.9, "#bf4851");
    box(0, 2.33, 0, w - 0.22, 0.08, 0.71, "#bf4851");
  }
  if (glasses) {
    const c = glasses === 3 ? "#badbe8" : ink;
    box(0, 1.76, 0.417, 0.12, 0.03, 0.027, c);
    for (const i of sides) {
      box(i * 0.344, 1.77, 0.413, 0.105, 0.03, 0.03, c);
      if (!hijab) box(i * 0.398, 1.77, 0.21, 0.026, 0.035, 0.44, c);
      if (glasses === 1) continue;
      for (const j of sides) {
        box(i * 0.169, 1.75 + j * 0.098, 0.414, 0.271, 0.027, 0.029, c);
        box(i * 0.169 + j * 0.123, 1.75, 0.415, 0.027, 0.18, 0.029, c);
      }
      if (glasses === 4)
        box(i * 0.169, 1.75, 0.411, 0.235, 0.18, 0.026, "#283a57");
    }
  }
  if (bag === 1 || bag === 4)
    for (const part of BACKPACK) {
      const [x, y, z] = part.p;
      const [a, b, d] = part.s;
      const outdoor = bag === 4;
      box(
        x,
        y - (z < -0.25 ? 0.07 : 0),
        z,
        a,
        b,
        d,
        outdoor ? (part.c === PALETTE.pack ? "#435542" : "#bea272") : part.c,
      );
    }
  if (bag === 4) {
    box(0, 0.622, -0.4, 0.7, 0.18, 0.36, "#42533e");
    box(0, 1.24, -0.604, 0.78, 0.18, 0.17, "#de884a");
  }
  if (bag === 2 || bag === 3) {
    const tote = bag === 3,
      c = tote ? "#eed8a6" : ink;
    box(0.28, 0.8, -0.37, tote ? 0.42 : 0.5, tote ? 0.59 : 0.32, 0.22, c);
    box(0.28, 0.84, -0.49, 0.24, 0.1, 0.03, tote ? "#377d78" : "#e0b74f");
    if (tote) {
      for (const x of [0.18, 0.35]) box(x, 1.23, -0.32, 0.05, 0.31, 0.08, c);
      box(0.265, 1.36, -0.31, 0.21, 0.05, 0.08, c);
    } else
      for (let i = 0; i < 10; i++)
        box(-0.31 + i * 0.063, 1.33 - i * 0.053, -0.29, 0.109, 0.07, 0.1, c);
  }
  return parts;
}
