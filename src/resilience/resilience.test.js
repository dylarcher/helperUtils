import { describe, expect, test, vi } from "vitest";
import { CircuitBreaker } from "./circuitBreaker.js";
import * as resilienceIndex from "./index.js";

describe("Resilience Tests", () => {
  describe("CircuitBreaker", () => {
    test("starts in CLOSED state", () => {
      const breaker = new CircuitBreaker();
      expect(breaker.state).toBe("CLOSED");
    });

    test("executes operation when circuit is closed", async () => {
      const breaker = new CircuitBreaker();
      const operation = vi.fn().mockResolvedValue("success");

      const result = await breaker.execute(operation);

      expect(result).toBe("success");
      expect(operation).toHaveBeenCalledOnce();
    });

    test("opens circuit after failure threshold", async () => {
      const breaker = new CircuitBreaker({ failureThreshold: 2 });
      const operation = vi.fn().mockRejectedValue(new Error("failure"));

      // Fail twice to reach threshold
      await expect(breaker.execute(operation)).rejects.toThrow("failure");
      await expect(breaker.execute(operation)).rejects.toThrow("failure");

      expect(breaker.state).toBe("OPEN");
    });

    test("fails fast when circuit is open", async () => {
      const breaker = new CircuitBreaker({ failureThreshold: 1 });
      const operation = vi.fn().mockRejectedValue(new Error("failure"));

      // Fail once to open circuit
      await expect(breaker.execute(operation)).rejects.toThrow("failure");
      expect(breaker.state).toBe("OPEN");

      // Next call should fail fast
      await expect(breaker.execute(operation)).rejects.toThrow(
        "Circuit breaker is OPEN",
      );
    });

    test("transitions to HALF_OPEN after reset timeout", async () => {
      const breaker = new CircuitBreaker({
        failureThreshold: 1,
        resetTimeout: 1, // Very short timeout for testing
      });
      const operation = vi.fn().mockRejectedValue(new Error("failure"));

      // Open the circuit
      await expect(breaker.execute(operation)).rejects.toThrow("failure");
      expect(breaker.state).toBe("OPEN");

      // Wait for reset timeout
      await new Promise((resolve) => setTimeout(resolve, 2));

      // Mock successful operation for half-open state
      operation.mockResolvedValueOnce("success");
      const result = await breaker.execute(operation);

      expect(result).toBe("success");
      expect(breaker.state).toBe("HALF_OPEN");
    });

    test("closes circuit after success threshold in HALF_OPEN state", async () => {
      const breaker = new CircuitBreaker({
        failureThreshold: 1,
        resetTimeout: 1,
        successThreshold: 2,
      });
      const operation = vi.fn();

      // Open the circuit
      operation.mockRejectedValueOnce(new Error("failure"));
      await expect(breaker.execute(operation)).rejects.toThrow("failure");

      // Wait and transition to half-open
      await new Promise((resolve) => setTimeout(resolve, 2));

      // Success threshold operations
      operation.mockResolvedValue("success");
      await breaker.execute(operation);
      await breaker.execute(operation);

      expect(breaker.state).toBe("CLOSED");
    });
  });

  test("index exports all resilience modules", () => {
    expect(resilienceIndex).toBeDefined();
    expect(resilienceIndex.CircuitBreaker).toBeDefined();
  });
});
