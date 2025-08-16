import { describe, expect, test } from "vitest";
import * as GenX from "./index.js";

/**
 * Tests for the main GenX library entry point
 */
describe("GenX Library Index", () => {
  test("exports all core modules", () => {
    expect(GenX.core).toBeDefined();
    expect(typeof GenX.core).toBe("object");
    expect(GenX.core).not.toBeNull();
  });

  test("exports all async modules", () => {
    expect(GenX.async).toBeDefined();
    expect(typeof GenX.async).toBe("object");
    expect(GenX.async).not.toBeNull();
  });

  test("exports all data modules", () => {
    expect(GenX.data).toBeDefined();
    expect(typeof GenX.data).toBe("object");
    expect(GenX.data).not.toBeNull();
  });

  test("exports all DOM modules", () => {
    expect(GenX.dom).toBeDefined();
    expect(typeof GenX.dom).toBe("object");
    expect(GenX.dom).not.toBeNull();
  });

  test("exports all forms modules", () => {
    expect(GenX.forms).toBeDefined();
    expect(typeof GenX.forms).toBe("object");
    expect(GenX.forms).not.toBeNull();
  });

  test("exports all i18n modules", () => {
    expect(GenX.i18n).toBeDefined();
    expect(typeof GenX.i18n).toBe("object");
    expect(GenX.i18n).not.toBeNull();
  });

  test("exports all platform modules", () => {
    expect(GenX.platform).toBeDefined();
    expect(typeof GenX.platform).toBe("object");
    expect(GenX.platform).not.toBeNull();
  });

  test("exports all reactive modules", () => {
    expect(GenX.reactive).toBeDefined();
    expect(typeof GenX.reactive).toBe("object");
    expect(GenX.reactive).not.toBeNull();
  });

  test("exports all resilience modules", () => {
    expect(GenX.resilience).toBeDefined();
    expect(typeof GenX.resilience).toBe("object");
    expect(GenX.resilience).not.toBeNull();
  });

  test("exports all services modules", () => {
    expect(GenX.services).toBeDefined();
    expect(typeof GenX.services).toBe("object");
    expect(GenX.services).not.toBeNull();
  });

  test("exports all state modules", () => {
    expect(GenX.state).toBeDefined();
    expect(typeof GenX.state).toBe("object");
    expect(GenX.state).not.toBeNull();
  });

  test("exports all sync modules", () => {
    expect(GenX.sync).toBeDefined();
    expect(typeof GenX.sync).toBe("object");
    expect(GenX.sync).not.toBeNull();
  });

  test("exports all utils modules", () => {
    expect(GenX.utils).toBeDefined();
    expect(typeof GenX.utils).toBe("object");
    expect(GenX.utils).not.toBeNull();
  });

  test("library structure is consistent", () => {
    // Test that the main export is an object with expected properties
    expect(typeof GenX).toBe("object");
    expect(GenX).not.toBeNull();
    
    // Verify all expected module exports exist
    const expectedModules = [
      "async", "core", "data", "dom", "forms", 
      "i18n", "platform", "reactive", "resilience", 
      "services", "state", "sync", "utils"
    ];
    
    expectedModules.forEach(moduleName => {
      expect(GenX[moduleName]).toBeDefined();
      expect(typeof GenX[moduleName]).toBe("object");
    });
  });

  test("no unexpected exports", () => {
    const exportKeys = Object.keys(GenX);
    const expectedModules = [
      "async", "core", "data", "dom", "forms", 
      "i18n", "platform", "reactive", "resilience", 
      "services", "state", "sync", "utils"
    ];
    
    // Should only export the expected modules
    expect(exportKeys.sort()).toEqual(expectedModules.sort());
  });

  test("modules contain expected functionality", () => {
    // Test a few key exports from each module to ensure they're properly loaded
    expect(GenX.core.LRUCache).toBeDefined();
    expect(GenX.async.debounceAsync).toBeDefined();
    expect(GenX.data.tokenize).toBeDefined();
    expect(GenX.dom.animate).toBeDefined();
    expect(GenX.forms.FormManager).toBeDefined();
    expect(GenX.i18n.I18nService).toBeDefined();
    expect(GenX.platform.createNodeWorker).toBeDefined();
    expect(GenX.reactive.Observable).toBeDefined();
    expect(GenX.resilience.CircuitBreaker).toBeDefined();
    expect(GenX.services.SecureKeyManager).toBeDefined();
    expect(GenX.state.createReactiveState).toBeDefined();
    expect(GenX.sync.higherVersionWins).toBeDefined();
    expect(GenX.utils.validateObject).toBeDefined();
  });
});
