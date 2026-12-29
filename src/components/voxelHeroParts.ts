// Data-driven voxel hero: every body part is a colored box.
// Units match the old capsule character, so colliders and camera framing stay the same.
// Coordinates are relative to the `character` group (feet near y = -0.19, front faces +z).

export type Vec3 = [number, number, number];
export type Part = { p: Vec3; s: Vec3; c: string };

export const PALETTE = {
  skin: "#e9a56f",
  skinShade: "#d58d5a",
  hair: "#46291d",
  cheek: "#ef9c8c",
  mouth: "#7a3a2c",
  eyeWhite: "#fbfbf6",
  pupil: "#14141b",
  // UMS signature teal (tosca)
  cap: "#13a9b7",
  capTop: "#2cc3cf",
  capBrim: "#0b8092",
  hoodie: "#13a9b7",
  hoodieDark: "#0b8092",
  hoodieLight: "#2cc3cf",
  string: "#f1f1ec",
  pants: "#2b3550",
  shoe: "#f3f1ea",
  sole: "#0b8092",
  pack: "#27324f",
  packLight: "#3b4a73",
  packTrim: "#13a9b7",
} as const;

const { skin, skinShade, hair, cheek, mouth, eyeWhite, pupil } = PALETTE;
const sides = [-1, 1] as const;

export const HEAD: Part[] = [
  { p: [0, 1.72, 0], s: [0.78, 0.7, 0.7], c: skin },
  { p: [0, 1.34, 0], s: [0.22, 0.14, 0.22], c: skinShade }, // neck
  // ears
  ...sides.map((x): Part => ({ p: [x * 0.41, 1.68, 0], s: [0.06, 0.16, 0.12], c: skin })),
  // hair: sides, back and fringe peeking out below the cap
  ...sides.map((x): Part => ({ p: [x * 0.395, 1.9, -0.02], s: [0.04, 0.2, 0.5], c: hair })),
  { p: [0, 1.82, -0.36], s: [0.78, 0.38, 0.04], c: hair },
  { p: [0, 1.965, 0.345], s: [0.62, 0.07, 0.05], c: hair },
  // face (front = +z)
  ...sides.flatMap((x): Part[] => [
    { p: [x * 0.17, 1.86, 0.362], s: [0.15, 0.03, 0.03], c: hair }, // eyebrow
    { p: [x * 0.17, 1.75, 0.357], s: [0.13, 0.16, 0.02], c: eyeWhite },
    { p: [x * 0.165, 1.745, 0.369], s: [0.08, 0.14, 0.02], c: pupil },
    { p: [x * 0.185, 1.79, 0.38], s: [0.03, 0.04, 0.01], c: eyeWhite }, // eye highlight
    { p: [x * 0.26, 1.58, 0.353], s: [0.15, 0.1, 0.012], c: cheek },
    { p: [x * 0.06, 1.508, 0.356], s: [0.025, 0.022, 0.012], c: mouth }, // smile corner
  ]),
  { p: [0, 1.65, 0.368], s: [0.05, 0.07, 0.05], c: skinShade }, // nose
  { p: [0, 1.49, 0.356], s: [0.09, 0.022, 0.012], c: mouth },
];

/** Baseball cap: two-tier crown, button on top, flat brim pointing forward (+z). */
export const CAP: Part[] = [
  { p: [0, 2.1, 0], s: [0.84, 0.2, 0.78], c: PALETTE.cap },
  { p: [0, 2.26, 0], s: [0.78, 0.14, 0.72], c: PALETTE.capTop },
  { p: [0, 2.35, 0], s: [0.1, 0.04, 0.1], c: PALETTE.capBrim }, // button
  { p: [0, 1.995, 0.62], s: [0.74, 0.05, 0.46], c: PALETTE.capBrim }, // brim
  { p: [0, 2.17, 0.394], s: [0.2, 0.12, 0.012], c: PALETTE.string }, // front patch
  { p: [0, 2.03, -0.395], s: [0.3, 0.05, 0.012], c: PALETTE.capBrim }, // back strap
];

