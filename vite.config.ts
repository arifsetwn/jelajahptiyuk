import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";

function modelVersions() {
  const pipeline = createHash("sha256")
    .update(readFileSync("scripts/optimize-assets.mjs"))
    .update(readFileSync("package-lock.json"));
  return Object.fromEntries(readdirSync("public/models", { recursive: true, encoding: "utf8" })
    .filter(name => name.endsWith(".glb"))
    .map(name => [
      name.slice(0, -4).replaceAll("\\", "/"),
      pipeline.copy().update(readFileSync("public/models/" + name)).digest("hex").slice(0, 16),
    ]));
}

export default defineConfig(({ command }) => ({
  define: { "import.meta.env.PTI_MODEL_VERSIONS": JSON.stringify(command === "build" ? modelVersions() : {}) },
  base: "/jelajah/",
  server: {
    proxy: {
      "/api/stats": "http://127.0.0.1:8787",
      "/socket.io": {target:"http://127.0.0.1:8787",ws:true},
      "/api/menfess": {
        target: "http://127.0.0.1:8787",
        headers: { "X-Real-IP": "local" },
      },
    },
  },
  plugins: [react(), tailwindcss()],
  build: {
    target: "es2022",
    sourcemap: true,
  },
}));
