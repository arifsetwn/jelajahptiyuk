import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "/jelajah/",
  server: {
    proxy: {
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
});
