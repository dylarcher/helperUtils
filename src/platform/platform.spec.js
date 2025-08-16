import { test, expect } from "@playwright/test";

test.describe("Node Adapter in Browser", () => {
  test("is not applicable in a browser environment", () => {
    // This module is specific to Node.js, so no browser tests are needed.
    expect(true).toBe(true);
  });
});
