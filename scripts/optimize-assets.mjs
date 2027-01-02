import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from "@gltf-transform/extensions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import { readFile, writeFile, readdir } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import assert from "node:assert/strict";
import sharp from "sharp";

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder,
});
const totals = { files: 0, webp: 0, before: 0, after: 0, gzipBefore: 0, gzipAfter: 0 };
const gzip = data => gzipSync(data, {level: 9});

// No vertex welding, node pruning or quantization: game code uses named parts,
// vertex colors and local positions. Verify those contracts after decoding.
function signature(doc) {
  const root = doc.getRoot();
  return [
    root.listNodes().map(n => n.getName()),
    root.listAnimations().map(a => [a.getName(), a.listChannels().length]),
    root.listSkins().map(s => s.listJoints().length),
    root.listMeshes().flatMap(m => m.listPrimitives().map(p => [
      p.getIndices()?.getCount(), p.listSemantics().sort().map(k => {
        const a = p.getAttribute(k);
        return [k, a.getCount(), a.getMin([]), a.getMax([])];
      }),
    ])),
  ];
}

for (const name of await readdir("dist/models", {recursive:true})) {
  if (!name.endsWith(".glb")) continue;
  const path = "dist/models/" + name;
  const input = await readFile(path);
  const doc = await io.readBinary(input);
  const original = signature(doc);
  let converted = 0;
  const colors = new Set(doc.getRoot().listMaterials().flatMap(m =>
    [m.getBaseColorTexture(), m.getEmissiveTexture()]));
  for (const tex of doc.getRoot().listTextures()) {
    const bytes = tex.getImage();
    if (!bytes || bytes.length < 8192 || !colors.has(tex)) continue;
    const webp = await sharp(bytes).resize({width:1024,height:1024,fit:"inside",withoutEnlargement:true})
      .webp({quality:88,alphaQuality:100}).toBuffer();
    if (webp.length >= bytes.length) continue;
    doc.createExtension(EXTTextureWebP).setRequired(true);
    tex.setImage(webp).setMimeType("image/webp");
    converted++;
  }
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({method: EXTMeshoptCompression.EncoderMethod.QUANTIZE});
  const candidate = await io.writeBinary(doc);
  const before = gzip(input);
  const after = gzip(candidate);
  const use = after.length < before.length && candidate.length < input.length;
  if (use) {
    assert.deepEqual(signature(await io.readBinary(candidate)), original, name);
    await writeFile(path, candidate);
    totals.files++;
    totals.webp += converted;
  }
  await writeFile(path + ".gz", use ? after : before);
  totals.before += input.length;
  totals.after += use ? candidate.length : input.length;
  totals.gzipBefore += before.length;
  totals.gzipAfter += use ? after.length : before.length;
}
for (const name of await readdir("dist/assets")) {
  if (!/\.(js|css)$/.test(name)) continue;
  const path = "dist/assets/" + name;
  const source = await readFile(path);
  if (source.length > 1024) await writeFile(path + ".gz", gzip(source));
}
console.log("GLB optimization", totals);
