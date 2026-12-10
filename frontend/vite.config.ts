import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// O SPA é servido pelo Flask na raiz. Em desenvolvimento o Vite atende / e
// repassa /api para o Flask.
export default defineConfig({
  base: "/",
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
    // O ApexCharts é empacotado junto para funcionar 100% offline no pendrive.
    chunkSizeWarningLimit: 1600,
  },
});
