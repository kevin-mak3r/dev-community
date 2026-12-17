import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["tests/*.test.tsx"],
    coverage: {
      provider: "v8",
      include: ["components/**/*.{ts,tsx}", "app/**/*.tsx"],
      reporter: ["text", "json-summary"],
      thresholds: { lines: 70, statements: 70, branches: 70, functions: 70 }
    }
  }
});
