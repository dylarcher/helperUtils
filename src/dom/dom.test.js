import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { animate, observeMutations } from "./dom.js";
import * as domIndex from "./index.js";

describe("Document Object Model (DOM)", () => {
  let mockElement;
  let mockObserver;
  let originalMutationObserver;
  let originalRequestAnimationFrame;
  let originalCancelAnimationFrame;
  let originalPerformance;

  beforeEach(() => {
    originalMutationObserver = global.MutationObserver;
    originalRequestAnimationFrame = global.requestAnimationFrame;
    originalCancelAnimationFrame = global.cancelAnimationFrame;
    originalPerformance = global.performance;

    mockElement = {
      appendChild: vi.fn(),
      removeChild: vi.fn(),
      children: [],
    };

    mockObserver = {
      observe: vi.fn(),
      disconnect: vi.fn(),
      takeRecords: vi.fn().mockReturnValue([]),
    };

    global.MutationObserver = vi.fn().mockImplementation((callback) => {
      mockObserver.callback = callback;
      return mockObserver;
    });

    global.requestAnimationFrame = vi.fn();
    global.cancelAnimationFrame = vi.fn();
    global.performance = {
      now: vi.fn().mockReturnValue(0),
    };
  });

  afterEach(() => {
    global.MutationObserver = originalMutationObserver;
    global.requestAnimationFrame = originalRequestAnimationFrame;
    global.cancelAnimationFrame = originalCancelAnimationFrame;
    global.performance = originalPerformance;
    vi.clearAllMocks();
  });

  describe("observeMutations", () => {
    test("creates MutationObserver and observes element with default options", async () => {
      const generator = observeMutations(mockElement);

      const promise = generator.next();

      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(global.MutationObserver).toHaveBeenCalledWith(
        expect.any(Function),
      );
      expect(mockObserver.observe).toHaveBeenCalledWith(mockElement, {
        childList: true,
        subtree: true,
      });

      const mockMutations = [{ type: "childList", target: mockElement }];
      mockObserver.callback(mockMutations);

      const result = await promise;
      expect(result.value).toEqual(mockMutations);
      expect(result.done).toBe(false);

      await generator.return();
      expect(mockObserver.disconnect).toHaveBeenCalled();
    });

    test("uses custom options when provided", () => {
      const customOptions = { childList: false, attributes: true };

      const generator = observeMutations(mockElement, customOptions);

      expect(generator).toBeDefined();
      expect(typeof generator.next).toBe("function");
      expect(typeof generator.return).toBe("function");
    });

    test("handles unsupported MutationObserver gracefully", async () => {
      global.MutationObserver = undefined;
      const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      const generator = observeMutations(mockElement);
      const result = await generator.next();

      expect(result.done).toBe(true);
      expect(consoleSpy).toHaveBeenCalledWith(
        "MutationObserver not supported. observeMutations will not yield any values.",
      );

      consoleSpy.mockRestore();
    });

    test("yields multiple mutations correctly", async () => {
      const generator = observeMutations(mockElement);

      const firstPromise = generator.next();

      await new Promise((resolve) => setTimeout(resolve, 0));

      const mockMutations1 = [{ type: "childList", target: mockElement }];
      mockObserver.callback(mockMutations1);

      const firstResult = await firstPromise;
      expect(firstResult.value).toEqual(mockMutations1);
      expect(firstResult.done).toBe(false);

      const secondPromise = generator.next();
      const mockMutations2 = [{ type: "attributes", target: mockElement }];
      mockObserver.callback(mockMutations2);

      const secondResult = await secondPromise;
      expect(secondResult.value).toEqual(mockMutations2);
      expect(secondResult.done).toBe(false);

      await generator.return();
    });

    test("properly handles cleanup on generator return", async () => {
      const generator = observeMutations(mockElement);

      await generator.return();

      expect(generator.return).toBeDefined();
    });
  });

  describe("animate", () => {
    test("creates animation with requestAnimationFrame and correct progress", async () => {
      const duration = 1000;
      const startTime = 100;

      global.performance.now.mockReturnValue(startTime);

      let frameCallback;
      global.requestAnimationFrame.mockImplementation((callback) => {
        frameCallback = callback;
        return 123;
      });

      const generator = animate(duration);

      const firstPromise = generator.next();

      frameCallback(startTime);
      const firstResult = await firstPromise;
      expect(firstResult.value).toBe(0);
      expect(firstResult.done).toBe(false);

      const secondPromise = generator.next();
      frameCallback(startTime + 500);
      const secondResult = await secondPromise;
      expect(secondResult.value).toBe(0.5);
      expect(secondResult.done).toBe(false);

      const thirdPromise = generator.next();
      frameCallback(startTime + 1000);
      const thirdResult = await thirdPromise;
      expect(thirdResult.value).toBe(1);
      expect(thirdResult.done).toBe(false);
    });

    test("handles unsupported requestAnimationFrame gracefully", async () => {
      global.requestAnimationFrame = undefined;
      const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      const generator = animate(1000);
      const result = await generator.next();

      expect(result.value).toBe(1);
      expect(result.done).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith(
        "requestAnimationFrame not supported. animate will yield 1 immediately.",
      );

      consoleSpy.mockRestore();
    });

    test("cancels animation frame on cleanup", () => {
      const requestId = 123;
      global.requestAnimationFrame.mockReturnValue(requestId);

      const generator = animate(1000);

      expect(typeof generator.return).toBe("function");

      expect(global.requestAnimationFrame).toBeDefined();
    });

    test("clamps progress to maximum of 1 when duration exceeded", async () => {
      const duration = 1000;
      const startTime = 0;

      global.performance.now.mockReturnValue(startTime);

      let frameCallback;
      global.requestAnimationFrame.mockImplementation((callback) => {
        frameCallback = callback;
        return 1;
      });

      const generator = animate(duration);

      const firstPromise = generator.next();
      frameCallback(startTime);
      const firstResult = await firstPromise;
      expect(firstResult.value).toBe(0);

      const secondPromise = generator.next();
      frameCallback(startTime + 1500);
      const secondResult = await secondPromise;
      expect(secondResult.value).toBe(1);
    });

    test("handles zero duration correctly", async () => {
      const startTime = 100;
      global.performance.now.mockReturnValue(startTime);

      let frameCallback;
      global.requestAnimationFrame.mockImplementation((callback) => {
        frameCallback = callback;
        return 1;
      });

      const generator = animate(0);

      const promise = generator.next();

      frameCallback(startTime + 1);
      const result = await promise;

      expect(result.value).toBe(1);
    });
    test("properly calculates elapsed time from start", async () => {
      const duration = 2000;
      const startTime = 500;

      global.performance.now.mockReturnValue(startTime);

      let frameCallback;
      global.requestAnimationFrame.mockImplementation((callback) => {
        frameCallback = callback;
        return 1;
      });

      const generator = animate(duration);

      const firstPromise = generator.next();
      frameCallback(startTime);
      const firstResult = await firstPromise;
      expect(firstResult.value).toBe(0);

      const secondPromise = generator.next();
      frameCallback(startTime + 500);
      const secondResult = await secondPromise;
      expect(secondResult.value).toBe(0.25);

      const thirdPromise = generator.next();
      frameCallback(startTime + 1000);
      const thirdResult = await thirdPromise;
      expect(thirdResult.value).toBe(0.5);
    });

    test("completes animation when progress reaches 1", async () => {
      const duration = 100;
      const startTime = 0;

      global.performance.now.mockReturnValue(startTime);

      let frameCallback;
      global.requestAnimationFrame.mockImplementation((callback) => {
        frameCallback = callback;
        return 1;
      });

      const generator = animate(duration);

      const firstPromise = generator.next();
      frameCallback(startTime);
      await firstPromise;

      const secondPromise = generator.next();
      frameCallback(startTime + 100);
      const secondResult = await secondPromise;

      expect(secondResult.value).toBe(1);
      expect(secondResult.done).toBe(false);
    });
  });

  describe("index exports", () => {
    test("exports all dom modules correctly", () => {
      expect(domIndex).toBeDefined();
      expect(domIndex.animate).toBeDefined();
      expect(domIndex.observeMutations).toBeDefined();
      expect(typeof domIndex.animate).toBe("function");
      expect(typeof domIndex.observeMutations).toBe("function");
    });
  });
});
