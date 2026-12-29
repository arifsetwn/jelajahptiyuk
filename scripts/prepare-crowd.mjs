// node scripts/prepare-crowd.mjs <directory of Polyfork GLBs and anim-*.json>
import fs from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/examples/jsm/utils/BufferGeometryUtils.js";
const dir = process.argv[2];
if (!dir) throw Error("Supply a local asset directory");
const models = {
  student: "student-with-backpack-65d2b4",
  hoodie: "student-in-a-hoodie-7c8223",
  scarf: "cairo-woman-in-a-headscarf-base",
  lecturer: "school-teacher-8b8bfc",
  guard: "civic-security-officer-30b6fb",
  nurse: "hospital-nurse-base",
  visitor: "man-walking-base",
  tourist: "tourist-with-a-backpack-base",
  shopper: "woman-with-shopping-bag-base",
  vendor: "street-vendor-base",
  runner: "riverside-jogger-base",
  pupil: "student-with-a-backpack-base",
};
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
fs.mkdirSync("public/models/crowd", { recursive: true });
for (const [role, id] of Object.entries(models)) {
  const bytes = fs.readFileSync(dir + "/" + id + ".glb");
  const { scene, animations } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
    "",
  );
  const body = scene.getObjectByName("body"),
    parts = [];
  scene.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    if (
      !m.bindMatrix.equals(body.bindMatrix) ||
      m.skeleton.bones.some((b, i) => b !== body.skeleton.bones[i])
    )
      throw Error(id + " skeleton");
    const g = m.geometry;
    // Select hair before batching so matching colours on clothes stay intact.
    if (["garment-hair", "garment-beard", "garment-moustache"].includes(m.name)) {
      const shade = new T.Color(
        ["lecturer", "shopper", "visitor"].includes(role) ? "#30221e" :
        ["runner", "pupil", "guard"].includes(role) ? "#17181c" : "#211b19",
      );
      const colors = g.attributes.color;
      for (let i = 0; i < colors.count; i++) {
        colors.setXYZ(i, shade.r, shade.g, shade.b);
      }
    }
    g.deleteAttribute("normal");
    parts.push(g);
  });
  const geo = mergeVertices(mergeGeometries(parts), 0.00001);
  const color = geo.attributes.color;
  geo.setAttribute(
    "color",
    new T.Uint8BufferAttribute(
      Array.from(color.array, (v) => Math.round(v * 255)),
      color.itemSize,
      true,
    ),
  );
  const mesh = new T.SkinnedMesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      side: T.DoubleSide,
    }),
  );
  mesh.name = role;
  mesh.add(body.skeleton.bones[0]);
  mesh.bind(body.skeleton, body.bindMatrix);
  mesh.userData.source = "https://polyfork.dev/asset/" + id;
  // Rest translations are already in the rig. Retain only hip motion and rotations.
  const clips = animations.map(
    (clip) =>
      new T.AnimationClip(
        clip.name,
        clip.duration,
        clip.tracks.filter(
          (t) => t.name === "Hips.position" || t.name.endsWith(".quaternion"),
        ),
      ),
  );
  for (const file of [
    "talking",
    "agree",
    "phone-call",
    "arms-folded",
    "interact",
    "sitting",
    "sitting-talking",
  ]) {
    const a = JSON.parse(
      fs.readFileSync(dir + "/anim-" + file + ".json", "utf8"),
    );
    const tracks = Object.entries(a.tracks).map(
      ([name, values]) =>
        new T.QuaternionKeyframeTrack(name + ".quaternion", a.times, values),
    );
    const hips = body.skeleton.bones[0].position;
    const sitting = file.startsWith("sitting");
    const offsets = a.hips.map((v, i) =>
      i % 3 === 1
        ? (sitting ? 0.09 : hips.y) + (v - (sitting ? a.hips[1] : 0)) * hips.y
        : i % 3 === 2
          ? hips.z + (v - a.hips[2]) * hips.y
          : v * hips.y,
    );
    tracks.push(new T.VectorKeyframeTrack("Hips.position", a.times, offsets));
    clips.push(new T.AnimationClip(file, -1, tracks));
  }
  for (const clip of clips) {
    for (const track of clip.tracks) {
      const size = track.getValueSize();
      const keep = Array.from(track.times.keys()).filter(
        (i) => i % 3 === 0 || i === track.times.length - 1,
      );
      track.values = track.values.filter((_, i) =>
        keep.includes(Math.floor(i / size)),
      );
      track.times = track.times.filter((_, i) => keep.includes(i));
    }
    clip.optimize();
  }
  const result = await new GLTFExporter().parseAsync(mesh, {
    binary: true,
    animations: clips,
  });
  fs.writeFileSync("public/models/crowd/" + role + ".glb", Buffer.from(result));
  console.log(role, result.byteLength);
}
