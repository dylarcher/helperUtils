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
  const chunkExists = (chunkName) => {
    return existsSync(resolve("lib/internals", `${chunkName}.js`));
  };

  if (id.includes("/core/") && chunkExists("core")) {
    return "core";
  }

  if (id.includes("/async/") && chunkExists("async")) {
    return "async";
  }

  if (id.includes("/services/") && chunkExists("services")) {
    return "services";
  }

  if (
    (id.includes("/dom/") || id.includes("/forms/") || id.includes("/i18n/")) &&
    chunkExists("ui")
  ) {
    return "ui";
  }

  if (id.includes("/utils/") && chunkExists("utils")) {
    return "utils";
  }

  if (id.includes("/data/") && chunkExists("data")) {
    return "data";
  }

  if (id.includes("/platform/") && chunkExists("platform")) {
    return "platform";
  }

  if (id.includes("/reactive/") && chunkExists("reactive")) {
    return "reactive";
  }

  if (id.includes("/resilience/") && chunkExists("resilience")) {
    return "resilience";
  }

  if (id.includes("/state/") && chunkExists("state")) {
    return "state";
  }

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
