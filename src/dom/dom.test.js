import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { animate, observeMutations } from "./dom.js";
import * as domIndex from "./index.js";

describe("Document Object Model (DOM)", () => {
  let mockElement;
  let mockObserver;
  let mockFeatures;

  beforeEach(() => {
    // Mock DOM element
    mockElement = {
      appendChild: vi.fn(),
      removeChild: vi.fn(),
      children: []
    };

    // Mock MutationObserver
    mockObserver = {
      observe: vi.fn(),
      disconnect: vi.fn(),
      takeRecords: vi.fn().mockReturnValue([])
    };

    global.MutationObserver = vi.fn().mockImplementation((callback) => {
      mockObserver.callback = callback;
      return mockObserver;
    });

    // Mock requestAnimationFrame
    global.requestAnimationFrame = vi.fn();
    global.cancelAnimationFrame = vi.fn();
    global.performance = { 
      now: vi.fn().mockReturnValue(0) 
    };

    // Mock features
    mockFeatures = {
      isMutationObserverSupported: vi.fn().mockReturnValue(true),
      isRAFSupported: vi.fn().mockReturnValue(true)
    };

    // Mock the feature detection import - we'll use manual mocking
    vi.doMock("../core/featureDetection.js", () => ({
      features: mockFeatures
    }));
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  describe("observeMutations", () => {
    test("creates MutationObserver and observes element", async () => {
      const generator = observeMutations(mockElement);
      
      // Start the generator
      const iteratorPromise = generator.next();
      
      // Simulate a mutation
      const mockMutations = [{ type: "childList", target: mockElement }];
      mockObserver.callback(mockMutations);
      
      expect(global.MutationObserver).toHaveBeenCalledWith(expect.any(Function));
      expect(mockObserver.observe).toHaveBeenCalledWith(mockElement, { childList: true, subtree: true });
      
      // Clean up
      await generator.return();
      expect(mockObserver.disconnect).toHaveBeenCalled();
    });

    test("uses custom options", async () => {
      const customOptions = { childList: false, attributes: true };
      const generator = observeMutations(mockElement, customOptions);
      
      // Start the generator
      generator.next();
      
      expect(mockObserver.observe).toHaveBeenCalledWith(mockElement, customOptions);
      
      // Clean up
      await generator.return();
    });

    test("handles unsupported MutationObserver gracefully", async () => {
      // Test without feature detection import - simulate unsupported environment
      global.MutationObserver = undefined;
      
      const generator = observeMutations(mockElement);
      const result = await generator.next();

      expect(result.done).toBe(true);
    });

    test("yields mutations when they occur", async () => {
      const generator = observeMutations(mockElement);
      
      // Start the generator and get the first promise
      const firstNext = generator.next();
      
      // Simulate mutations
      const mockMutations1 = [{ type: "childList", target: mockElement }];
      const mockMutations2 = [{ type: "attributes", target: mockElement }];
      
      // Trigger the first set of mutations
      mockObserver.callback(mockMutations1);
      
      const firstResult = await firstNext;
      expect(firstResult.value).toEqual(mockMutations1);
      expect(firstResult.done).toBe(false);
      
      // Get next iteration
      const secondNext = generator.next();
      mockObserver.callback(mockMutations2);
      
      const secondResult = await secondNext;
      expect(secondResult.value).toEqual(mockMutations2);
      expect(secondResult.done).toBe(false);
      
      // Clean up
      await generator.return();
    });

    test("properly disconnects observer on cleanup", async () => {
      const generator = observeMutations(mockElement);
      
      // Start the generator
      generator.next();
      
      // Clean up
      await generator.return();
      
      expect(mockObserver.disconnect).toHaveBeenCalled();
    });
  });

  describe("animate", () => {
    test("creates animation with requestAnimationFrame", async () => {
      const duration = 1000;
      let frameCallback;
      
      global.requestAnimationFrame.mockImplementation((callback) => {
        frameCallback = callback;
        return 123; // Mock request ID
      });
      
      const generator = animate(duration);
      
      // Start the animation
      const firstNext = generator.next();
      
      // Simulate first frame
      global.performance.now.mockReturnValue(0);
      frameCallback(0);
      
      const firstResult = await firstNext;
      expect(firstResult.value).toBe(0); // Progress at start
      expect(firstResult.done).toBe(false);
      
      // Simulate mid-frame
      const secondNext = generator.next();
      global.performance.now.mockReturnValue(500);
      frameCallback(500);
      
      const secondResult = await secondNext;
      expect(secondResult.done).toBe(false);
      
      // Simulate end frame
      const thirdNext = generator.next();
      global.performance.now.mockReturnValue(1000);
      frameCallback(1000);
      
      const thirdResult = await thirdNext;
      expect(thirdResult.value).toBe(1); // Progress at end
      expect(thirdResult.done).toBe(true);
      
      expect(global.requestAnimationFrame).toHaveBeenCalled();
    });

    test("handles unsupported requestAnimationFrame", async () => {
      // Test without requestAnimationFrame
      global.requestAnimationFrame = undefined;

      const generator = animate(1000);
      const result = await generator.next();

      expect(result.value).toBe(1);
      expect(result.done).toBe(true);
    });

    test("cancels animation frame on cleanup", async () => {
      const requestId = 123;
      global.requestAnimationFrame.mockReturnValue(requestId);
      
      const generator = animate(1000);
      
      // Start the animation
      generator.next();
      
      // Cancel early
      await generator.return();
      
      expect(global.cancelAnimationFrame).toHaveBeenCalledWith(requestId);
    });

    test("calculates progress correctly over time", async () => {
      const duration = 2000;
      let frameCallback;
      let startTime = 100;
      
      global.performance.now.mockReturnValue(startTime);
      global.requestAnimationFrame.mockImplementation((callback) => {
        frameCallback = callback;
        return 123;
      });
      
      const generator = animate(duration);
      
      // Start animation (t=0)
      const firstNext = generator.next();
      frameCallback(startTime);
      const firstResult = await firstNext;
      expect(firstResult.value).toBe(0);
      
      // Quarter way through (t=500ms)
      const secondNext = generator.next();
      frameCallback(startTime + 500);
      const secondResult = await secondNext;
      expect(secondResult.value).toBe(0.25);
      
      // Halfway through (t=1000ms)
      const thirdNext = generator.next();
      frameCallback(startTime + 1000);
      const thirdResult = await thirdNext;
      expect(thirdResult.value).toBe(0.5);
      
      // Three quarters through (t=1500ms)
      const fourthNext = generator.next();
      frameCallback(startTime + 1500);
      const fourthResult = await fourthNext;
      expect(fourthResult.value).toBe(0.75);
      
      // End (t=2000ms)
      const fifthNext = generator.next();
      frameCallback(startTime + 2000);
      const fifthResult = await fifthNext;
      expect(fifthResult.value).toBe(1);
      expect(fifthResult.done).toBe(true);
    });

    test("clamps progress to maximum of 1", async () => {
      const duration = 1000;
      let frameCallback;
      let startTime = 0;
      
      global.performance.now.mockReturnValue(startTime);
      global.requestAnimationFrame.mockImplementation((callback) => {
        frameCallback = callback;
        return 123;
      });
      
      const generator = animate(duration);
      
      // Start animation
      const firstNext = generator.next();
      frameCallback(startTime);
      await firstNext;
      
      // Go beyond duration (t=1500ms for 1000ms duration)
      const secondNext = generator.next();
      frameCallback(startTime + 1500);
      const secondResult = await secondNext;
      
      expect(secondResult.value).toBe(1); // Should be clamped to 1
      expect(secondResult.done).toBe(true);
    });

    test("handles zero duration", async () => {
      let frameCallback;
      
      global.requestAnimationFrame.mockImplementation((callback) => {
        frameCallback = callback;
        return 123;
      });
      
      const generator = animate(0);
      
      // Start animation
      const firstNext = generator.next();
      frameCallback(0);
      const firstResult = await firstNext;
      
      expect(firstResult.value).toBe(1); // Should immediately complete
      expect(firstResult.done).toBe(true);
    });
  });

  describe("index exports", () => {
    test("exports all dom modules", () => {
      expect(domIndex).toBeDefined();
      expect(domIndex.animate).toBeDefined();
      expect(domIndex.observeMutations).toBeDefined();
    });
  });
});
