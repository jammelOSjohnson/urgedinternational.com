import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    // Stub CRA test; not maintained and pulls in full App.
    exclude: ["src/App.test.tsx", "node_modules"],
    globals: false,
  },
});
