import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// O SPA é servido pelo Flask em /app durante a migração.
// Em desenvolvimento o Vite fica em /app/ e repassa /api para o Flask.
export default defineConfig({
  base: "/app/",
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
      "/relatorio.pdf": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
  },
});
