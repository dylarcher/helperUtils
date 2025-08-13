

/**
 * Common async utilities for consistent promise handling and timing operations
 */

/**
 * Creates a Promise that resolves after a specified delay
 * @param {number} ms - Delay in milliseconds
 * @returns {Promise<void>} Promise that resolves after the delay
 */
export function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Creates a Promise that yields control back to the event loop
 * @returns {Promise<void>} Promise that resolves on next tick
 */
export function nextTick() {
  return new Promise(resolve => setTimeout(resolve, 0));
}

/**
 * Wraps a Promise with a timeout, rejecting if it takes too long
 * @param {Promise} promise - The promise to wrap
 * @param {number} timeoutMs - Timeout in milliseconds
 * @param {string} [timeoutMessage] - Custom timeout error message
 * @returns {Promise} Promise that resolves/rejects based on the original promise or timeout
 */
export function withTimeout(promise, timeoutMs, timeoutMessage = 'Operation timed out') {
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]);
}

/**
 * Executes promises with a timeout and provides information about which completed
 * @param {Promise[]} promises - Array of promises to race
 * @param {number} [timeoutMs] - Optional timeout in milliseconds
 * @returns {Promise<{result: any, index: number, isTimeout: boolean}>} Information about the winning promise
 */
export async function raceWithInfo(promises, timeoutMs) {
  const indexedPromises = promises.map((promise, index) =>
    promise.then(result => ({ result, index, isTimeout: false }))
      .catch(error => ({ error, index, isTimeout: false }))
  );

  if (timeoutMs) {
    const timeoutPromise = delay(timeoutMs).then(() => ({
      result: null,
      index: -1,
      isTimeout: true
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
  const results = new Array(asyncFunctions.length);
  const executing = new Set();

  for (let i = 0; i < asyncFunctions.length; i++) {
    const promise = asyncFunctions[i]()
      .then(result => {
        results[i] = result;
        executing.delete(promise);
      })
      .catch(error => {
        results[i] = Promise.reject(error);
        executing.delete(promise);
      });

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
 * @returns {AsyncGeneratorFunction} Async generator that yields control periodically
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
  return function (...args) {
    return new Promise((resolve, reject) => {
      callbackFn.call(this, ...args, (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
  };
}

/**
 * Creates a debounced version of an async function
 * @param {Function} asyncFn - The async function to debounce
 * @param {number} delay - Debounce delay in milliseconds
 * @returns {Function} Debounced function
 */
export function debounceAsync(asyncFn, delayMs) {
  let timeoutId;
  let latestResolve, latestReject;

  return function (...args) {
    return new Promise((resolve, reject) => {

      if (timeoutId) {
        clearTimeout(timeoutId);

        if (latestReject) {
          latestReject(new Error('Debounced function call cancelled'));
        }
      }


      latestResolve = resolve;
      latestReject = reject;


      timeoutId = setTimeout(async () => {
        try {
          const result = await asyncFn.apply(this, args);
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
  let timeoutId;

  return function (...args) {
    const now = Date.now();
    const timeSinceLastCall = now - lastCallTime;

    if (timeSinceLastCall >= intervalMs) {
      lastCallTime = now;
      return asyncFn.apply(this, args);
    } else {

      return new Promise((resolve, reject) => {
        const remainingTime = intervalMs - timeSinceLastCall;

        if (timeoutId) {
          clearTimeout(timeoutId);
        }

        timeoutId = setTimeout(async () => {
          try {
            lastCallTime = Date.now();
            const result = await asyncFn.apply(this, args);
            resolve(result);
          } catch (error) {
            reject(error);
          }
        }, remainingTime);
      });
    }
  };
}
