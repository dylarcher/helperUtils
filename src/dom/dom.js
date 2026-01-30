import { AsyncQueue } from "../async/concurrency.js";
import { features } from "../core/featureDetection.js";

/**
 * Creates an asynchronous generator that yields DOM mutations observed on a target element.
 * Wraps the MutationObserver API.
 * @param {Element} targetElement - The DOM element to observe for mutations.
 * @param {MutationObserverInit} [options] - Configuration options for the MutationObserver.
 * @returns {AsyncGenerator<MutationRecord[], void, unknown>} An async generator yielding mutation records.
 */
export async function* observeMutations(
  targetElement,
  options = { childList: true, subtree: true },
) {
  if (!features.isMutationObserverSupported()) {
    console.warn(
      "MutationObserver not supported. observeMutations will not yield any values.",
    );
    return;
  }

  const queue = new AsyncQueue();
  let observer;

  const callback = (/** @type {MutationRecord[]} */ mutations) => {
    queue.enqueueValue(mutations);
  };

  try {
    observer = new MutationObserver(callback);
    observer.observe(targetElement, options);

    for await (const mutations of queue) {
      yield mutations;
    }
  } finally {
    if (observer) {
      observer.disconnect();
    }

    queue.close();
  }
}

/**
 * Creates an asynchronous generator that yields animation progress on each frame using requestAnimationFrame.
 * Allows for efficient, pausable animations by controlling the iteration.
 * @param {number} duration - The total duration of the animation in milliseconds.
 * @yields {number} The progress of the animation (0 to 1).
 */
export async function* animate(duration) {
  if (!features.isRAFSupported()) {
    console.warn(
      "requestAnimationFrame not supported. animate will yield 1 immediately.",
    );
    yield 1;
    return;
  }

  let startTime = performance.now();
  let requestId = null;

  try {
    while (true) {
      const timestamp = await new Promise((resolve) => {
        requestId = requestAnimationFrame(resolve);
      });

      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);

      yield progress;

      if (progress >= 1) {
        return;
      }
    }
  } finally {
    if (requestId) {
      cancelAnimationFrame(requestId);
    }
  }
}
