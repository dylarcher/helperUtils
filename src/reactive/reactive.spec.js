import { test, expect } from "@playwright/test";

test.describe("Observable in Browser", () => {
  test("should create an observable from a DOM event", async ({ page }) => {
    await page.goto("./docs/demo/observable-test.html");

    await page.evaluate(() => {
      const button = document.getElementById("test-button");
      const output = document.getElementById("output");
      const click$ = window.Observable.fromEvent(button, "click");

      click$.subscribe(() => {
        output.textContent = "Clicked!";
      });
    });

    await page.click("#test-button");

    await expect(page.locator("#output")).toHaveText("Clicked!");
  });
});
