import { Bone, Quaternion, SkinnedMesh, Vector3 } from "three";

// Crowd hands point along +/-X in bind pose. Keep the palm down at the desk,
// then rotate it toward the teacher as the arm rises.
export function wristPose(hand: Bone, right: boolean) {
  const rest = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (right ? 1 : -1) * 1.38);
  const raised = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2).multiply(rest);
  const parent = hand.parent!;
  const forearm = hand.position.clone().normalize();
  const fingers = new Vector3();
  const correction = new Quaternion();
  const inverse = new Quaternion();
  const neutral = new Quaternion();
  return (amount: number) => {
    parent.getWorldQuaternion(inverse).invert();
    hand.quaternion.copy(rest).slerp(raised, amount).premultiply(inverse);
    // Limit flexion during transitions as well as the final pose.
    fingers.set(right ? -1 : 1, 0, 0).applyQuaternion(hand.quaternion);
    correction.setFromUnitVectors(fingers, forearm).rotateTowards(neutral, 0.32);
    hand.quaternion.premultiply(correction);
  };
}

// The hoodie GLB bakes the cup and phone into the same mesh as the hands.
// Filter only their palette on hand-bound triangles in this classroom copy.
export function emptyHands(mesh: SkinnedMesh) {
  const geometry = mesh.geometry.clone();
  const { skinIndex, color } = geometry.attributes;
  const hands = ["LeftHand", "RightHand"].map(name =>
    mesh.skeleton.bones.findIndex(b => b.name === name));
  const prop = (i: number) => hands.includes(skinIndex.getX(i)) && color.getX(i) < 0.8;
  const indices: number[] = [];
  const index = geometry.index;
  const at = (i: number) => index ? index.getX(i) : i;
  for (let i = 0; i < (index?.count ?? color.count); i += 3) {
    const a = at(i), b = at(i + 1), c = at(i + 2);
    if (!(prop(a) && prop(b) && prop(c))) indices.push(a, b, c);
  }
  geometry.setIndex(indices);
  return geometry;
}
