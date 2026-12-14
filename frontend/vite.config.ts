import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "@seed": path.resolve(import.meta.dirname, "../database/seed"),
    },
  },
  server: {
    port: 5173,
    fs: { allow: [".."] },
    // Proxy API + uploaded media to the FastAPI backend during development.
    proxy: {
      "/api": { target: "http://127.0.0.1:8000", changeOrigin: true },
      "/media": { target: "http://127.0.0.1:8000", changeOrigin: true },
      // same paths nginx serves from the API in production (see docs/DEPLOYMENT.md)
      "/sitemap.xml": { target: "http://127.0.0.1:8000", changeOrigin: true, rewrite: () => "/api/v1/sitemap.xml" },
      "/robots.txt": { target: "http://127.0.0.1:8000", changeOrigin: true, rewrite: () => "/api/v1/robots.txt" },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes("node_modules")) {
            if (id.includes("recharts") || id.includes("d3-")) return "charts";
            if (id.includes("framer-motion") || id.includes("motion-")) return "motion";
            if (id.includes("react")) return "react";
          }
        },
      },
    },
  },
});
