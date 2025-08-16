import { test, expect } from "@playwright/test";

test.describe("CircuitBreaker in Browser", () => {
  test("should open after failures and reject subsequent calls", async ({
    page,
  }) => {
    await page.goto("./docs/demo/circuit-breaker-test.html");

    await page.evaluate(() => {
      const breaker = new window.CircuitBreaker({ failureThreshold: 1 });
      let fail = true;
      const operation = async () => {
        if (fail) throw new Error("fail");
        return "success";
      };
      window.breaker = breaker;
      window.operation = operation;
    });

    // First call fails and opens the circuit
    await expect(
      page.evaluate(() => window.breaker.execute(window.operation)),
    ).rejects.toThrow();

    // Second call should be rejected immediately because the circuit is open
    await expect(
      page.evaluate(() => window.breaker.execute(window.operation)),
    ).rejects.toThrow("Circuit breaker is OPEN. Failing fast.");
  });
});
