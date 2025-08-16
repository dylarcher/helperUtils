import { defineConfig } from "rollup";
import dts from "rollup-plugin-dts";

/**
 * Rollup configuration for generating TypeScript definitions
 * @type {import('rollup').RollupOptions}
 */
export default defineConfig({
  input: "src/index.js", // Entry point with JSDoc comments
  output: {
    file: "src/types/index.d.ts",
    format: "es",
  },
  plugins: [
    dts({
      // Include all JS files except test files
      include: ["src/**/*.js"],
      exclude: ["src/**/*.spec.js", "src/**/*.test.js"],
      // Generate standalone definitions without imports
      respectExternal: false,
      // Use the existing tsconfig for type generation
      tsconfig: "conf/tsconfig.types.json",
    }),
  ],
  external: () => false, // Bundle everything into a single file
});
