import { defineConfig } from "rollup";
import dts from "rollup-plugin-dts";

/**
 * Rollup configuration for generating TypeScript definitions
 * @type {import('rollup').RollupOptions}
 */
export default defineConfig({
  input: "src/index.js",
  output: {
    file: "src/types/index.d.ts",
    format: "es",
  },
  plugins: [
    dts({
      include: ["src/**/*.js"],
      exclude: ["src/**/*.spec.js", "src/**/*.test.js"],

      respectExternal: false,

      tsconfig: "conf/tsconfig.types.json",
    }),
  ],
  external: () => false,
});
