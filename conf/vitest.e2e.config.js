import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    browser: {
      enabled: true,
      headless: true,
      name: "chromium",
      provider: "playwright",
    },
    include: ["**/*.spec.js"],
  },
  resolve: {
    alias: {
      "@": "src",
    },
  },
});
