import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    include: ['react', 'react-dom'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) {
            return undefined;
          }

          if (id.includes("@youversion/platform-core")) {
            return "yv-core";
          }

          if (id.includes("@youversion/platform-react-hooks")) {
            return "yv-hooks";
          }

          if (id.includes("@youversion/platform-react-ui")) {
            return "yv-ui";
          }

          if (id.includes("@tanstack/react-query")) {
            return "react-query";
          }

          if (
            id.includes("recharts") ||
            id.includes("d3-") ||
            id.includes("victory-")
          ) {
            return "charts";
          }

          if (id.includes("html2canvas")) {
            return "html2canvas";
          }

          if (id.includes("jspdf") || id.includes("dompurify")) {
            return "pdf-export";
          }

          if (id.includes("@supabase/")) {
            return "supabase";
          }

          return undefined;
        },
      },
    },
  },
}));
