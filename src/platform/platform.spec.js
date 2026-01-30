import { test, expect } from "@playwright/test";

test.describe("Node Adapter in Browser", () => {
  test("is not applicable in a browser environment", () => {
    expect(true).toBe(true);
  });
});
