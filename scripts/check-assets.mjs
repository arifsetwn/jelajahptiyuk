// Production-only regression check. Use the same GLTF loader and decoder as
// Drei. Decode embedded image bytes with Sharp in place of the browser API.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { GLTFLoader, MeshoptDecoder } from "three-stdlib";
import sharp from "sharp";

globalThis.self = globalThis;
// GLTFLoader probes WebP with a one-pixel data URL before loading images.
globalThis.Image = class {
  set src(url) {
    sharp(Buffer.from(url.split(",")[1], "base64")).metadata().then(info => {
      this.height = info.height;
      this.onload();
    }, () => this.onerror());
  }
};
const failures = [];
globalThis.createImageBitmap = async blob => {
  const { width, height } = await sharp(Buffer.from(await blob.arrayBuffer())).metadata();
  assert(width && height);
  return { width, height, close() {} };
};
const loader = new GLTFLoader().setMeshoptDecoder(
  typeof MeshoptDecoder === "function" ? MeshoptDecoder() : MeshoptDecoder,
);
loader.manager.onError = url => failures.push(url);
let count = 0;
for (const file of await readdir("dist/models", {recursive: true})) {
  if (!file.endsWith(".glb")) continue;
  const path = "dist/models/" + file;
  const bytes = await readFile(path);
  assert(gunzipSync(await readFile(path + ".gz")).equals(bytes), path);
  const model = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "",
  );
  assert.equal(failures.length, 0, file);
  assert(model.scene.children.length, file);
  if (/^(crowd|fishing)[/\\]/.test(file)) assert(model.animations.length, file);
  if (file.startsWith("mystery/")) {
    const ghost = model.scene.getObjectByName(file.slice(8,-4));
    assert(ghost?.isMesh && !ghost.isSkinnedMesh && ghost.geometry.attributes.color, file);
    assert(bytes.length <= 250000 && ghost.geometry.index.count <= 9000, file);
  }
  if (file === "riders/pengemudi-ojol.glb") {
    assert(bytes.length <= 300000 && (await readFile(path + ".gz")).length <= 200000);
    for (const budget of [4400, 1200, 280]) {
      const rider = model.scene.getObjectByName("Rider" + budget);
      assert(rider?.isMesh && !rider.isSkinnedMesh && rider.material.map);
      assert(rider.geometry.index.count <= budget * 3 && rider.geometry.attributes.color);
    }
  }
  if (file === "motor-matic-ramping.glb") {
    for (const name of ["WheelFront", "WheelRear"]) assert(model.scene.getObjectByName(name));
  }
  if (file === "becak.glb") {
    for (const name of ["WheelFrontL", "WheelFrontR", "WheelRear", "Crank"])
      assert(model.scene.getObjectByName(name), name);
  }
  for (const mesh of model.scene.getObjectsByProperty("isMesh", true)) {
    mesh.geometry.dispose();
  }
  count++;
}
assert(count > 0);
console.log("Verified production GLBs:", count);
