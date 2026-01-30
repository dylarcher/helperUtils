import { test, expect } from "@playwright/test";

test.describe("Token Mapper in Browser", () => {
  test("placeholder test", () => {
    expect(true).toBe(true);
  });
});

test.describe("Tokenizer in Browser", () => {
  test("should tokenize a string", async ({ page }) => {
    await page.goto("./docs/demo/tokenizer-test.html");

    const result = await page.evaluate(() => {
      const input = "a = 10;";
      const rules = new Map([
        ["IDENTIFIER", /[a-zA-Z_][a-zA-Z0-9_]*/y],
        ["OPERATOR", /[=;]/y],
        ["NUMBER", /[0-9]+/y],
        ["WHITESPACE", /\s+/y],
      ]);
      const tokens = [...window.tokenize(input, rules)];
      return tokens.filter((t) => t.type !== "WHITESPACE");
    });

    expect(result).toEqual([
      { type: "IDENTIFIER", value: "a", position: 0 },
      { type: "OPERATOR", value: "=", position: 2 },
      { type: "NUMBER", value: "10", position: 4 },
      { type: "OPERATOR", value: ";", position: 6 },
    ]);
  });
});
