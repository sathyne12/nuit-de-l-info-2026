import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  root: path("./game"),
  plugins: [react(), tailwind()],
  resolve: { alias: { "@": path("./src") } },
  optimizeDeps: { include: ["@babylonjs/core/Cameras/camera", "@babylonjs/core/Misc/screenshotTools"] },
  server: { fs: { allow: [path(".")] } },
  build: { outDir: path("./dist-game"), emptyOutDir: true },
});
