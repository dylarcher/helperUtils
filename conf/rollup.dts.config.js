import { existsSync } from "fs";
import { resolve } from "path";
import { defineConfig } from "rollup";
import del from "rollup-plugin-delete";
import dts from "rollup-plugin-dts";

/**
 * Creates manual chunks for TypeScript definitions to match the JS build structure
 * Only creates chunks if the corresponding JS file exists
 * @param {string} id - Module identifier
 * @returns {string|null} Chunk name or null for default chunking
 */
const createManualChunks = (id) => {
  // Helper function to check if corresponding JS chunk exists
  const chunkExists = (chunkName) => {
    return existsSync(resolve("lib/internals", `${chunkName}.js`));
  };

  // Core modules that are frequently used together
  if (id.includes("/core/") && chunkExists("core")) {
    return "core";
  }

  // Async-related modules
  if (id.includes("/async/") && chunkExists("async")) {
    return "async";
  }

  // Services and data handling
  if (id.includes("/services/") && chunkExists("services")) {
    return "services";
  }

  // UI-related modules
  if ((id.includes("/dom/") || id.includes("/forms/") || id.includes("/i18n/")) && chunkExists("ui")) {
    return "ui";
  }

  // Utils module
  if (id.includes("/utils/") && chunkExists("utils")) {
    return "utils";
  }

  // Data module
  if (id.includes("/data/") && chunkExists("data")) {
    return "data";
  }

  // Platform module
  if (id.includes("/platform/") && chunkExists("platform")) {
    return "platform";
  }

  // Reactive module
  if (id.includes("/reactive/") && chunkExists("reactive")) {
    return "reactive";
  }

  // Resilience module
  if (id.includes("/resilience/") && chunkExists("resilience")) {
    return "resilience";
  }

  // State module
  if (id.includes("/state/") && chunkExists("state")) {
    return "state";
  }

  // Sync module
  if (id.includes("/sync/") && chunkExists("sync")) {
    return "sync";
  }

  return null;
};

/**
 * Rollup configuration for generating TypeScript definitions to match JS output structure
 * @type {import('rollup').RollupOptions[]}
 */
export default [
  // Main bundle definition
  defineConfig({
    input: "src/index.js",
    output: {
      file: "lib/index.d.ts",
      format: "es",
    },
    plugins: [
      del({
        targets: [
          "lib/**/*.d.ts",
          "lib/**/*.d.ts.map",
          "lib/async",
          "lib/core",
          "lib/data",
          "lib/dom",
          "lib/forms",
          "lib/i18n",
          "lib/platform",
          "lib/reactive",
          "lib/resilience",
          "lib/services",
          "lib/state",
          "lib/sync",
          "lib/utils",
        ],
      }),
      dts({
        include: ["src/**/*.js"],
        exclude: ["src/**/*.spec.js", "src/**/*.test.js"],
        respectExternal: false,
        compilerOptions: {
          allowJs: true,
          declaration: true,
          emitDeclarationOnly: true,
          skipLibCheck: true,
          checkJs: false,
          strict: false,
          noEmit: false,
        },
      }),
    ],
    external: () => false,
  }),
  // Chunked definitions to match internals structure
  defineConfig({
    input: "src/index.js",
    output: {
      dir: "lib/internals",
      format: "es",
      chunkFileNames: "[name].d.ts",
      entryFileNames: "index.d.ts",
      manualChunks: createManualChunks,
    },
    plugins: [
      dts({
        include: ["src/**/*.js"],
        exclude: ["src/**/*.spec.js", "src/**/*.test.js"],
        respectExternal: false,
        compilerOptions: {
          allowJs: true,
          declaration: true,
          emitDeclarationOnly: true,
          skipLibCheck: true,
          checkJs: false,
          strict: false,
          noEmit: false,
        },
      }),
    ],
    external: () => false,
  }),
];
