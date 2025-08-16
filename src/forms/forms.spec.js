import { test, expect } from "@playwright/test";

test.describe("FormManager in Browser", () => {
  test("should update state when input changes", async ({ page }) => {
    await page.goto("./docs/demo/forms-test.html");

    await page.evaluate(() => {
      const form = window.createForm({ initialValues: { name: "" } });
      const input = document.getElementById("name-input");
      input.addEventListener("input", (e) => {
        form.setField("name", e.target.value);
      });
      window.form = form;
    });

    await page.fill("#name-input", "hello");

    const formState = await page.evaluate(() => window.form.state);
    expect(formState.values.name).toBe("hello");
    expect(formState.isDirty).toBe(true);
  });
});
