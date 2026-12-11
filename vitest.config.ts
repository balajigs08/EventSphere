import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  test: {
    setupFiles: ["./test/environment.ts"],
    fileParallelism: false,
    include: ["test/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["server/**/*.ts", "web/src/**/*.{ts,tsx}"],
      exclude: ["server/main.ts", "web/src/main.tsx"],
      reporter: ["text", "json-summary", "html"],
    },
  },
});
