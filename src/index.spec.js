import { describe, it } from "vitest";
import "./async/index.spec.js";
import "./core/index.spec.js";
import "./data/index.spec.js";
import "./dom/index.spec.js";
import "./forms/index.spec.js";
import "./i18n/index.spec.js";
import "./platform/index.spec.js";
import "./reactive/index.spec.js";
import "./resilience/index.spec.js";
import "./services/index.spec.js";
import "./state/index.spec.js";
import "./sync/index.spec.js";
import "./utils/index.spec.js";

/**
 * GenX Test Suite
 * Aggregates and runs all tests from src/**/*.spec.js files.
 * @module GenXTestSuite
  */


// Import all spec files

/**
 * Main GenX test suite
 */
describe("GenX", () => {
  it("should run all module tests", () => {
    expect(globalThis.window).toBeDefined()
  });
});
