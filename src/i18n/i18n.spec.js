import { test, expect } from "@playwright/test";

test.describe("I18nService in Browser", () => {
  test("should load and translate a key", async ({ page }) => {
    await page.goto("./docs/demo/i18n-test.html");

    await page.evaluate(async () => {
      const loader = async (lang) => {
        if (lang === "es") return { greeting: "Hola" };
        return { greeting: "Hello" };
      };
      const i18n = new window.I18nService({ loader });
      await i18n.loadLanguage("es");
      document.getElementById("greeting").textContent =
        i18n.translate("greeting");
    });

    await expect(page.locator("#greeting")).toHaveText("Hola");
  });
});
