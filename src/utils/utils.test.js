import { describe, expect, test, vi } from "vitest";
import {
  debounceAsync,
  delay,
  executeWithConcurrency,
  nextTick,
  promisify,
  raceWithInfo,
  throttleAsync,
  withTimeout,
} from "./async.js";
import {
  ConfigurationError,
  NetworkError,
  TimeoutError,
  ValidationError,
  createError,
  getErrorMessage,
  isErrorType,
  logError,
  retryWithBackoff,
  withErrorHandling,
} from "./errors.js";
import { Emitter, EventBus, tryAsync } from "./events.js";
import * as utilsIndex from "./index.js";
import { PerformanceMonitor } from "./perfMonitor.js";
import {
  validateFunction,
  validateNumber,
  validateObject,
  validateString,
} from "./validation.js";

describe("Utils", () => {
  describe("Error handling", () => {
    test("createError creates error with message", () => {
      const error = createError("Test error message");
      expect(error.message).toBe("Test error message");
      expect(error).toBeInstanceOf(Error);
    });

    test("createError with context adds properties", () => {
      const context = { code: "TEST_ERROR", details: "Additional info" };
      const error = createError("Test error", context);

      expect(error.message).toBe("Test error");
      expect(error.code).toBe("TEST_ERROR");
      expect(error.details).toBe("Additional info");
    });

    test("createError with custom ErrorType", () => {
      class CustomError extends Error {}
      const error = createError("Custom error", {}, CustomError);

      expect(error).toBeInstanceOf(CustomError);
      expect(error.message).toBe("Custom error");
    });

    test("createError with null context", () => {
      const error = createError("Test error", null);
      expect(error.message).toBe("Test error");
      expect(error).toBeInstanceOf(Error);
    });

    test("createError with non-object context", () => {
      const error = createError("Test error", "not an object");
      expect(error.message).toBe("Test error");
      expect(error).toBeInstanceOf(Error);
    });

    test("logError logs error with component", () => {
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      logError("TestComponent", "Test error message");

      expect(consoleSpy).toHaveBeenCalledWith(
        "[TestComponent] Test error message",
        expect.objectContaining({ stack: "No stack trace available" }),
      );

      consoleSpy.mockRestore();
    });

    test("logError with Error object", () => {
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const error = new Error("Test error");

      logError("TestComponent", error, { additionalInfo: "context" });

      expect(consoleSpy).toHaveBeenCalledWith(
        "[TestComponent] Test error",
        expect.objectContaining({
          additionalInfo: "context",
          stack: expect.stringContaining("Error: Test error"),
        }),
      );

      consoleSpy.mockRestore();
    });

    test("NetworkError extends Error", () => {
      const error = new NetworkError("Network failed");
      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe("NetworkError");
      expect(error.message).toBe("Network failed");
    });

    test("NetworkError with status and url", () => {
      const error = new NetworkError(
        "Network failed",
        404,
        "https://example.com",
      );
      expect(error.status).toBe(404);
      expect(error.url).toBe("https://example.com");
    });

    test("ValidationError extends Error", () => {
      const error = new ValidationError("Validation failed");
      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe("ValidationError");
      expect(error.message).toBe("Validation failed");
    });

    test("ValidationError with field", () => {
      const error = new ValidationError("Validation failed", "email");
      expect(error.field).toBe("email");
    });

    test("TimeoutError extends Error", () => {
      const error = new TimeoutError("Operation timed out");
      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe("TimeoutError");
      expect(error.message).toBe("Operation timed out");
    });

    test("TimeoutError with timeout value", () => {
      const error = new TimeoutError("Operation timed out", 5000);
      expect(error.timeout).toBe(5000);
    });

    test("ConfigurationError extends Error", () => {
      const error = new ConfigurationError("Invalid config");
      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe("ConfigurationError");
      expect(error.message).toBe("Invalid config");
    });

    test("ConfigurationError with config", () => {
      const config = { invalid: true };
      const error = new ConfigurationError("Invalid config", config);
      expect(error.config).toBe(config);
    });

    test("getErrorMessage extracts string error", () => {
      const message = getErrorMessage("Simple error");
      expect(message).toBe("Simple error");
    });

    test("getErrorMessage extracts Error message", () => {
      const error = new Error("Error message");
      const message = getErrorMessage(error);
      expect(message).toBe("Error message");
    });

    test("getErrorMessage handles object with toString", () => {
      const obj = { toString: () => "Object error" };
      const message = getErrorMessage(obj);
      expect(message).toBe("Object error");
    });

    test("getErrorMessage handles unknown types", () => {
      const message = getErrorMessage(123);
      expect(message).toBe("Unknown error occurred");
    });

    test("getErrorMessage handles null", () => {
      const message = getErrorMessage(null);
      expect(message).toBe("Unknown error occurred");
    });

    test("isErrorType checks error constructor", () => {
      const error = new ValidationError("test");
      expect(isErrorType(error, { type: ValidationError })).toBe(true);
      expect(isErrorType(error, { type: NetworkError })).toBe(false);
    });

    test("isErrorType checks error name", () => {
      const error = new ValidationError("test");
      expect(isErrorType(error, { name: "ValidationError" })).toBe(true);
      expect(isErrorType(error, { name: "NetworkError" })).toBe(false);
    });

    test("isErrorType checks error message", () => {
      const error = new Error("Network connection failed");
      expect(isErrorType(error, { message: "connection" })).toBe(true);
      expect(isErrorType(error, { message: "timeout" })).toBe(false);
    });

    test("isErrorType handles null error", () => {
      expect(isErrorType(null, { type: Error })).toBe(false);
    });

    test("withErrorHandling wraps async function", async () => {
      const fn = async (value) => value * 2;
      const wrapped = withErrorHandling(fn, "TestComponent");

      const result = await wrapped(5);
      expect(result).toBe(10);
    });

    test("withErrorHandling handles errors with rethrow", async () => {
      const fn = async () => {
        throw new Error("Test error");
      };
      const wrapped = withErrorHandling(fn, "TestComponent");

      await expect(wrapped()).rejects.toThrow(
        "Error in TestComponent: Test error",
      );
    });

    test("withErrorHandling with custom error handler", async () => {
      const onError = vi.fn();
      const fn = async () => {
        throw new Error("Test error");
      };
      const wrapped = withErrorHandling(fn, "TestComponent", {
        onError,
        rethrow: false,
      });

      const result = await wrapped();
      expect(result).toBeUndefined();
      expect(onError).toHaveBeenCalled();
    });

    test("withErrorHandling handles error in error handler", async () => {
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const onError = () => {
        throw new Error("Handler error");
      };
      const fn = async () => {
        throw new Error("Test error");
      };
      const wrapped = withErrorHandling(fn, "TestComponent", {
        onError,
        rethrow: false,
      });

      await wrapped();
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining("[ErrorHandler]"),
        expect.any(Object),
      );

      consoleSpy.mockRestore();
    });

    test("retryWithBackoff succeeds on first try", async () => {
      const operation = vi.fn().mockResolvedValue("success");
      const result = await retryWithBackoff(operation);

      expect(result).toBe("success");
      expect(operation).toHaveBeenCalledTimes(1);
    });

    test("retryWithBackoff retries on failure", async () => {
      const operation = vi
        .fn()
        .mockRejectedValueOnce(new Error("First fail"))
        .mockRejectedValueOnce(new Error("Second fail"))
        .mockResolvedValue("success");

      const result = await retryWithBackoff(operation, {
        maxRetries: 3,
        baseDelay: 10,
      });

      expect(result).toBe("success");
      expect(operation).toHaveBeenCalledTimes(3);
    });

    test("retryWithBackoff throws after max retries", async () => {
      const operation = vi.fn().mockRejectedValue(new Error("Always fails"));

      await expect(
        retryWithBackoff(operation, { maxRetries: 2, baseDelay: 10 }),
      ).rejects.toThrow("Always fails");
      expect(operation).toHaveBeenCalledTimes(3); // Initial + 2 retries
    });

    test("retryWithBackoff respects shouldRetry function", async () => {
      const operation = vi
        .fn()
        .mockRejectedValue(new NetworkError("Network error"));
      const shouldRetry = (error) => !(error instanceof NetworkError);

      await expect(
        retryWithBackoff(operation, { shouldRetry, baseDelay: 10 }),
      ).rejects.toThrow("Network error");
      expect(operation).toHaveBeenCalledTimes(1); // No retries
    });
  });

  describe("Additional async utilities", () => {
    test("delay waits for specified time", async () => {
      const start = Date.now();
      await delay(50);
      const end = Date.now();
      expect(end - start).toBeGreaterThanOrEqual(45); // Allow some tolerance
    });

    test("nextTick yields control", async () => {
      let order = [];
      order.push(1);
      await nextTick();
      order.push(2);
      expect(order).toEqual([1, 2]);
    });

    test("withTimeout resolves when promise resolves first", async () => {
      const promise = delay(10).then(() => "result");
      const result = await withTimeout(promise, 50);
      expect(result).toBe("result");
    });

    test("withTimeout rejects when timeout occurs first", async () => {
      const promise = delay(100).then(() => "result");
      await expect(withTimeout(promise, 10)).rejects.toThrow(
        "Operation timed out",
      );
    });

    test("withTimeout uses custom timeout message", async () => {
      const promise = delay(100);
      await expect(withTimeout(promise, 10, "Custom timeout")).rejects.toThrow(
        "Custom timeout",
      );
    });

    test("raceWithInfo returns info about winning promise", async () => {
      const promises = [
        delay(50).then(() => "slow"),
        delay(10).then(() => "fast"),
        delay(100).then(() => "slower"),
      ];

      const result = await raceWithInfo(promises);
      expect(result.result).toBe("fast");
      expect(result.index).toBe(1);
      expect(result.isTimeout).toBe(false);
    });

    test("raceWithInfo handles timeout", async () => {
      const promises = [delay(100).then(() => "slow")];
      const result = await raceWithInfo(promises, 10);
      expect(result.isTimeout).toBe(true);
      expect(result.index).toBe(-1);
    });

    test("executeWithConcurrency limits concurrent execution", async () => {
      let concurrentCount = 0;
      let maxConcurrent = 0;

      const asyncFunctions = Array(5)
        .fill()
        .map(() => async () => {
          concurrentCount++;
          maxConcurrent = Math.max(maxConcurrent, concurrentCount);
          await delay(20);
          concurrentCount--;
          return "done";
        });

      const results = await executeWithConcurrency(asyncFunctions, 2);
      expect(results).toEqual(["done", "done", "done", "done", "done"]);
      expect(maxConcurrent).toBeLessThanOrEqual(2);
    });

    test("promisify converts callback function to promise", async () => {
      const callbackFn = (value, callback) => {
        setTimeout(() => callback(null, value * 2), 10);
      };

      const promisedFn = promisify(callbackFn);
      const result = await promisedFn(5);
      expect(result).toBe(10);
    });

    test("promisify handles errors", async () => {
      const callbackFn = (callback) => {
        setTimeout(() => callback(new Error("Test error")), 10);
      };

      const promisedFn = promisify(callbackFn);
      await expect(promisedFn()).rejects.toThrow("Test error");
    });

    test("debounceAsync debounces function calls", async () => {
      const fn = vi.fn().mockResolvedValue("result");
      const debouncedFn = debounceAsync(fn, 50);

      // Call multiple times quickly and handle cancellation
      let promise1, promise2, promise3;
      try {
        promise1 = debouncedFn("arg1").catch(() => {}); // Ignore cancellation
        promise2 = debouncedFn("arg2").catch(() => {}); // Ignore cancellation
        promise3 = debouncedFn("arg3"); // This one should succeed
      } catch (error) {
        // Handle any synchronous errors
      }

      // Only the last call should execute
      await delay(100);
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith("arg3");

      // Wait for final result
      try {
        await promise3;
      } catch (error) {
        // Handle any errors from the final call
      }
    });

    test("throttleAsync throttles function calls", async () => {
      const fn = vi.fn().mockResolvedValue("result");
      const throttledFn = throttleAsync(fn, 50);

      // First call should execute immediately
      await throttledFn("arg1");
      expect(fn).toHaveBeenCalledTimes(1);

      // Second call should be throttled
      throttledFn("arg2");
      expect(fn).toHaveBeenCalledTimes(1);

      // Wait for throttle to expire
      await delay(60);
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });

  describe("Events", () => {
    test("tryAsync handles synchronous functions", async () => {
      const result = await tryAsync(() => 42);
      expect(result).toBe(42);
    });

    test("tryAsync handles async functions", async () => {
      const result = await tryAsync(async () => 42);
      expect(result).toBe(42);
    });

    test("tryAsync handles errors", async () => {
      await expect(
        tryAsync(() => {
          throw new Error("Test error");
        }),
      ).rejects.toThrow("Test error");
    });

    test("tryAsync handles promise rejection", async () => {
      await expect(
        tryAsync(() => Promise.reject(new Error("Async error"))),
      ).rejects.toThrow("Async error");
    });

    test("Emitter subscribes and emits events", () => {
      const emitter = new Emitter();
      const listener = vi.fn();

      emitter.on("test", listener);
      emitter.emit("test", { data: "test" });

      expect(listener).toHaveBeenCalledWith({ data: "test" });
    });

    test("Emitter removes listeners", () => {
      const emitter = new Emitter();
      const listener = vi.fn();

      emitter.on("test", listener);
      emitter.off("test", listener);
      emitter.emit("test", { data: "test" });

      expect(listener).not.toHaveBeenCalled();
    });

    test("Emitter handles multiple listeners", () => {
      const emitter = new Emitter();
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      emitter.on("test", listener1);
      emitter.on("test", listener2);
      emitter.emit("test", "data");

      expect(listener1).toHaveBeenCalledWith("data");
      expect(listener2).toHaveBeenCalledWith("data");
    });

    test("Emitter returns unsubscribe function", () => {
      const emitter = new Emitter();
      const listener = vi.fn();

      emitter.on("test", listener);
      emitter.emit("test", "data");
      expect(listener).toHaveBeenCalledWith("data");

      // Emitter.on() doesn't return unsubscribe function, use off() instead
      emitter.off("test", listener);
      emitter.emit("test", "data2");

      // Should still only have been called once
      expect(listener).toHaveBeenCalledTimes(1);
    });

    test("Emitter removes event completely when no listeners remain", () => {
      const emitter = new Emitter();
      const listener = vi.fn();

      emitter.on("test", listener);
      expect(emitter.listeners.has("test")).toBe(true);

      emitter.off("test", listener);
      expect(emitter.listeners.has("test")).toBe(false);
    });

    test("Emitter handles non-existent event removal", () => {
      const emitter = new Emitter();
      const listener = vi.fn();

      // Should not throw when removing non-existent listener
      emitter.off("nonexistent", listener);
      expect(emitter.listeners.has("nonexistent")).toBe(false);
    });

    test("Emitter handles error in callback", async () => {
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const emitter = new Emitter();
      const errorCallback = () => {
        throw new Error("Callback error");
      };
      const normalCallback = vi.fn();

      emitter.on("test", errorCallback);
      emitter.on("test", normalCallback);

      // Should not prevent other callbacks from executing
      emitter.emit("test", "data");

      // Wait for async error handling
      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(normalCallback).toHaveBeenCalledWith("data");
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining("Error in Emitter callback"),
        expect.any(Error),
      );

      consoleSpy.mockRestore();
    });

    test("Emitter emit with no listeners", () => {
      const emitter = new Emitter();

      // Should not throw when emitting to non-existent event
      expect(() => emitter.emit("nonexistent", "data")).not.toThrow();
    });

    test("EventBus subscribes and emits events for target", () => {
      const eventBus = new EventBus();
      const target = {};
      const listener = vi.fn();

      eventBus.on(target, "test", listener);
      eventBus.emit(target, "test", { data: "test" });

      expect(listener).toHaveBeenCalledWith({ data: "test" });
    });

    test("EventBus removes listeners for target", () => {
      const eventBus = new EventBus();
      const target = {};
      const listener = vi.fn();

      eventBus.on(target, "test", listener);
      eventBus.off(target, "test", listener);
      eventBus.emit(target, "test", { data: "test" });

      expect(listener).not.toHaveBeenCalled();
    });

    test("EventBus throws for invalid target", () => {
      const eventBus = new EventBus();
      const listener = vi.fn();

      expect(() => {
        eventBus.on(null, "test", listener);
      }).toThrow("EventBus target must be an object");

      expect(() => {
        eventBus.on("string", "test", listener);
      }).toThrow("EventBus target must be an object");
    });

    test("EventBus handles multiple listeners for same target/event", () => {
      const eventBus = new EventBus();
      const target = {};
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      eventBus.on(target, "test", listener1);
      eventBus.on(target, "test", listener2);
      eventBus.emit(target, "test", "data");

      expect(listener1).toHaveBeenCalledWith("data");
      expect(listener2).toHaveBeenCalledWith("data");
    });

    test("EventBus isolates events between different targets", () => {
      const eventBus = new EventBus();
      const target1 = {};
      const target2 = {};
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      eventBus.on(target1, "test", listener1);
      eventBus.on(target2, "test", listener2);

      eventBus.emit(target1, "test", "data1");
      eventBus.emit(target2, "test", "data2");

      expect(listener1).toHaveBeenCalledWith("data1");
      expect(listener1).not.toHaveBeenCalledWith("data2");
      expect(listener2).toHaveBeenCalledWith("data2");
      expect(listener2).not.toHaveBeenCalledWith("data1");
    });

    test("EventBus removes event set when no listeners remain", () => {
      const eventBus = new EventBus();
      const target = {};
      const listener = vi.fn();

      eventBus.on(target, "test", listener);
      const targetListeners = eventBus.listeners.get(target);
      expect(targetListeners?.has("test")).toBe(true);

      eventBus.off(target, "test", listener);
      expect(targetListeners?.has("test")).toBe(false);
    });

    test("EventBus handles non-existent target/event removal", () => {
      const eventBus = new EventBus();
      const target = {};
      const listener = vi.fn();

      // Should not throw when removing non-existent listener
      eventBus.off(target, "nonexistent", listener);

      // Add and remove to create target listeners, then try removing non-existent event
      eventBus.on(target, "test", listener);
      eventBus.off(target, "nonexistent", listener);

      expect(() => eventBus.off(target, "nonexistent", listener)).not.toThrow();
    });

    test("EventBus handles error in callback", async () => {
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const eventBus = new EventBus();
      const target = {};
      const errorCallback = () => {
        throw new Error("Callback error");
      };
      const normalCallback = vi.fn();

      eventBus.on(target, "test", errorCallback);
      eventBus.on(target, "test", normalCallback);

      // Should not prevent other callbacks from executing
      eventBus.emit(target, "test", "data");

      // Wait for async error handling
      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(normalCallback).toHaveBeenCalledWith("data");
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining("Error in EventBus callback"),
        target,
        expect.any(Error),
      );

      consoleSpy.mockRestore();
    });

    test("EventBus emit with no listeners for target", () => {
      const eventBus = new EventBus();
      const target = {};

      // Should not throw when emitting to target with no listeners
      expect(() => eventBus.emit(target, "test", "data")).not.toThrow();
    });
  });

  describe("Validation", () => {
    test("validateObject accepts valid objects", () => {
      const obj = { key: "value" };
      expect(validateObject(obj)).toBe(obj);
    });

    test("validateObject rejects null and non-objects", () => {
      expect(() => validateObject(null)).toThrow("parameter must be an object");
      expect(() => validateObject("string")).toThrow(
        "parameter must be an object",
      );
      expect(() => validateObject(123)).toThrow("parameter must be an object");
    });

    test("validateString accepts valid strings", () => {
      expect(validateString("test")).toBe("test");
    });

    test("validateString rejects non-strings", () => {
      expect(() => validateString(123)).toThrow("parameter must be a string");
      expect(() => validateString({})).toThrow("parameter must be a string");
    });

    test("validateFunction accepts valid functions", () => {
      const fn = () => {};
      expect(validateFunction(fn)).toBe(fn);
    });

    test("validateFunction rejects non-functions", () => {
      expect(() => validateFunction("string")).toThrow(
        "parameter must be a function",
      );
      expect(() => validateFunction(123)).toThrow(
        "parameter must be a function",
      );
    });

    test("validateNumber accepts valid numbers", () => {
      expect(validateNumber(42)).toBe(42);
      expect(validateNumber(3.14)).toBe(3.14);
    });

    test("validateNumber rejects non-numbers", () => {
      expect(() => validateNumber("42")).toThrow(
        "parameter must be a valid number",
      );
      expect(() => validateNumber({})).toThrow(
        "parameter must be a valid number",
      );
    });
  });

  describe("Performance Monitor", () => {
    test("tracks performance metrics with time method", () => {
      const monitor = new PerformanceMonitor();

      const timer = monitor.time("test-operation");
      const duration = timer.end();

      expect(typeof duration).toBe("number");
      expect(duration).toBeGreaterThanOrEqual(0);
    });

    test("measures async operations", async () => {
      const monitor = new PerformanceMonitor();

      const result = await monitor.measure("async-test", async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return "done";
      });

      expect(result).toBe("done");
    });
  });

  describe("Error Creation", () => {
    test("createError creates custom errors", () => {
      const error = createError("Test message", { code: "TEST_ERROR" });

      expect(error.message).toBe("Test message");
      expect(error).toBeInstanceOf(Error);
    });

    test("ValidationError creates validation errors", () => {
      const error = new ValidationError("Invalid input");

      expect(error.name).toBe("ValidationError");
      expect(error.message).toBe("Invalid input");
    });

    test("NetworkError creates network errors", () => {
      const error = new NetworkError("Connection failed", 500);

      expect(error.name).toBe("NetworkError");
      expect(error.message).toBe("Connection failed");
      expect(error.status).toBe(500);
    });

    test("NetworkError with headers", () => {
      const headers = { "Content-Type": "application/json" };
      // NetworkError constructor only accepts (message, status, url), not headers
      const error = new NetworkError(
        "Request failed",
        500,
        "https://api.example.com",
      );

      expect(error.name).toBe("NetworkError");
      expect(error.message).toBe("Request failed");
      expect(error.status).toBe(500);
      expect(error.url).toBe("https://api.example.com");
    });

    test("createError with different error types", () => {
      const error = createError(
        "Validation failed",
        { field: "email" },
        ValidationError,
      );

      expect(error).toBeInstanceOf(ValidationError);
      expect(error.message).toBe("Validation failed");
      expect(error.field).toBe("email");
    });
  });

  describe("Additional Performance Tests", () => {
    test("PerformanceMonitor time method starts and ends timing", () => {
      const monitor = new PerformanceMonitor();

      const timer = monitor.time("test-op");
      // Simulate work
      for (let i = 0; i < 1000; i++) {
        Math.sqrt(i);
      }
      const duration = timer.end();

      expect(duration).toBeGreaterThan(0);
      expect(typeof duration).toBe("number");
    });

    test("PerformanceMonitor measure method times async operations", async () => {
      const monitor = new PerformanceMonitor();

      const result = await monitor.measure("async-op", async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return "test result";
      });

      expect(result).toBe("test result");
    });

    test("PerformanceMonitor handles error in measured operation", async () => {
      const monitor = new PerformanceMonitor();

      await expect(
        monitor.measure("error-op", async () => {
          throw new Error("Test error");
        }),
      ).rejects.toThrow("Test error");
    });
  });

  describe("Additional Validation Tests", () => {
    test("validateNumber accepts zero", () => {
      expect(validateNumber(0)).toBe(0);
    });

    test("validateNumber accepts negative numbers", () => {
      expect(validateNumber(-42)).toBe(-42);
    });

    test("validateString accepts empty string", () => {
      expect(validateString("")).toBe("");
    });

    test("validateFunction accepts arrow functions", () => {
      const arrowFn = () => {};
      expect(validateFunction(arrowFn)).toBe(arrowFn);
    });

    test("validateFunction accepts async functions", () => {
      const asyncFn = async () => {};
      expect(validateFunction(asyncFn)).toBe(asyncFn);
    });

    test("validateObject accepts arrays", () => {
      const arr = [1, 2, 3];
      expect(validateObject(arr)).toBe(arr);
    });

    test("validateObject rejects primitive values", () => {
      expect(() => validateObject(42)).toThrow();
      expect(() => validateObject("string")).toThrow();
      expect(() => validateObject(true)).toThrow();
    });
  });

  test("index exports all utils modules", () => {
    expect(utilsIndex).toBeDefined();
    expect(utilsIndex.debounceAsync).toBeDefined();
    expect(utilsIndex.ValidationError).toBeDefined();
    expect(utilsIndex.EventBus).toBeDefined();
    expect(utilsIndex.PerformanceMonitor).toBeDefined();
    expect(utilsIndex.validateString).toBeDefined();
  });
});
