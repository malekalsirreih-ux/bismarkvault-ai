import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  root: "client",
  publicDir: "../public",
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "../dist", emptyOutDir: true, sourcemap: false,
    // The only chunk above the default limit is the pdfjs engine inside
    // unpdf, dynamically imported only when a PDF is uploaded (see
    // App.tsx), so it never weighs down the first screen. The limit is
    // set just above that known lazy chunk; main/vendor chunks remain
    // far below it and would still warn if they grew past it.
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("recharts") || id.includes("d3-") || id.includes("victory-vendor")) return "vendor-charts";
          if (id.includes("unpdf") || id.includes("pdfjs")) return undefined; // PDF engine loads only on PDF upload
          if (id.includes("@tanstack")) return "vendor-query";
          if (id.includes("react") || id.includes("scheduler")) return "vendor-react";
          return "vendor";
        },
      },
    },
  },
  server: { proxy: { "/api": "http://localhost:3000" } },
});
