// `npx vitest run --config research/live-chart-screen.config.ts`: live-chart-screen.test.tsx only (the app's own tests are those of
// vitest.config.ts, and leave it out)
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react-swc";
import path from "path";

const root = path.resolve(__dirname, "..");
export default defineConfig({
  root,
  plugins: [react()],
  test: { environment: "jsdom", globals: true, setupFiles: [path.resolve(root, "src/test/setup.ts")], include: ["research/live-chart-screen.test.tsx"], testTimeout: 6 * 3_600_000, onUnhandledError: () => false },
  server: { fs: { strict: false } }, // (WORLD may be anywhere)
  resolve: { alias: { "@": path.resolve(root, "./src") } },
});
