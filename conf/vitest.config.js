import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": "src" } },
  test: {
    resultsDir: "docs/test/",
    coverage: {
      provider: "v8",
      reporter: ["html", "json", "text"],
      exclude: [
        "**/**/*.d.ts",
        "**/*.config.js",
        "**/*.spec.js",
        "**/conf/**/*",
        "**/*.test.js",
        "**/docs/**/*.js",
        "**/node_modules/**/*",
      ],
      thresholds: {
        statements: 45,
        branches: 30,
        functions: 40,
        lines: 45,
        perFile: true,
      },
    },
    environment: "jsdom",
    globals: true,
    include: ["**/*.test.js"],
    exclude: ["**/src/index.js", "**/node_modules/**", "**/lib/**/*"],
  },
  webServer: {
    command: "npm run demo:dev",
    port: 3000,
    cwd: "src",
  },
});
