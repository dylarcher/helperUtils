import { describe, expect, test, vi } from "vitest";
import { animate, observeMutations } from "./dom.js";
import * as domIndex from "./index.js";

// Mock the DOM environment
global.MutationObserver = vi.fn().mockImplementation((callback) => ({
  observe: vi.fn(),
  disconnect: vi.fn(),
  callback,
}));

global.requestAnimationFrame = vi.fn((callback) => {
  setTimeout(() => callback(performance.now()), 16);
  return 1;
});

global.cancelAnimationFrame = vi.fn();

describe("Document Object Model (DOM)", () => {
  test("observeMutations yields mutations", async () => {
    const mockElement = document.createElement("div");
    const mutations = [{ type: "childList", target: mockElement }];

    // Mock MutationObserver behavior
    let observerCallback;
    global.MutationObserver = vi.fn().mockImplementation((callback) => {
      observerCallback = callback;
      return {
        observe: vi.fn(),
        disconnect: vi.fn(),
      };
    });

    const generator = observeMutations(mockElement);

    // Simulate a mutation being observed
    setTimeout(() => {
      if (observerCallback) {
        observerCallback(mutations);
      }
    }, 10);

    const result = await generator.next();
    expect(result.done).toBe(false);
    // The result should be available when mutations are triggered
  });

  test("animate yields progress from 0 to 1", async () => {
    let frameCallbacks = [];
    let currentTime = 0;

    global.requestAnimationFrame = vi.fn((callback) => {
      frameCallbacks.push(callback);
      return frameCallbacks.length;
    });

    global.performance = {
      now: () => currentTime,
    };

    const generator = animate(100); // 100ms duration

    // Start the animation
    const promise1 = generator.next();

    // Simulate first frame
    currentTime = 0;
    frameCallbacks[0](0);
    const result1 = await promise1;

    expect(result1.value).toBe(0);
    expect(result1.done).toBe(false);

    // Simulate second frame at 50ms
    const promise2 = generator.next();
    currentTime = 50;
    frameCallbacks[1](50);
    const result2 = await promise2;

    expect(result2.value).toBe(0.5);
    expect(result2.done).toBe(false);

    // Simulate final frame at 100ms
    const promise3 = generator.next();
    currentTime = 100;
    frameCallbacks[2](100);
    const result3 = await promise3;

    expect(result3.value).toBe(1);
    expect(result3.done).toBe(false);
  });

  test("index exports all dom modules", () => {
    expect(domIndex).toBeDefined();
    expect(domIndex.animate).toBeDefined();
    expect(domIndex.observeMutations).toBeDefined();
  });
});
