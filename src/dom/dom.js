// src/dom/dom.js
import { AsyncQueue } from '../a../core/helpers.jsjs'; // Using AsyncQueue for robust buffering
import { features } from '../core/featureDetection.js';

/**
 * Creates an asynchronous generator that yields DOM mutations observed on a target element.
 * Wraps the MutationObserver API.
 */
export async function* observeMutations(targetElement, options = { childList: true, subtree: true }) {
  if (!features.isMutationObserverSupported()) {
    console.warn("MutationObserver not supported. observeMutations will not yield any values.");
    return;
  }

  // Use AsyncQueue to transform the callback-based API into an async stream
  const queue = new AsyncQueue();
  let observer;

  // Callback function for the MutationObserver
  const callback = (mutations) => {
    queue.enqueueValue(mutations);
  };

  try {
    observer = new MutationObserver(callback);
    observer.observe(targetElement, options);

    // Iterate over the queue indefinitely until the generator is stopped.
    for await (const mutations of queue) {
      yield mutations;
    }

  } finally {
    // Ensure the observer is disconnected when the generator is stopped (e.g., break in for await...of)
    if (observer) {
      observer.disconnect();
    }
    // Close the queue to signal the iterator to finish.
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
    console.warn("requestAnimationFrame not supported. animate will yield 1 immediately.");
    yield 1;
    return;
  }

  let startTime = performance.now();
  let requestId = null;

  try {
    while (true) {
      // Wait for the next animation frame. The promise resolves with the timestamp.
      const timestamp = await new Promise(resolve => {
        requestId = requestAnimationFrame(resolve);
      });

      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);

      yield progress;

      if (progress >= 1) {
        return; // Animation finished
      }
    }
  } finally {
    // Clean up the requestAnimationFrame when the iteration stops (e.g., break in loop)
    if (requestId) {
      cancelAnimationFrame(requestId);
    }
  }
}
