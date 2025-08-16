import { test, expect } from "@playwright/test";

test.describe("DOM utils in Browser", () => {
  test("observeMutations should detect childList changes", async ({ page }) => {
    await page.goto("./docs/demo/dom-test.html");

    const mutationsDetected = page.evaluate(async () => {
      const target = document.getElementById("test-element");
      const mutationPromise = new Promise((resolve) => {
        (async () => {
          for await (const mutations of window.observeMutations(target)) {
            resolve(mutations.length > 0);
            break; // Only need the first mutation
          }
        })();
      });
      target.appendChild(document.createElement("div"));
      return mutationPromise;
    });

    await expect(mutationsDetected).resolves.toBe(true);
  });

  test("animate should progress over time", async ({ page }) => {
    await page.goto("./docs/demo/dom-test.html");

    const progressValues = await page.evaluate(async () => {
      const values = [];
      for await (const p of window.animate(100)) {
        values.push(p);
      }
      return values;
    });

    expect(progressValues.length).toBeGreaterThan(1);
    expect(progressValues[0]).toBe(0);
    expect(progressValues[progressValues.length - 1]).toBe(1);
  });
});
