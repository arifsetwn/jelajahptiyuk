// Build a standalone copy for faculty review without a server or WebGL.
import { build } from "vite";
import { writeFile } from "node:fs/promises";
const result = await build({
  build: {
    write: false,
    sourcemap: false,
    lib: {
      entry: "scripts/ums-map-entry.tsx",
      name: "UmsMap",
      formats: ["iife"],
    },
  },
  define: { "process.env.NODE_ENV": '"production"' },
});
const files = [result].flat().flatMap((r) => r.output);
const script = files.find((f) => f.type === "chunk").code;
const css = files
  .filter((f) => f.fileName.endsWith(".css"))
  .map((f) => f.source)
  .join("\n");
await writeFile(
  "docs/denah-ums.html",
  `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Denah kampus UMS</title><style>${css}</style><div id="root"></div><script>${script.replaceAll("</script", "<\\/script")}</script></html>`,
);
const { runInNewContext } = await import("node:vm");
const geo = await build({
  build: {
    write: false,
    sourcemap: false,
    lib: { entry: "src/data/umsLayout.ts", name: "Layout", formats: ["iife"] },
  },
});
const ctx = {};
runInNewContext(
  [geo].flat()[0].output.find((f) => f.type === "chunk").code,
  ctx,
);
const { sites, toLonLat } = ctx.Layout;
await writeFile(
  "docs/tujuan-ums.geojson",
  JSON.stringify(
    {
      type: "FeatureCollection",
      attribution: "© OpenStreetMap contributors · ODbL 1.0",
      features: sites.map(({ id, title, source, way, x, z, note }) => ({
        type: "Feature",
        id,
        properties: { id, title, source, way, note },
        geometry: { type: "Point", coordinates: toLonLat(x, z) },
      })),
    },
    null,
    2,
  ) + "\n",
);
