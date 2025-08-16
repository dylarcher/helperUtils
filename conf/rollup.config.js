import babel from "@rollup/plugin-babel";
import commonjs from "@rollup/plugin-commonjs";
import resolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";
import typescript from "@rollup/plugin-typescript";
import { defineConfig } from "rollup";
import del from "rollup-plugin-delete";

/**
 * Creates manual chunks for better code splitting and loading performance
 * @param {string} id - Module identifier
 * @returns {string|null} Chunk name or null for default chunking
 */
const createManualChunks = (id) => {
  // Vendor dependencies
  if (id.includes("node_modules")) {
    return "vendor";
  }

  // Core modules that are frequently used together
  if (id.includes("/core/") || id.includes("/utils/")) {
    return "core";
  }

  // Async-related modules
  if (id.includes("/async/") || id.includes("/reactive/")) {
    return "async";
  }

  // Services and data handling
  if (id.includes("/services/") || id.includes("/data/")) {
    return "services";
  }

  // UI-related modules
  if (id.includes("/dom/") || id.includes("/forms/") || id.includes("/i18n/")) {
    return "ui";
  }

  return null;
};

/**
 * @type {import('rollup').RollupOptions}
 */
export default defineConfig({
  input: "src/index.js",
  output: [
    // ES Module (modern browsers)
    {
      file: "lib/index.mjs",
      format: "es",
      sourcemap: true,
      minifyInternalExports: true,
    },
    // CommonJS (Node.js)
    {
      file: "lib/index.cjs",
      format: "cjs",
      sourcemap: true,
      minifyInternalExports: true,
      exports: "named",
    },
    // UMD (Universal)
    {
      file: "lib/index.umd.js",
      format: "umd",
      name: "GenX",
      sourcemap: true,
      minifyInternalExports: true,
    },
    // AMD (RequireJS)
    {
      file: "lib/index.amd.js",
      format: "amd",
      sourcemap: true,
      minifyInternalExports: true,
    },
    // IIFE (Browser global)
    {
      file: "lib/index.js",
      format: "iife",
      name: "GenX",
      sourcemap: true,
      minifyInternalExports: true,
    },
    // SystemJS (Legacy browsers)
    {
      file: "lib/index.system.js",
      format: "system",
      sourcemap: true,
      minifyInternalExports: true,
    },
    // Modern ES modules with chunking
    {
      dir: "lib/internals",
      format: "es",
      sourcemap: true,
      chunkFileNames: "[name].js",
      entryFileNames: "index.js",
      manualChunks: createManualChunks,
    },
  ],
  plugins: [
    del({ targets: "lib/*" }),
    resolve({
      browser: true,
      preferBuiltins: false,
    }),
    commonjs(),
    typescript({
      tsconfig: "tsconfig.json",
      declaration: false,
      declarationMap: false,
      noEmitOnError: true,
    }),
    babel({
      babelHelpers: "runtime",
      extensions: [".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs"],
      exclude: /node_modules/,
      presets: [
        [
          "@babel/preset-env",
          {
            useBuiltIns: "usage",
            corejs: 3,
            targets: "defaults",
            browserslistEnv: "modern",
            modules: false,
          },
        ],
      ],
      plugins: [
        [
          "@babel/plugin-transform-runtime",
          {
            corejs: 3,
            helpers: true,
            regenerator: true,
          },
        ],
      ],
    }),
    terser({
      compress: {
        drop_console: false,
        drop_debugger: true,
        pure_funcs: ["console.info"],
      },
      mangle: {
        keep_classnames: true,
        keep_fnames: true,
      },
    }),
  ],
  external: (id) => {
    return /^(crypto|fs|path|url|util)$/.test(id);
  },
  preserveEntrySignatures: "strict",
  treeshake: {
    moduleSideEffects: false,
    propertyReadSideEffects: false,
    unknownGlobalSideEffects: false,
  },
});
