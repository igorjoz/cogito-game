import { localRooms } from "./scripts/local.mjs";
import { defineConfig } from "vite";
export default defineConfig({
  test: { include: ["src/**/*.test.ts"] },
  server: { watch: { ignored: ["**/release/**"] } },
  plugins: process.env.VITEST ? [] : [localRooms],
  optimizeDeps: { include: ["three", "gsap"] },
  build: {
    rollupOptions: {
      output: { manualChunks: { three: ["three"], animation: ["gsap"] } },
    },
  },
});
