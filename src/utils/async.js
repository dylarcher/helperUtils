/**
 * Common async utilities for consistent promise handling and timing operations
 */

/**
 * Creates a Promise that resolves after a specified delay
 * @param {number} ms - Delay in milliseconds
 * @returns {Promise<void>} Promise that resolves after the delay
 */
export function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Creates a Promise that yields control back to the event loop
 * @returns {Promise<void>} Promise that resolves on next tick
 */
export function nextTick() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Wraps a Promise with a timeout, rejecting if it takes too long
 * @param {Promise<any>} promise - The promise to wrap
 * @param {number} timeoutMs - Timeout in milliseconds
 * @param {string} [timeoutMessage] - Custom timeout error message
 * @returns {Promise<any>} Promise that resolves/rejects based on the original promise or timeout
 */
export function withTimeout(
  promise,
  timeoutMs,
  timeoutMessage = "Operation timed out",
) {
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]);
}

/**
 * Executes promises with a timeout and provides information about which completed
 * @param {Promise<any>[]} promises - Array of promises to race
 * @param {number} [timeoutMs] - Optional timeout in milliseconds
 * @returns {Promise<{result?: any, error?: any, index: number, isTimeout: boolean}>} Information about the winning promise
 */
export async function raceWithInfo(promises, timeoutMs) {
  const indexedPromises = promises.map((promise, index) =>
    promise
      .then(
        /** @param {any} result */ (result) => {
          return { result, index, isTimeout: false };
        },
      )
      .catch(
        /** @param {any} error */ (error) => {
          return { error, index, isTimeout: false };
        },
      ),
  );

  if (timeoutMs) {
    const timeoutPromise = delay(timeoutMs).then(() => ({
      error: new Error("Timeout"),
      index: -1,
      isTimeout: true,
    }));
    indexedPromises.push(timeoutPromise);
  }

  return Promise.race(indexedPromises);
}

/**
 * Executes an array of async functions with controlled concurrency
 * @param {Function[]} asyncFunctions - Array of async functions to execute
 * @param {number} [concurrency=3] - Maximum number of concurrent executions
 * @returns {Promise<any[]>} Array of results in the same order as input functions
 */
export async function executeWithConcurrency(asyncFunctions, concurrency = 3) {
  /** @type {any[]} */
  const results = new Array(asyncFunctions.length);
  /** @type {Set<Promise<any>>} */
  const executing = new Set();

  for (let i = 0; i < asyncFunctions.length; i++) {
    const promise = asyncFunctions[i]()
      .then(
        /** @param {any} result */ (result) => {
          results[i] = result;
          executing.delete(promise);
        },
      )
      .catch(
        /** @param {any} error */ (error) => {
          results[i] = Promise.reject(error);
          executing.delete(promise);
        },
      );

    executing.add(promise);

    if (executing.size >= concurrency) {
      await Promise.race(executing);
    }
  }

  // Wait for all remaining promises to complete
  await Promise.all(executing);

  return results;
}

/**
 * Wraps a generator function to automatically yield control periodically
 * @param {GeneratorFunction} generatorFn - The generator function to wrap
 * @param {number} [yieldInterval=1000] - How often to yield control (in iterations)
 * @returns {AsyncGenerator<any, any, unknown>} Async generator that yields control periodically
 */
export async function* withPeriodicYield(generatorFn, yieldInterval = 1000) {
  let count = 0;

  for (const value of generatorFn()) {
    yield value;

    count++;
    if (count % yieldInterval === 0) {
      await nextTick();
    }
  }
}

/**
 * Converts a callback-style function to return a Promise
 * @param {Function} callbackFn - Function that takes a callback as its last parameter
 * @returns {Function} Function that returns a Promise instead of using callbacks
 */
export function promisify(callbackFn) {
  return function (/** @type {any[]} */ ...args) {
    /** @type {any} */
    // @ts-ignore - Dynamic this context is intentional for promisify
    const self = this;
    return new Promise((resolve, reject) => {
      callbackFn.call(
        self,
        ...args,
        (/** @type {any} */ error, /** @type {any} */ result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        },
      );
    });
  };
}

/**
 * Creates a debounced version of an async function
 * @param {Function} asyncFn - The async function to debounce
 * @param {number} delayMs - Debounce delay in milliseconds
 * @returns {Function} Debounced function
 */
export function debounceAsync(asyncFn, delayMs) {
  /** @type {NodeJS.Timeout | undefined} */
  let timeoutId;
  /** @type {Function | undefined} */
  let latestResolve;
  /** @type {Function | undefined} */
  let latestReject;

  return function (/** @type {any[]} */ ...args) {
    /** @type {any} */
    // @ts-ignore - Dynamic this context is intentional for debounceAsync
    const self = this;
    return new Promise((resolve, reject) => {
      if (timeoutId) {
        clearTimeout(timeoutId);

        if (latestReject) {
          latestReject(new Error("Debounced function call cancelled"));
        }
      }

      latestResolve = resolve;
      latestReject = reject;

      timeoutId = setTimeout(async () => {
        try {
          const result = await asyncFn.apply(self, args);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      }, delayMs);
    });
  };
}

/**
 * Creates a throttled version of an async function
 * @param {Function} asyncFn - The async function to throttle
 * @param {number} intervalMs - Throttle interval in milliseconds
 * @returns {Function} Throttled function
 */
export function throttleAsync(asyncFn, intervalMs) {
  let lastCallTime = 0;
  /** @type {NodeJS.Timeout | undefined} */
  let timeoutId;

  return function (/** @type {any[]} */ ...args) {
    /** @type {any} */
    // @ts-ignore - Dynamic this context is intentional for throttleAsync
    const self = this;
    const now = Date.now();
    const timeSinceLastCall = now - lastCallTime;

    if (timeSinceLastCall >= intervalMs) {
      lastCallTime = now;
      return asyncFn.apply(self, args);
    } else {
      return new Promise((resolve, reject) => {
        const remainingTime = intervalMs - timeSinceLastCall;

        if (timeoutId) {
          clearTimeout(timeoutId);
        }

        timeoutId = setTimeout(async () => {
          try {
            lastCallTime = Date.now();
            const result = await asyncFn.apply(self, args);
            resolve(result);
          } catch (error) {
            reject(error);
          }
        }, remainingTime);
      });
    }
  };
}
