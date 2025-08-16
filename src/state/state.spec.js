import { test, expect } from "@playwright/test";

test.describe("Reactive State in Browser", () => {
  test("should update the DOM when state changes", async ({ page }) => {
    await page.goto("./docs/demo/state-test.html");

    await page.evaluate(() => {
      const { state, subscribe } = window.createReactiveState({ count: 0 });
      const countDiv = document.getElementById("count");

      subscribe((newState) => {
        countDiv.textContent = newState.count;
      });

      window.state = state;
    });

    await page.evaluate(() => {
      window.state.count = 5;
    });

    await expect(page.locator("#count")).toHaveText("5");
  });
});
