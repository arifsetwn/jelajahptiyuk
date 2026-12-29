import * as T from "three";
import { CENTER, WORLD_RADIUS, surfaceFrame } from "../worldGeometry";
import { sunlight } from "../components/MorningLight";

// Draw the articulated silhouette into one mask so overlapping limbs don't
// darken each other. Coordinates are in the local east/south tangent plane.
const segments: [string, string, number][] = [
  ["Hips", "Spine2", 0.33],
  ["LeftArm", "RightArm", 0.22],
  ["Neck", "Head", 0.21],
  ...["Left", "Right"].flatMap((side): [string, string, number][] => [
    [side + "Arm", side + "ForeArm", 0.115],
    [side + "ForeArm", side + "Hand", 0.105],
    [side + "UpLeg", side + "Leg", 0.16],
    [side + "Leg", side + "Foot", 0.12],
    [side + "Foot", side + "ToeBase", 0.115],
  ]),
];
export function bodyShadow(skin: T.SkinnedMesh) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  const map = new T.CanvasTexture(canvas);
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  const geometry = new T.PlaneGeometry(3.6, 3.6, 8, 8)
    .rotateX(-Math.PI / 2)
    .translate(0.65, 0, -0.52);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const r2 = vertices.getX(i) ** 2 + vertices.getZ(i) ** 2;
    vertices.setY(i, Math.sqrt(WORLD_RADIUS ** 2 - r2) - WORLD_RADIUS);
  }
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    color: 0x182030,
  });
  const mesh = new T.Mesh(geometry, material);
  const points = new Map(
    skin.skeleton.bones.map((b) => [b.name, new T.Vector3()]),
  );
  const inverse = new T.Quaternion(),
    up = new T.Vector3();
  const lines = segments.map(([a, b, width]) => ({
    a: points.get(a)!,
    b: points.get(b)!,
    width,
  }));
  const head = points.get("Head")!;
  let elapsed = 1;
  function update(
    root: T.Object3D,
    seated: boolean,
    dt: number,
    distance: number,
    fresh: boolean,
  ) {
    up.subVectors(root.position, CENTER).normalize();
    mesh.quaternion.copy(surfaceFrame(up));
    const level = Math.max(
      0.14, // Clear the raised asphalt and painted crossings.
      root.position.distanceTo(CENTER) -
        WORLD_RADIUS -
        (seated ? 0.43 : 0) +
        0.016,
    );
    mesh.position.copy(CENTER).addScaledVector(up, WORLD_RADIUS + level);
    material.opacity =
      0.36 * T.MathUtils.smoothstep(24 - Math.sqrt(distance), 0, 8);
    elapsed += dt;
    if (!fresh && elapsed < (distance < 100 ? 0.045 : 0.09)) return;
    elapsed = 0;
    root.updateMatrixWorld(true);
    inverse.copy(mesh.quaternion).invert();
    for (const bone of skin.skeleton.bones) {
      const v = points
        .get(bone.name)!
        .setFromMatrixPosition(bone.matrixWorld)
        .sub(mesh.position)
        .applyQuaternion(inverse);
      v.addScaledVector(sunlight, -v.y / sunlight.y);
    }
    const scale = canvas.width / 3.6;
    ctx.setTransform(scale, 0, 0, scale, scale * 1.15, scale * 2.32);
    ctx.clearRect(-2, -3, 5, 5);
    ctx.lineCap = "round";
    ctx.strokeStyle = ctx.fillStyle = "white";
    for (const { a, b, width } of lines) {
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.z);
      ctx.lineTo(b.x, b.z);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(head.x + 0.07, head.z - 0.055, 0.15, 0, 2 * Math.PI);
    ctx.fill();
    map.needsUpdate = true;
  }
  return {
    mesh,
    update,
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
