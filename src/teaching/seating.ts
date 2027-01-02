// Sitting clips use a seat-relative origin. Distances to soles measured on
// the four crowd meshes in both sitting and sitting-talking poses.
const soleDepth = { pupil: 0.355, scarf: 0.368, hoodie: 0.408, student: 0.443 };
export const seatTop = 0.425;
export const deskTop = 0.75;
export const seatOrigin = seatTop + 0.02;
export const seatZ = -0.05;
export function seatedScale(model: keyof typeof soleDepth) {
  return seatOrigin / soleDepth[model];
}
