import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { modelUrl } from "../modelUrl";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type P = [number, number, number];
const ink = "#182437",
  cream = "#fff2d5",
  gold = "#ffbe39",
  red = "#ac3322",
  steel = "#abbcca",
  wood = "#914522",
  teal = "#087978";
// Polyfork CC BY 4.0. Original models and preparation credits in README.md.
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
type Source = { scene: T.Group; animations: T.AnimationClip[] };
export async function loadEventActors() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [vendor, visitor, scarf, lecturer, hoodie] = await Promise.all(
    ["vendor", "visitor", "scarf", "lecturer", "hoodie"].map((id) =>
      loader.loadAsync(
        modelUrl("crowd/" + id),
      ),
    ),
  );
  return { vendor, graduates: [visitor, scarf, lecturer, hoodie] };
}
export function actor(source: Source, clip: string) {
  const scene = clone(source.scene);
  const mesh = scene.children[0] as T.SkinnedMesh;
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.material = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.91,
  });
  const mixer = new T.AnimationMixer(scene);
  const action = mixer.clipAction(
    source.animations.find((a) => a.name === clip)!,
  );
  action.play();
  mixer.update(0.01);
  const bone = (name: string) => mesh.skeleton.getBoneByName(name)!;
  // Transform local targets into world space so turning the cart doesn't change the hand targets.
  function arm(side: string, target: P, leg = false) {
    const shoulder = bone(side + (leg ? "UpLeg" : "Arm")),
      elbow = bone(side + (leg ? "Leg" : "ForeArm")),
      hand = bone(side + (leg ? "Foot" : "Hand"));
    const pos = (node: T.Object3D) => node.getWorldPosition(new T.Vector3());
    const a = pos(shoulder),
      b = pos(elbow),
      c = pos(hand),
      end = scene.localToWorld(new T.Vector3(...target));
    const axis = end.clone().sub(a),
      d = axis.length();
    axis.normalize();
    const reach =
      (a.distanceToSquared(b) - b.distanceToSquared(c) + d * d) / (2 * d);
    const bend = new T.Vector3(
      side === "Left" ? 0.42 : -0.42,
      leg ? 0 : -1,
      leg ? 1 : 0,
    ).transformDirection(scene.matrixWorld);
    bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    const joint = a
      .clone()
      .addScaledVector(axis, reach)
      .addScaledVector(
        bend,
        Math.sqrt(Math.max(0, a.distanceToSquared(b) - reach * reach)),
      );
    function aim(node: T.Bone, child: T.Bone, to: T.Vector3) {
      const from = pos(node);
      const delta = new T.Quaternion().setFromUnitVectors(
        pos(child).sub(from).normalize(),
        to.clone().sub(from).normalize(),
      );
      const parent = node.parent!.getWorldQuaternion(new T.Quaternion());
      node.quaternion.premultiply(
        parent.clone().invert().multiply(delta).multiply(parent),
      );
    }
    const orientation = leg && hand.getWorldQuaternion(new T.Quaternion());
    aim(shoulder, elbow, joint);
    aim(elbow, hand, end);
    if (orientation) hand.quaternion.copy(elbow.getWorldQuaternion(new T.Quaternion()).invert().multiply(orientation));
  }
  return { mesh, scene, mixer, action, arm };
}
// Bake static parts together. Hinges and wheels keep their local pivots.
export function kit(root: T.Group) {
  const pieces: T.BufferGeometry[] = [];
  function add(g: T.BufferGeometry, p: P, c: string, rot: P = [0, 0, 0]) {
    const geo = g.index ? g.toNonIndexed() : g;
    geo
      .applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
      .translate(...p);
    const colors = new Float32Array(geo.attributes.position.count * 3),
      color = new T.Color(c);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    pieces.push(geo);
  }
  const box = (p: P, size: P, c: string, r?: P) =>
    add(new T.BoxGeometry(...size), p, c, r);
  const tube = (
    p: P,
    top: number,
    bottom: number,
    h: number,
    c: string,
    r?: P,
  ) => add(new T.CylinderGeometry(top, bottom, h, 12), p, c, r);
  const oval = (p: P, size: P, c: string) =>
    add(new T.SphereGeometry(1, 10, 8).scale(...size), p, c);
  function rod(a: P, b: P, r: number, c: string) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const g = new T.CylinderGeometry(r, r, v.length(), 7);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        v.normalize(),
      ),
    );
    add(g, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], c);
  }
  function label(
    p: P,
    w: number,
    h: number,
    text: string,
    bg: string,
    fg: string,
  ) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = Math.round((1024 * h) / w);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, canvas.height);
    ctx.fillStyle = fg;
    ctx.font = "900 " + Math.floor(canvas.height * 0.72) + "px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 512, canvas.height * 0.53, 978);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const sign = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
    );
    sign.position.set(...p);
    root.add(sign);
    return sign;
  }
  function finish() {
    const mesh = new T.Mesh(
      mergeGeometries(pieces),
      new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return root;
  }
  return { box, tube, oval, rod, label, finish };
}
function pivot(root: T.Group, name: string, ...pos: P) {
  const group = new T.Group();
  group.name = name;
  group.position.set(...pos);
  root.add(group);
  return group;
}
export const strikes = [0, 0.235, 0.68];
export function bakso(source: Source) {
  const root = new T.Group(),
    k = kit(root);
  k.box([0, 0.626, 0], [1.32, 0.49, 0.66], wood);
  k.box([0, 0.64, 0.337], [1.26, 0.38, 0.025], red);
  k.label([0, 0.714, 0.353], 1.16, 0.195, "BAKSO SOLO", red, cream);
  k.box([0, 0.9, 0], [1.4, 0.075, 0.73], cream);
  for (const s of [-1, 1]) {
    const wheel = pivot(root, "wheel" + s, 0.24, 0.339, s * 0.414),
      w = kit(wheel);
    for (let i = 0; i < 16; i++) {
      const at = (j: number): P => [
        0.31 * Math.sin((j * Math.PI) / 8),
        0.31 * Math.cos((j * Math.PI) / 8),
        0,
      ];
      w.rod(at(i), at(i + 1), 0.033, ink);
      w.rod([0, 0, 0], at(i), 0.009, steel);
    }
    w.tube([0, 0, 0], 0.07, 0.07, 0.11, gold, [Math.PI / 2, 0, 0]);
    w.finish();
    k.rod([-0.58, 0.81, s * 0.24], [-1.2, 1, s * 0.24], 0.024, wood);
    for (const x of [-0.62, 0.62])
      k.box([x, 1.35, s * 0.29], [0.045, 0.86, 0.045], wood);
  }
  k.tube([-0.53, 0.11, 0], 0.11, 0.11, 0.09, ink, [Math.PI / 2, 0, 0]);
  k.rod([-0.53, 0.1, 0], [-0.53, 0.42, 0], 0.045, steel);
  for (const s of [-1, 1])
    k.box([0, 1.82, s * 0.21], [1.57, 0.065, 0.47], red, [s * 0.27, 0, 0]);
  for (let i = 0; i < 10; i++)
    k.box(
      [-0.696 + i * 0.155, 1.69, 0.425],
      [0.155, 0.13, 0.038],
      i % 2 ? cream : red,
    );
  k.box([0.32, 1.28, -0.265], [0.55, 0.67, 0.025], teal);
  for (let j = 0; j < 3; j++) {
    k.box([0.32, 0.97 + j * 0.217, 0], [0.55, 0.025, 0.54], wood);
    for (let i = 0; i < 4; i++)
      k.oval(
        [0.116 + i * 0.135, 1.05 + j * 0.217, 0.15],
        [0.065, 0.066, 0.066],
        ["#c99660", "#f4d18a", "#649437"][j],
      );
  }
  k.tube([-0.31, 1.04, 0], 0.234, 0.224, 0.24, steel);
  k.tube([-0.31, 1.178, 0], 0.065, 0.25, 0.067, "#dce3e5");
  k.tube([-0.31, 1.23, 0], 0.042, 0.042, 0.05, ink);
  const seller = pivot(root, "seller", -1.61, 0, 0);
  seller.rotation.y = Math.PI / 2;
  const person = actor(source, "Walk");
  const spoon = pivot(seller, "spoon", -0.25, 1.17, 0.36),
    sp = kit(spoon);
  sp.rod([0, 0.015, -0.035], [0, -0.15, 0.19], 0.012, steel);
  sp.oval([0, -0.15, 0.19], [0.028, 0.018, 0.045], steel);
  sp.finish();
  k.tube([-0.915, 0.96, 0.25], 0.14, 0.074, 0.115, cream);
  k.tube([-0.915, 1, 0.25], 0.135, 0.13, 0.018, red);
  k.finish();
  seller.add(person.scene);
  return {
    root,
    update(distance: number, secondsSinceStrike = Infinity) {
      for (const s of [-1, 1])
        root.getObjectByName("wheel" + s)!.rotation.z = -distance / 0.339;
      const hit = Math.max(
        ...strikes.map((t) =>
          Math.exp(-((secondsSinceStrike - t) ** 2) / 0.002),
        ),
      );
      spoon.rotation.x = -0.85 * (1 - hit);
      person.mixer.setTime(
        (distance / 1.22) * person.action.getClip().duration,
      );

      person.arm("Left", [0.24, 1.02, 0.35]);
      person.arm("Right", [-0.25, 1.12, 0.29]);
    },
  };
}
export function graduate(i: number, source: Source) {
  const root = new T.Group(),
    k = kit(root),
    sash = ["#187b92", "#ab3252", "#4653ac", "#168458"][i % 4];
  const { mesh, arm, scene, mixer } = actor(source, "Idle");
  arm("Left", [0.19, 0.985, 0.233]);
  arm("Right", [-0.19, 0.95, 0.236]);
  scene.updateMatrixWorld(true);
  // Freeze the posed skin once. All copies share this geometry and its accessories.
  const geo = mesh.geometry.clone(),
    p = geo.attributes.position,
    col = geo.attributes.color;
  const v = new T.Vector3(),
    fabric = new T.Color(ink);
  mesh.computeBoundingBox();
  const height = mesh.boundingBox!.max.y;
  for (let n = 0; n < p.count; n++) {
    mesh.getVertexPosition(n, v);
    p.setXYZ(n, v.x, v.y, v.z);
    if (
      v.y > 0.18 &&
      v.y < height - 0.37 &&
      !(v.y > 0.85 && v.y < 1.13 && v.z > 0.19)
    )
      col.setXYZ(n, fabric.r, fabric.g, fabric.b);
  }
  geo.deleteAttribute("skinIndex");
  geo.deleteAttribute("skinWeight");
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const body = new T.Mesh(geo, mesh.material);
  body.castShadow = true;
  root.add(body);
  mixer.stopAllAction();
  mesh.skeleton.dispose();
  k.tube([0, 0.632, 0], 0.229, 0.338, 0.84, ink);
  k.tube([0, 0.238, 0], 0.336, 0.34, 0.028, sash);
  for (const s of [-1, 1]) {
    k.rod([s * 0.158, height - 0.43, 0.115], [0, 1.084, 0.221], 0.045, sash);
    k.rod([s * 0.13, height - 0.43, 0.144], [0, 1.08, 0.25], 0.009, gold);
  }
  k.tube([0, 1.066, 0.26], 0.043, 0.043, 0.023, gold, [Math.PI / 2, 0, 0]);
  const hat = pivot(root, "mortarboard", 0, height - 0.038, -0.035),
    cap = kit(hat);
  cap.tube([0, 0, 0], 0.158, 0.162, 0.111, ink);
  cap.box([0, 0.064, 0], [0.365, 0.032, 0.365], "#222c43", [0, 0.785, 0]);
  cap.rod([0, 0.085, 0], [0.225, 0.085, 0], 0.009, gold);
  cap.rod([0.225, 0.085, 0], [0.225, -0.132, 0], 0.009, gold);
  cap.tube([0.225, -0.151, 0], 0.014, 0.025, 0.07, gold);
  cap.finish();
  k.rod([-0.28, 0.942, 0.313], [0.28, 0.985, 0.313], 0.043, cream);
  k.rod([-0.034, 0.96, 0.313], [0.034, 0.967, 0.313], 0.046, red);
  return k.finish();
}
export function photoWall() {
  const root = new T.Group(),
    k = kit(root);
  k.box([0, 1.64, 0], [7.6, 3.28, 0.18], "#112658");
  k.label([0, 2.78, 0.105], 5, 0.56, "WISUDA  UMS", "#112658", cream);
  k.label(
    [0, 2.33, 0.105],
    5,
    0.23,
    "UNIVERSITAS MUHAMMADIYAH SURAKARTA",
    "#112658",
    gold,
  );
  for (const s of [-1, 1])
    for (let j = 0; j < 4; j++) {
      k.box([s * (3.05 + j * 0.21), 1.54, 0.121], [0.04, 3, 0.045], gold);
      for (let n = 0; n < 6; n++)
        k.box(
          [s * (3.05 + j * 0.21), 0.34 + n * 0.48, 0.144],
          [0.185, 0.185, 0.044],
          n % 2 ? teal : gold,
          [0, 0, 0.785],
        );
    }
  k.box([0, 0.1, 0.34], [7.84, 0.2, 1.45], "#233a68");
  return k.finish();
}
