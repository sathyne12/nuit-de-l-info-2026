import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

/**
 * Build "bibliothèque" : produit dist/virtual-os.js + dist/virtual-os.css.
 * Les import.meta.glob (découverte des applications/widgets) sont résolus ici,
 * ce qui permet d'importer l'OS depuis un hôte qui n'utilise pas Vite (Next.js, etc.).
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: fileURLToPath(new URL("./src/index.ts", import.meta.url)),
      formats: ["es"],
      fileName: () => "virtual-os.js",
      cssFileName: "virtual-os",
    },
    rollupOptions: {
      external: ["react", "react-dom", "react/jsx-runtime", "react-dom/client"],
    },
  },
});