export const TORSO: Part[] = [
  { p: [0, 1.05, 0], s: [0.78, 0.6, 0.44], c: PALETTE.hoodie },
  { p: [0, 0.7, 0], s: [0.8, 0.1, 0.46], c: PALETTE.hoodieDark }, // ribbed hem
  { p: [0, 0.6, 0], s: [0.78, 0.1, 0.4], c: PALETTE.pants }, // hips
  { p: [0, 0.88, 0.226], s: [0.5, 0.2, 0.02], c: PALETTE.hoodieDark }, // kangaroo pocket
  // hood resting around the neck, thicker at the back
  { p: [0, 1.4, -0.2], s: [0.62, 0.16, 0.2], c: PALETTE.hoodieLight },
  { p: [0, 1.39, 0.17], s: [0.5, 0.08, 0.14], c: PALETTE.hoodieLight },
  { p: [0, 1.39, 0], s: [0.64, 0.1, 0.5], c: PALETTE.hoodieDark },
  // drawstrings (the UMS logo is a textured plane, see VoxelHero)
  ...([-1, 1] as const).map((x): Part => ({ p: [x * 0.1, 1.16, 0.226], s: [0.03, 0.2, 0.02], c: PALETTE.string })),
];

/** Student backpack: body, lid, front pocket, side bottle pocket, handle, and shoulder straps. */
export const BACKPACK: Part[] = [
  { p: [0, 1.0, -0.38], s: [0.64, 0.66, 0.28], c: PALETTE.pack },
  { p: [0, 1.34, -0.38], s: [0.66, 0.08, 0.3], c: PALETTE.packLight }, // lid
  { p: [0, 0.86, -0.54], s: [0.5, 0.28, 0.06], c: PALETTE.packLight }, // front pocket
  { p: [0, 0.99, -0.572], s: [0.5, 0.02, 0.012], c: PALETTE.packTrim }, // zipper line
  { p: [0.35, 0.8, -0.38], s: [0.08, 0.3, 0.2], c: PALETTE.packLight }, // bottle pocket
  { p: [0, 1.41, -0.38], s: [0.14, 0.05, 0.05], c: PALETTE.packTrim }, // handle
  ...([-1, 1] as const).flatMap((x): Part[] => [
    { p: [x * 0.355, 1.37, -0.02], s: [0.07, 0.04, 0.5], c: PALETTE.pack }, // over the shoulder
    { p: [x * 0.355, 1.1, 0.228], s: [0.07, 0.5, 0.02], c: PALETTE.pack }, // down the chest
    { p: [x * 0.355, 0.9, 0.232], s: [0.05, 0.04, 0.012], c: PALETTE.packTrim }, // strap buckle
  ]),
];

/** Arm pivots at the shoulder; mirror x for the left arm. */
export const ARM: Part[] = [
  { p: [0, -0.285, 0], s: [0.27, 0.67, 0.27], c: PALETTE.hoodie }, // long sleeve
  { p: [0, -0.67, 0], s: [0.29, 0.1, 0.29], c: PALETTE.hoodieDark }, // cuff
  { p: [0, -0.82, 0.01], s: [0.22, 0.2, 0.22], c: skin }, // hand
];

/** Leg pivots at the hip. */
export const LEG: Part[] = [
  { p: [0, -0.31, 0], s: [0.34, 0.72, 0.36], c: PALETTE.pants },
  { p: [0, -0.74, 0.06], s: [0.36, 0.14, 0.5], c: PALETTE.shoe },
  { p: [0, -0.84, 0.06], s: [0.38, 0.06, 0.52], c: PALETTE.sole },
];

export const ARM_PIVOT_X = 0.53;
export const ARM_PIVOT_Y = 1.28;
export const LEG_PIVOT_X = 0.2;
export const LEG_PIVOT_Y = 0.68;

/** Small UMS logo on the left chest (viewer's left when facing the character). */
export const LOGO = { p: [-0.22, 1.22, 0.23] as Vec3, width: 0.2, aspect: 320 / 110 };
