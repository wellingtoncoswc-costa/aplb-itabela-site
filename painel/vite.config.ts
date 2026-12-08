import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// O painel é servido pelo Worker em /painel. Em desenvolvimento, a API e o site vêm do `wrangler dev` (porta 8787).
export default defineConfig({
  base: "/painel/",
  plugins: [react(), tailwindcss()],
  build: { outDir: "dist", emptyOutDir: true },
  server: {
    proxy: {
      "/api": "http://localhost:8787",
      "/midia": "http://localhost:8787",
      "/assets": "http://localhost:8787",
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    css: false,
  },
});
