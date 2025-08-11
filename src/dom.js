// src/dom.js
import { BrowserSupport } from './helpers.js';

/**
 * Creates an asynchronous generator that yields DOM mutations observed on a target element.
 * Wraps the MutationObserver API.
 */
export async function* observeMutations(targetElement, options = { childList: true, subtree: true }) {
  if (!BrowserSupport.isMutationObserverSupported()) {
    console.warn("MutationObserver not supported. observeMutations will not yield any values.");
    return;
  }

  // Use a buffer and resolvers (similar to CSP channel) to transform the callback-based API into an async stream
  const buffer = [];
  const resolvers = [];
  let observer;

  // Callback function for the MutationObserver
  const callback = (mutations) => {
    if (resolvers.length > 0) {
      // If a consumer is waiting, resolve their promise immediately
      const resolve = resolvers.shift();
      resolve(mutations);
    } else {
      // Otherwise, buffer the mutations
      buffer.push(mutations);
    }
  };

  try {
    observer = new MutationObserver(callback);
    observer.observe(targetElement, options);

    while (true) {
      const mutations = await new Promise(resolve => {
        if (buffer.length > 0) {
          // Mutations available in buffer, resolve immediately
          resolve(buffer.shift());
        } else {
          // Wait for new mutations
          resolvers.push(resolve);
        }
      });
      yield mutations;
    }
  } finally {
    // Ensure the observer is disconnected when the generator is stopped (e.g., break in for await...of)
    if (observer) {
      observer.disconnect();
    }
  }
}

/**
 * Creates an asynchronous generator that yields animation progress on each frame using requestAnimationFrame.
 * Allows for efficient, pausable animations by controlling the iteration.
 * @param {number} duration - The total duration of the animation in milliseconds.
 * @yields {number} The progress of the animation (0 to 1).
 */
export async function* animate(duration) {
  if (!BrowserSupport.isRAFSupported()) {
    console.warn("requestAnimationFrame not supported. animate will not function correctly.");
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
