import { expect, test } from "@playwright/test";

test.describe("Async Tools in Browser", () => {
  test("mapAsync should work in the browser", async ({ page }) => {
    await page.goto("./docs/demo/async-test.html");

    const result = await page.evaluate(() => {
      return window.mapAsync([1, 2, 3], (x) => Promise.resolve(x * 2));
    });

    expect(result).toEqual([2, 4, 6]);
  });
});

test.describe("Concurrency in Browser", () => {
  test("placeholder test", () => {
    expect(true).toBe(true);
  });
});

test.describe("CSP in Browser", () => {
  test("placeholder test", () => {
    expect(true).toBe(true);
  });
});
