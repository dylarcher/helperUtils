/**
 * @template T, R
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {function(T): Promise<R>|R} transformFn
 * @returns {AsyncGenerator<R, void, unknown>}
 */
async function* mapAsyncGenerator(iterable, transformFn) {
  for await (const item of iterable) {
    yield await transformFn(item);
  }
}

/**
 * Maps array items asynchronously and returns an array
 * @template T, R
 * @param {T[]} array
 * @param {function(T): Promise<R>|R} transformFn
 * @returns {Promise<R[]>}
 */
async function mapAsync(array, transformFn) {
  const results = [];
  for (const item of array) {
    results.push(await transformFn(item));
  }
  return results;
}

/**
 * Lazily filters items in an async iterable based on an asynchronous predicate function.
 * @template T
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {function(T): Promise<boolean>|boolean} predicateFn
 * @returns {AsyncGenerator<T, void, unknown>}
 */
async function* filterAsyncGenerator(iterable, predicateFn) {
  for await (const item of iterable) {
    if (await predicateFn(item)) {
      yield item;
    }
  }
}

/**
 * Filters array items asynchronously and returns an array
 * @template T
 * @param {T[]} array
 * @param {function(T): Promise<boolean>|boolean} predicateFn
 * @returns {Promise<T[]>}
 */
async function filterAsync(array, predicateFn) {
  const results = [];
  for (const item of array) {
    if (await predicateFn(item)) {
      results.push(item);
    }
  }
  return results;
}

/**
 * Lazily takes the first 'count' items from an async iterable.
 * @template T
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {number} count
 * @returns {AsyncGenerator<T, void, unknown>}
 */
async function* takeAsync(iterable, count) {
  let i = 0;
  for await (const item of iterable) {
    if (i >= count) {
      return;
    }
    yield item;
    i++;
  }
}

/**
 * Combines mapAsync and flatten for async streams.
 * @template T, R
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {function(T): Promise<AsyncIterable<R>|Iterable<R>|R>|AsyncIterable<R>|Iterable<R>|R} mapFn
 * @returns {AsyncGenerator<R, void, unknown>}
 */
/**
 * @template T, R
 * @param {AsyncIterable<T> | Iterable<T>} iterable
 * @param {(item: T) => Promise<R> | R} mapFn
 * @returns {AsyncGenerator<R, void, unknown>}
 */
async function* flatMapAsync(iterable, mapFn) {
  for await (const item of iterable) {
    const result = await mapFn(item);

    if (
      result &&
      /** @type {any} */ /** @type {any} */ (result[Symbol.asyncIterator] ||
        /** @type {any} */ result[Symbol.iterator])
    ) {
      for await (const subItem of /** @type {any} */ result) {
        yield subItem;
      }
    } else if (result !== undefined && result !== null) {
      yield /** @type {any} */ result;
    }
  }
}

/**
 * Helper function to create a delay.
 * @param {number} ms - The delay in milliseconds
 * @returns {Promise<void>}
 */
const delay$1 = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Debounces an async iterable, yielding a value only after a specified time has passed without another value arriving.
 * @template T
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {number} ms
 * @returns {AsyncGenerator<T, void, unknown>}
 */
async function* debounceAsync$1(iterable, ms) {
  let iterator;
  if (typeof iterable === "object" && iterable !== null) {
    const asyncIter = Reflect.get(iterable, Symbol.asyncIterator);
    const syncIter = Reflect.get(iterable, Symbol.iterator);
    if (typeof asyncIter === "function") {
      iterator = asyncIter.call(iterable);
    } else if (typeof syncIter === "function") {
      iterator = syncIter.call(iterable);
    } else {
      throw new TypeError("Provided value is not iterable");
    }
  } else {
    throw new TypeError("Provided value is not iterable");
  }
  let pending = null;
  let lastValue;
  let timer;
  let finished = false;
  while (!finished) {
    if (!pending) {
      pending = iterator.next();
    }
    let race = [pending];
    let timerPromise = new Promise((resolve) => {
      timer = setTimeout(() => resolve({ timeout: true }), ms);
    });
    race.push(timerPromise);
    let result = await Promise.race(race);
    if (result && result.timeout) {
      if (lastValue !== undefined) {
        yield lastValue;
        lastValue = undefined;
      }
      continue;
    }
    clearTimeout(timer);
    pending = null;
    if (result.done) {
      if (lastValue !== undefined) {
        yield lastValue;
      }
      finished = true;
      break;
    }
    lastValue = result.value;
    // If next value comes before timeout, keep updating lastValue
    // Only yield when timeout occurs or iterator is done
  }
}

/**
 * Throttles an async iterable, yielding a value at most once every specified interval.
 * (Rate limiting).
 * @template T
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {number} ms
 * @returns {AsyncGenerator<T, void, unknown>}
 */
async function* throttleAsync$1(iterable, ms) {
  let lastYieldTime = 0;
  for await (const item of iterable) {
    const now = Date.now();
    if (now - lastYieldTime >= ms) {
      yield item;
      lastYieldTime = now;
    }
  }
}

/**
 * Fetches paginated data from an API until all pages are retrieved.
 * @template T
 * @param {string} initialUrl
 * @param {function(Response, T): Promise<string|null>|string|null} getNextUrlFn
 * @param {RequestInit} [options={}]
 * @returns {AsyncGenerator<T, void, unknown>}
 */
async function* fetchPaginatedData(initialUrl, getNextUrlFn, options = {}) {
  /** @type {string|null} */
  let currentUrl = initialUrl;

  while (currentUrl) {
    const response = await fetch(currentUrl, options);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    yield data;

    currentUrl = await getNextUrlFn(response, data);
  }
}

/**
 * Reduces array items asynchronously
 * @template T, R
 * @param {T[]} array
 * @param {function(R, T): Promise<R>|R} reducerFn
 * @param {R} [initialValue]
 * @returns {Promise<R>}
 */
async function reduceAsync(array, reducerFn, initialValue) {
  if (array.length === 0 && initialValue === undefined) {
    throw new TypeError("Reduce of empty array with no initial value");
  }

  /** @type {R} */
  let accumulator;
  let startIndex = 0;

  if (initialValue === undefined) {
    accumulator = /** @type {R} */ /** @type {unknown} */ array[0];
    startIndex = 1;
  } else {
    accumulator = initialValue;
  }

  for (let i = startIndex; i < array.length; i++) {
    accumulator = await reducerFn(accumulator, array[i]);
  }

  return accumulator;
}

/**
 * Executes functions with a concurrency limit
 * @template T
 * @param {Array<() => Promise<T>>} tasks
 * @param {number} limit
 * @returns {Promise<T[]>}
 */
async function parallelLimit(tasks, limit) {
  if (tasks.length === 0) return [];

  const results = new Array(tasks.length);
  const executing = new Set();
  let index = 0;

  /**
   * @param {number} taskIndex
   */
  const executeTask = async (taskIndex) => {
    try {
      results[taskIndex] = await tasks[taskIndex]();
    } catch (error) {
      results[taskIndex] = Promise.reject(error);
    }
  };

  while (index < tasks.length) {
    if (executing.size < limit && index < tasks.length) {
      const promise = executeTask(index++);
      executing.add(promise);

      promise.finally(() => {
        executing.delete(promise);
      });
    } else {
      await Promise.race(executing);
    }
  }

  await Promise.all(executing);

  return results;
}

/**
 * Retries a failed operation
 * @template T
 * @param {() => Promise<T>} operation
 * @param {number} maxRetries
 * @param {number} delayMs
 * @returns {Promise<T>}
 */
async function retry(operation, maxRetries, delayMs = 0) {
  let lastError;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries - 1 && delayMs > 0) {
        await delay$1(delayMs);
      }
    }
  }

  throw lastError;
}

/**
 * Executes asynchronous tasks concurrently with a specified limit.
 * @param {Iterable<() => Promise<any>>} tasks - An iterable of functions that return a Promise (the tasks).
 * @param {number} limit - The maximum number of concurrent tasks.
 * @yields {any} The result of a completed task (in completion order).
 */
async function* pool(tasks, limit) {
  if (limit <= 0) {
    throw new RangeError("Concurrency limit must be greater than 0.");
  }

  /** @type {Set<Promise<any>>} */
  const executing = new Set();
  const iterator = tasks[Symbol.iterator]();

  /**
   * Manage a task promise
   * @param {() => Promise<any>} taskFn - The task function to execute
   * @returns {Promise<any>} The task promise
   */
  const managePromise = (taskFn) => {
    const promise = taskFn();
    executing.add(promise);
    promise.finally(() => executing.delete(promise));
    return promise;
  };

  try {
    // Start initial tasks up to the limit
    for (let i = 0; i < limit; i++) {
      const nextTask = iterator.next();
      if (nextTask.done) break;
      managePromise(nextTask.value);
    }

    while (executing.size > 0) {
      // Wait for the first promise to complete
      const result = await Promise.race(
        Array.from(executing).map((p) =>
          p
            .then(
              (
                /** @param {any} res */ res,
              ) => /** @type {{status: 'fulfilled', value: any}} */ ({
                status: "fulfilled",
                value: res,
              }),
            )
            .catch(
              (
                /** @param {any} err */ err,
              ) => /** @type {{status: 'rejected', reason: any}} */ ({
                status: "rejected",
                reason: err,
              }),
            ),
        ),
      );

      if (result.status === "rejected") {
        throw result.reason;
      }

      yield result.value;

      // Start new task if available and we're under the limit
      if (executing.size < limit) {
        const nextTask = iterator.next();
        if (!nextTask.done) {
          managePromise(nextTask.value);
        }
      }
    }
  } catch (error) {
    // Clean up any remaining promises when error occurs
    await Promise.allSettled(executing);
    throw error;
  }
}

/**
 * A simple asynchronous queue (FIFO) for managing sequential task execution or buffering stream data.
 */
class AsyncQueue {
  constructor() {
    /** @type {Promise<any>} */
    this.taskChain = Promise.resolve();

    /** @type {any[]} */
    this.valueBuffer = [];
    /** @type {Function[]} */
    this.pendingResolvers = [];
    /** @type {boolean} */
    this.isClosed = false;
  }

  /**
   * Adds a task to the queue for sequential execution.
   * @param {() => Promise<any>} task - The task function.
   * @returns {Promise<any>} A promise that resolves with the task's result.
   */
  add(task) {
    return new Promise((resolve, reject) => {
      this.taskChain = this.taskChain
        .then(() => task())
        .then((result) => {
          resolve(result);
          return result;
        })
        .catch((error) => {
          reject(error);

          return Promise.resolve();
        });
    });
  }

  /**
   * Enqueues a value to be consumed by the async iterator.
   * @param {any} value - The value to enqueue
   */
  enqueueValue(value) {
    if (this.isClosed) {
      throw new Error("Cannot enqueue value into a closed AsyncQueue.");
    }

    if (this.pendingResolvers.length > 0) {
      const resolve = this.pendingResolvers.shift();
      if (resolve) {
        resolve({ value, done: false });
      }
    } else {
      this.valueBuffer.push(value);
    }
  }

  /**
   * Closes the queue. Consumers can drain the buffer, but no new values can be added.
   */
  close() {
    this.isClosed = true;

    while (this.pendingResolvers.length > 0 && this.valueBuffer.length === 0) {
      const resolve = this.pendingResolvers.shift();
      if (resolve) {
        resolve({ value: undefined, done: true });
      }
    }
  }

  /**
   * Creates an async iterator over the queue, allowing consumption of values added via `enqueueValue`.
   */
  async *[Symbol.asyncIterator]() {
    while (true) {
      const result = await new Promise((resolve) => {
        if (this.valueBuffer.length > 0) {
          resolve({ value: this.valueBuffer.shift(), done: false });
        } else if (this.isClosed) {
          resolve({ value: undefined, done: true });
        } else {
          this.pendingResolvers.push(resolve);
        }
      });

      if (result.done) {
        return;
      }
      yield result.value;
    }
  }
}

/**
 * Runs an async function concurrently like a goroutine
 * @param {() => Promise<any> | any} fn - The async function to run
 * @returns {Promise<any>} - Promise that resolves when the function completes
 */
function go(fn) {
  return Promise.resolve().then(() => fn());
}

/**
 * Creates a buffered channel with a specific capacity
 * @param {number} capacity - The buffer capacity
 * @returns {Object} - The buffered channel object
 */
function createBufferedChannel(capacity) {
  /** @type {unknown[]} */
  let buffer = [];
  let closed = false;
  /** @type {(() => void)[]} */
  let waiting = [];
  return {
    /**
     * Puts a value into the buffered channel
     * @param {unknown} value - The value to put
     * @returns {Promise<void>} - Promise that resolves when the value is put
     */
    put(value) {
      if (closed) throw new Error("Channel closed");
      if (buffer.length < capacity) {
        buffer.push(value);
        // If there are waiting puts and buffer has space, trigger next waiting put
        if (waiting.length && buffer.length < capacity) {
          const waitingFn = waiting.shift();
          if (waitingFn) waitingFn();
        }
        return Promise.resolve();
      } else {
        // Block until buffer is drained, then resolve after a delay
        return new Promise((resolve) => {
          waiting.push(() => {
            buffer.push(value);
            setTimeout(resolve, 50); // Only resolve after buffer is drained and 50ms delay
          });
        });
      }
    },
    close() {
      closed = true;
    },
    async *[Symbol.asyncIterator]() {
      while (buffer.length > 0 || waiting.length > 0) {
        if (buffer.length > 0) {
          const value = buffer.shift();

          // After taking from buffer, if there are waiting puts and buffer has space, trigger next waiting put
          if (waiting.length > 0 && buffer.length < capacity) {
            // Trigger the waiting put, which will add to buffer and resolve after delay
            const waitingFn = waiting.shift();
            if (waitingFn) waitingFn();
          }

          yield value;
        } else if (waiting.length > 0) {
          await new Promise((res) => setTimeout(res, 10));
        }
      }
    },
  };
}

/**
 * Selects from multiple channels, returning the result from the first ready channel
 * @param {Array<{channel: any, action: (value: any) => any}>} channels - Array of channel objects with actions
 * @returns {Promise<any>} - Promise that resolves with the result from the first ready channel
 */
async function select(channels) {
  return new Promise((resolve) => {
    let resolved = false;

    // Create async iterator for each channel
    const iterators = channels.map(async ({ channel, action }) => {
      try {
        const iterator = channel.iterate();
        const { value, done } = await iterator.next();
        if (!done && !resolved) {
          resolved = true;
          resolve(action(value));
        }
      } catch (error) {
        // Channel might be closed, ignore
      }
    });

    // Wait for first channel to have a value
    Promise.race(iterators);
  });
}
/**
 * Creates a Channel for Communicating Sequential Processes (CSP).
 * Allows decoupled communication between asynchronous producers and consumers.
 */
function createChannel() {
  /** @type {unknown[]} */
  const buffer = [];

  /** @type {*[]} */
  const resolvers = [];

  let closed = false;
  return {
    /**
     * Puts a value into the channel. If a consumer is waiting, it resolves immediately.
     * Otherwise, the value is buffered.
     */
    put(/** @type {unknown} */ value) {
      if (closed) {
        throw new Error("Cannot put value into a closed channel.");
      }

      if (resolvers.length > 0) {
        const resolve = resolvers.shift();
        resolve({ value, done: false });
      } else {
        buffer.push(value);
      }
    },

    /**
     * Closes the channel. Consumers will be able to drain the buffer but no new values can be added.
     */
    close() {
      closed = true;

      while (resolvers.length > 0 && buffer.length === 0) {
        resolvers.shift()({ value: undefined, done: true });
      }
    },

    /**
     * Creates an async iterator to consume values from the channel.
     * Pauses execution until a value is available.
     */
    async *iterate() {
      while (true) {
        const result = await new Promise((resolve) => {
          if (buffer.length > 0) {
            const value = buffer.shift();
            resolve({ value, done: false });
          } else if (closed) {
            resolve({ value: undefined, done: true });
          } else {
            resolvers.push(resolve);
          }
        });

        if (result.done) {
          return;
        }
        yield result.value;
      }
    },

    [Symbol.asyncIterator]() {
      return this.iterate();
    },
  };
}

({ ...createChannel });

type index$c_AsyncQueue = AsyncQueue;
declare const index$c_AsyncQueue: typeof AsyncQueue;
declare const index$c_createBufferedChannel: typeof createBufferedChannel;
declare const index$c_createChannel: typeof createChannel;
declare const index$c_fetchPaginatedData: typeof fetchPaginatedData;
declare const index$c_filterAsync: typeof filterAsync;
declare const index$c_filterAsyncGenerator: typeof filterAsyncGenerator;
declare const index$c_flatMapAsync: typeof flatMapAsync;
declare const index$c_go: typeof go;
declare const index$c_mapAsync: typeof mapAsync;
declare const index$c_mapAsyncGenerator: typeof mapAsyncGenerator;
declare const index$c_parallelLimit: typeof parallelLimit;
declare const index$c_pool: typeof pool;
declare const index$c_reduceAsync: typeof reduceAsync;
declare const index$c_retry: typeof retry;
declare const index$c_select: typeof select;
declare const index$c_takeAsync: typeof takeAsync;
declare namespace index$c {
  export {
    index$c_AsyncQueue as AsyncQueue,
    index$c_createBufferedChannel as createBufferedChannel,
    index$c_createChannel as createChannel,
    debounceAsync$1 as debounceAsync,
    delay$1 as delay,
    index$c_fetchPaginatedData as fetchPaginatedData,
    index$c_filterAsync as filterAsync,
    index$c_filterAsyncGenerator as filterAsyncGenerator,
    index$c_flatMapAsync as flatMapAsync,
    index$c_go as go,
    index$c_mapAsync as mapAsync,
    index$c_mapAsyncGenerator as mapAsyncGenerator,
    index$c_parallelLimit as parallelLimit,
    index$c_pool as pool,
    index$c_reduceAsync as reduceAsync,
    index$c_retry as retry,
    index$c_select as select,
    index$c_takeAsync as takeAsync,
    throttleAsync$1 as throttleAsync,
  };
}

/**
 * Implements a Least Recently Used (LRU) Cache with Time-To-Live (TTL) expiration.
 */
class LRUCache {
  /**
   * @param {number} maxSize - Maximum number of items the cache can hold.
   * @param {number} ttl - Time-To-Live in milliseconds (0 means no expiration).
   */
  constructor(maxSize = 100, ttl = 0) {
    if (maxSize <= 0) {
      throw new RangeError("maxSize must be greater than 0.");
    }
    this.maxSize = maxSize;
    this.ttl = ttl;

    this.cache = new Map();
  }

  /**
   * Get a value from the cache
   * @param {any} key - The key to retrieve
   * @returns {any} The cached value or undefined if not found or expired
   */
  get(key) {
    if (!this.cache.has(key)) {
      return undefined;
    }

    const entry = this.cache.get(key);

    if (this.ttl > 0 && Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key);
      return undefined;
    }

    this.cache.delete(key);
    this.cache.set(key, entry);

    return entry.value;
  }

  /**
   * Set a value in the cache
   * @param {any} key - The key to set
   * @param {any} value - The value to cache
   */
  set(key, value) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      const lruKey = this.cache.keys().next().value;
      if (lruKey !== undefined) {
        this.cache.delete(lruKey);
      }
    }

    this.cache.set(key, { value, timestamp: Date.now() });
  }

  /**
   * Check if a key exists in the cache and is not expired
   * @param {any} key - The key to check
   * @returns {boolean} True if the key exists and is not expired
   */
  has(key) {
    if (!this.cache.has(key)) {
      return false;
    }

    const entry = this.cache.get(key);
    if (this.ttl > 0 && Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key);
      return false;
    }
    return true;
  }

  /**
   * Clear all items from the cache
   */
  clear() {
    this.cache.clear();
  }

  /**
   * Wraps a function with caching logic (Memoization).
   * @param {Function} fn - The function to memoize.
   * @param {Function} [keyGenerator] - Function to generate cache key from arguments.
   * @returns {Function} The memoized function.
   */
  memoize(
    fn,
    keyGenerator = (/** @type {any[]} */ ...args) => JSON.stringify(args),
  ) {
    /** @type {Function} */
    const memoizedFn = (/** @type {any[]} */ ...args) => {
      const key = keyGenerator.apply(null, args);
      const cachedResult = this.get(key);

      if (cachedResult !== undefined) {
        return cachedResult;
      }

      const result = fn(...args);

      if (result instanceof Promise) {
        this.set(key, result);

        return result
          .then((resolvedValue) => {
            this.set(key, resolvedValue);
            return resolvedValue;
          })
          .catch((error) => {
            this.cache.delete(key);
            throw error;
          });
      }

      this.set(key, result);
      return result;
    };

    return memoizedFn;
  }
}

/**
 * Centralized feature detection utility for progressive enhancement and graceful degradation.
 */

const isBrowser =
  typeof window !== "undefined" && typeof document !== "undefined";
const isNode =
  typeof process !== "undefined" &&
  process.versions != null &&
  process.versions.node != null;

const isWorkerContext =
  typeof self !== "undefined" &&
  typeof (/** @type {any} */ globalThis.importScripts) === "function";

const Platform = {
  isBrowser,
  isNode,
  isWorkerContext,
  getEnvironment: () => {
    if (isWorkerContext) return "worker";
    if (isBrowser) return "browser";
    if (isNode) return "node";
    return "unknown";
  },
};

const features = {
  isWorkerSupported: () => typeof Worker !== "undefined",
  isIndexedDBSupported: () => isBrowser && "indexedDB" in window,

  isCryptoSupported: () => typeof crypto !== "undefined" && !!crypto.subtle,
  isMutationObserverSupported: () => typeof MutationObserver !== "undefined",
  isRAFSupported: () => typeof requestAnimationFrame !== "undefined",

  /**
   * Checks for Web Streams API support, including pipeThrough.
   */
  webStreams: () => {
    return (
      typeof ReadableStream !== "undefined" &&
      !!ReadableStream.prototype.pipeThrough
    );
  },

  /**
   * Checks for BroadcastChannel API support.
   */
  broadcastChannel: () => {
    return typeof BroadcastChannel !== "undefined";
  },

  /**
   * Checks for SharedArrayBuffer support. Requires cross-origin isolation (COOP/COEP headers).
   */
  sharedArrayBuffer: () => {
    return (
      typeof SharedArrayBuffer !== "undefined" &&
      typeof self !== "undefined" &&
      self.crossOriginIsolated
    );
  },

  /**
   * Checks for Trusted Types support (for CSP).
   */
  isTrustedTypesSupported: () => {
    return isBrowser && "trustedTypes" in window;
  },

  isWorkerThreadsSupported: async () => {
    if (!isNode) return false;
    try {
      await import("worker_threads");
      return true;
    } catch (e) {
      return false;
    }
  },
};

/**
 * Helper function to check support and optionally throw an error.
 * @param {keyof typeof features} featureName - The name of the feature.
 * @param {boolean} throwIfUnsupported - If true, throws an error when unsupported.
 * @returns {boolean | Promise<boolean>} True if supported.
 */
function checkSupport$1(featureName, throwIfUnsupported = false) {
  const featureCheck = features[featureName];
  if (!featureCheck) {
    throw new Error(`Unknown feature check: "${featureName}".`);
  }

  const isSupported = featureCheck();

  if (isSupported instanceof Promise) {
    return isSupported.then((result) => {
      if (!result && throwIfUnsupported) {
        throw new Error(
          `Feature "${featureName}" is required but not supported in this environment.`,
        );
      }
      return result;
    });
  }

  if (!isSupported && throwIfUnsupported) {
    throw new Error(
      `Feature "${featureName}" is required but not supported in this environment.`,
    );
  }
  return isSupported;
}

/**
 * Validation utilities for common parameter checking patterns
 */

/**
 * Validates that a value is an object and not null
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {object} The validated object
 * @throws {TypeError} If the value is not a valid object
 */
function validateObject(value, paramName = "parameter") {
  if (typeof value !== "object" || value === null) {
    throw new TypeError(`${paramName} must be an object.`);
  }
  return value;
}

/**
 * Validates that a value is a string
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {string} The validated string
 * @throws {TypeError} If the value is not a string
 */
function validateString(value, paramName = "parameter") {
  if (typeof value !== "string") {
    throw new TypeError(`${paramName} must be a string.`);
  }
  return value;
}

/**
 * Validates that a value is a function
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {Function} The validated function
 * @throws {TypeError} If the value is not a function
 */
function validateFunction(value, paramName = "parameter") {
  if (typeof value !== "function") {
    throw new TypeError(`${paramName} must be a function.`);
  }
  return value;
}

/**
 * Validates that a value is a number and optionally within a range
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @param {object} options - Validation options
 * @param {number} [options.min] - Minimum allowed value
 * @param {number} [options.max] - Maximum allowed value
 * @param {boolean} [options.integer=false] - Whether the number must be an integer
 * @returns {number} The validated number
 * @throws {TypeError|RangeError} If validation fails
 */
function validateNumber(value, paramName = "parameter", options = {}) {
  if (typeof value !== "number" || isNaN(value)) {
    throw new TypeError(`${paramName} must be a valid number.`);
  }

  if (options.integer && !Number.isInteger(value)) {
    throw new TypeError(`${paramName} must be an integer.`);
  }

  if (options.min !== undefined && value < options.min) {
    throw new RangeError(`${paramName} must be at least ${options.min}.`);
  }

  if (options.max !== undefined && value > options.max) {
    throw new RangeError(`${paramName} must be at most ${options.max}.`);
  }

  return value;
}

/**
 * Validates that a value is not null or undefined
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {any} The validated value
 * @throws {TypeError} If the value is null or undefined
 */
function validateRequired(value, paramName = "parameter") {
  if (value === null || value === undefined) {
    throw new TypeError(`${paramName} is required.`);
  }
  return value;
}

/**
 * Validates that a value is an instance of a specific class/constructor
 * @param {any} value - The value to validate
 * @param {Function} expectedType - The expected constructor/class
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {any} The validated value
 * @throws {TypeError} If the value is not an instance of the expected type
 */
function validateInstanceOf(value, expectedType, paramName = "parameter") {
  if (!(value instanceof expectedType)) {
    throw new TypeError(
      `${paramName} must be an instance of ${expectedType.name}.`,
    );
  }
  return value;
}

/**
 * Validates that a number is greater than zero
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {number} The validated number
 * @throws {TypeError|RangeError} If validation fails
 */
function validatePositiveNumber(value, paramName = "parameter") {
  const validatedValue = validateNumber(value, paramName);
  if (validatedValue <= 0) {
    throw new RangeError(`${paramName} must be greater than 0.`);
  }
  return validatedValue;
}

/**
 * Validates that a string is not empty
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {string} The validated string
 * @throws {TypeError|RangeError} If validation fails
 */
function validateNonEmptyString(value, paramName = "parameter") {
  const validatedValue = validateString(value, paramName);
  if (validatedValue.trim().length === 0) {
    throw new RangeError(`${paramName} cannot be empty.`);
  }
  return validatedValue;
}

/**
 * Validates that a value is an array and optionally validates its elements
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @param {object} options - Validation options
 * @param {number} [options.minLength] - Minimum array length
 * @param {number} [options.maxLength] - Maximum array length
 * @param {Function} [options.elementValidator] - Function to validate each element
 * @returns {any[]} The validated array
 * @throws {TypeError|RangeError} If validation fails
 */
function validateArray(value, paramName = "parameter", options = {}) {
  if (!Array.isArray(value)) {
    throw new TypeError(`${paramName} must be an array.`);
  }

  if (options.minLength !== undefined && value.length < options.minLength) {
    throw new RangeError(
      `${paramName} must have at least ${options.minLength} elements.`,
    );
  }

  if (options.maxLength !== undefined && value.length > options.maxLength) {
    throw new RangeError(
      `${paramName} must have at most ${options.maxLength} elements.`,
    );
  }

  if (options.elementValidator) {
    value.forEach((element, index) => {
      try {
        if (options.elementValidator) {
          options.elementValidator(element, `${paramName}[${index}]`);
        }
      } catch (error) {
        /** @type {Error} */
        const err = error instanceof Error ? error : new Error(String(error));
        throw new TypeError(`${paramName}[${index}]: ${err.message}`);
      }
    });
  }

  return value;
}

/**
 * Lazily applies a transformation function to each item in an iterable.
 * @param {Iterable<any>} iterable - The iterable to transform
 * @param {Function} transformFn - The transformation function
 * @returns {Generator<any>} Generator yielding transformed items
 */
function* map$1(iterable, transformFn) {
  for (const item of iterable) {
    yield transformFn(item);
  }
}

/**
 * Lazily filters items in an iterable based on a predicate function.
 * @param {Iterable<any>} iterable - The iterable to filter
 * @param {Function} predicateFn - The predicate function
 * @returns {Generator<any>} Generator yielding filtered items
 */
function* filter$1(iterable, predicateFn) {
  for (const item of iterable) {
    if (predicateFn(item)) {
      yield item;
    }
  }
}

/**
 * Lazily takes the first 'count' items from an iterable.
 * @param {Iterable<any>} iterable - The iterable to take from
 * @param {number} count - The number of items to take
 * @returns {Generator<any>} Generator yielding the first count items
 */
function* take$1(iterable, count) {
  let i = 0;
  for (const item of iterable) {
    if (i >= count) {
      return;
    }
    yield item;
    i++;
  }
}

/**
 * Lazily flattens a nested iterable structure by one level.
 * @param {Iterable<Iterable<any>>} iterable - The nested iterable to flatten
 * @returns {Generator<any>} Generator yielding flattened items
 */
function* flatten(iterable) {
  for (const subIterable of iterable) {
    yield* subIterable;
  }
}

/**
 * Combines map and flatten. Useful for transforming items into iterables and consuming them sequentially.
 * @param {Iterable<any>} iterable - The iterable to transform
 * @param {Function} mapFn - The mapping function that returns an iterable
 * @returns {Generator<any>} Generator yielding flattened mapped items
 */
function* flatMap(iterable, mapFn) {
  for (const item of iterable) {
    yield* mapFn(item);
  }
}

/**
 * Creates an infinite sequence based on a starting value and an iteration function.
 * @param {any} startValue - The initial value
 * @param {Function} iterateFn - The function to generate the next value
 * @returns {Generator<any>} Infinite generator sequence
 */
function* infiniteSequence(startValue, iterateFn) {
  let current = startValue;
  while (true) {
    yield current;
    current = iterateFn(current);
  }
}

/**
 * Chunks an iterable into smaller arrays of a specified size.
 * @param {Iterable<any>} iterable - The iterable to chunk
 * @param {number} size - The size of each chunk
 * @returns {Generator<any[]>} Generator yielding chunks as arrays
 */
function* chunk(iterable, size) {
  validatePositiveNumber(size, "size");
  /** @type {any[]} */
  let currentChunk = [];
  for (const item of iterable) {
    currentChunk.push(item);
    if (currentChunk.length === size) {
      yield currentChunk;
      currentChunk = [];
    }
  }
  if (currentChunk.length > 0) {
    yield currentChunk;
  }
}

/**
 * Executes a function within a Promise chain, capturing both synchronous and asynchronous errors.
 * Emulates the behavior of the proposed Promise.try.
 * @template T
 * @param {function(): T|Promise<T>} fn - The function to execute.
 * @returns {Promise<T>} A promise resolving to the function's result or rejecting if an error occurs.
 */
function tryAsync(fn) {
  return new Promise((resolve) => resolve(fn()));
}

/**
 * A simple string-based EventEmitter for decoupled communication.
 * Uses Map and Set for efficient listener management.
 */
class Emitter {
  constructor() {
    /** @type {Map<string, Set<Function>>} */
    this.listeners = new Map();
  }

  /**
   * Subscribes a callback to an event.
   * @param {string} eventName
   * @param {Function} callback
   * @returns {void}
   */
  on(eventName, callback) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    const eventListeners =
      /** @type {Set<Function>} */ this.listeners.get(eventName);
    eventListeners.add(callback);
  }

  /**
   * Unsubscribes a callback from an event.
   * @param {string} eventName
   * @param {Function} callback
   * @returns {void}
   */
  off(eventName, callback) {
    const listeners = this.listeners.get(eventName);
    if (listeners) {
      listeners.delete(callback);
      if (listeners.size === 0) {
        this.listeners.delete(eventName);
      }
    }
  }

  /**
   * Emits an event, calling all subscribed callbacks.
   * @param {string} eventName
   * @param {any} [payload]
   * @returns {void}
   */
  emit(eventName, payload) {
    const listeners = this.listeners.get(eventName);
    if (listeners) {
      for (const callback of listeners) {
        tryAsync(() => callback(payload)).catch((error) => {
          console.error(
            `Error in Emitter callback for event ${eventName}:`,
            error,
          );
        });
      }
    }
  }
}

/**
 * An object-based EventBus using WeakMap for automatic garbage collection of listeners.
 * Ideal for managing events tied to the lifecycle of DOM elements or components.
 */
class EventBus {
  constructor() {
    /** @type {WeakMap<object, Map<string, Set<Function>>>} */
    this.listeners = new WeakMap();
  }

  /**
   * Subscribes a callback to an event on a specific target object.
   * @param {object} target
   * @param {string} eventName
   * @param {Function} callback
   * @returns {void}
   */
  on(target, eventName, callback) {
    if (typeof target !== "object" || target === null) {
      throw new TypeError("EventBus target must be an object.");
    }

    if (!this.listeners.has(target)) {
      this.listeners.set(target, new Map());
    }
    const targetListeners =
      /** @type {Map<string, Set<Function>>} */ this.listeners.get(target);

    if (!targetListeners.has(eventName)) {
      targetListeners.set(eventName, new Set());
    }
    const eventListeners =
      /** @type {Set<Function>} */ targetListeners.get(eventName);
    eventListeners.add(callback);
  }

  /**
   * Unsubscribes a callback from an event on a specific target object.
   * @param {object} target
   * @param {string} eventName
   * @param {Function} callback
   * @returns {void}
   */
  off(target, eventName, callback) {
    const targetListeners = this.listeners.get(target);
    if (targetListeners?.has(eventName)) {
      const callbacks =
        /** @type {Set<Function>} */ targetListeners.get(eventName);
      callbacks.delete(callback);
      if (callbacks.size === 0) {
        targetListeners.delete(eventName);
      }
    }
  }

  /**
   * Emits an event for a specific target object.
   * @param {object} target
   * @param {string} eventName
   * @param {any} payload
   * @returns {void}
   */
  emit(target, eventName, payload) {
    const targetListeners = this.listeners.get(target);
    if (targetListeners?.has(eventName)) {
      const eventListeners =
        /** @type {Set<Function>} */ targetListeners.get(eventName);
      for (const callback of eventListeners) {
        tryAsync(() => callback(payload)).catch((error) => {
          console.error(
            `Error in EventBus callback for event ${eventName} on target:`,
            target,
            error,
          );
        });
      }
    }
  }
}

/**
 * Manages plugins and hooks for extending library functionality.
 */
class PluginManager extends Emitter {
  constructor() {
    super();
    this.plugins = new Map();

    this.hooks = new Map();
  }

  /**
   * Registers a plugin.
   * @param {string} name - Unique name for the plugin.
   * @param {object & { hooks?: Record<string, Function>, initialize?: Function }} plugin - The plugin object, which may contain a 'hooks' property.
   */
  register(name, plugin) {
    if (this.plugins.has(name)) {
      console.warn(`Plugin "${name}" is already registered. Overwriting.`);
    }

    this.plugins.set(name, plugin);

    if (
      /** @type {any} */ plugin.hooks &&
      typeof (/** @type {any} */ plugin.hooks) === "object"
    ) {
      for (const [hookName, handler] of Object.entries(
        /** @type {any} */ plugin.hooks,
      )) {
        if (typeof handler === "function") {
          this.addHook(hookName, handler.bind(plugin));
        }
      }
    }

    if (typeof (/** @type {any} */ plugin.initialize) === "function") {
      try {
        /** @type {any} */ plugin.initialize(this);
      } catch (error) {
        console.error(`Error initializing plugin "${name}":`, error);
      }
    }

    this.emit("pluginRegistered", { name, plugin });
  }

  /**
   * Adds a handler function to a specific hook.
   * @param {string} hookName - The name of the hook.
   * @param {Function} handler - The handler function.
   */
  addHook(hookName, handler) {
    if (!this.hooks.has(hookName)) {
      this.hooks.set(hookName, new Set());
    }
    this.hooks.get(hookName).add(handler);
  }

  /**
   * Executes a hook asynchronously (Waterfall pattern).
   * Each handler receives the result of the previous handler and can modify it.
   * Supports async handlers.
   * @param {string} hookName - The name of the hook.
   * @param {any} context - The initial context/data passed to the first handler.
   * @returns {Promise<any>} The final context after all handlers have run.
   */
  async executeHook(hookName, context) {
    const handlers = this.hooks.get(hookName);
    if (!handlers) return context;

    let currentContext = context;
    for (const handler of handlers) {
      try {
        const result = await handler(currentContext);

        if (result !== undefined) {
          currentContext = result;
        }
      } catch (error) {
        console.error(`Error executing async hook "${hookName}":`, error);
      }
    }
    return currentContext;
  }

  /**
   * Gets a registered plugin instance.
   * @param {string} name - The name of the plugin.
   * @returns {object | undefined} The plugin instance if found.
   */
  getPlugin(name) {
    return this.plugins.get(name);
  }
}

type index$b_LRUCache = LRUCache;
declare const index$b_LRUCache: typeof LRUCache;
declare const index$b_Platform: typeof Platform;
type index$b_PluginManager = PluginManager;
declare const index$b_PluginManager: typeof PluginManager;
declare const index$b_chunk: typeof chunk;
declare const index$b_features: typeof features;
declare const index$b_flatMap: typeof flatMap;
declare const index$b_flatten: typeof flatten;
declare const index$b_infiniteSequence: typeof infiniteSequence;
declare namespace index$b {
  export {
    index$b_LRUCache as LRUCache,
    index$b_Platform as Platform,
    index$b_PluginManager as PluginManager,
    checkSupport$1 as checkSupport,
    index$b_chunk as chunk,
    index$b_features as features,
    filter$1 as filter,
    index$b_flatMap as flatMap,
    index$b_flatten as flatten,
    index$b_infiniteSequence as infiniteSequence,
    map$1 as map,
    take$1 as take,
  };
}

/**
 * Represents a single token with type, value, and position information.
 * @typedef {Object} Token
 * @property {string} type - The type of the token
 * @property {string} value - The actual text value of the token
 * @property {number} position - The starting position of the token in the input
 */

/**
 * Lazily tokenizes an input string based on a set of regular expression rules.
 * @param {string} input - The string to tokenize.
 * @param {Map<string, RegExp>} rules - A Map where keys are token types and values are the corresponding RegExp.
 *    The RegExp must have the 'y' (sticky) flag set to ensure contiguous matching.
 * @yields {{type: string, value: string, position: number}} The next token.
 */
function* tokenize(input, rules) {
  validateString(input, "input");
  validateInstanceOf(rules, Map, "rules");

  let position = 0;

  for (const [type, regex] of rules.entries()) {
    if (!regex.sticky) {
      throw new Error(
        `Regex for token type '${type}' must have the 'y' (sticky) flag.`,
      );
    }
  }

  while (position < input.length) {
    let match = null;
    let tokenType = null;

    for (const [type, regex] of rules.entries()) {
      regex.lastIndex = position;
      const result = regex.exec(input);

      if (result) {
        match = result[0];
        tokenType = type;
        break;
      }
    }

    if (match) {
      yield { type: tokenType, value: match, position };
      position += match.length;
    } else {
      const errorChar = input[position];
      console.error(
        `SyntaxError: Unrecognized token '${errorChar}' at position ${position}`,
      );

      yield { type: "ERROR", value: errorChar, position };
      position++;
    }
  }
}

/**
 * Common async utilities for consistent promise handling and timing operations
 */

/**
 * Creates a Promise that resolves after a specified delay
 * @param {number} ms - Delay in milliseconds
 * @returns {Promise<void>} Promise that resolves after the delay
 */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Creates a Promise that yields control back to the event loop
 * @returns {Promise<void>} Promise that resolves on next tick
 */
function nextTick() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Wraps a Promise with a timeout, rejecting if it takes too long
 * @param {Promise<any>} promise - The promise to wrap
 * @param {number} timeoutMs - Timeout in milliseconds
 * @param {string} [timeoutMessage] - Custom timeout error message
 * @returns {Promise<any>} Promise that resolves/rejects based on the original promise or timeout
 */
function withTimeout(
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
async function raceWithInfo(promises, timeoutMs) {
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
async function executeWithConcurrency(asyncFunctions, concurrency = 3) {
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
async function* withPeriodicYield(generatorFn, yieldInterval = 1000) {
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
function promisify(callbackFn) {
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
function debounceAsync(asyncFn, delayMs) {
  /** @type {NodeJS.Timeout | undefined} */
  let timeoutId;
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
function throttleAsync(asyncFn, intervalMs) {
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

/**
 * @typedef {Object} Token
 * @property {string} type - The type of the token
 * @property {any} value - The value of the token
 * @property {any} [id] - Optional token identifier
 * @property {number} [start] - Optional start position
 * @property {number} [end] - Optional end position
 */

/**
 * @typedef {Object} MappingContext
 * @property {MappedTokenNode[]} history - History of processed nodes
 * @property {Map<string, any>} [metadata] - Optional metadata storage
 */

/**
 * @typedef {(node: MappedTokenNode, context: MappingContext) => void} AssociationFunction
 * Function that processes a node and context to create associations
 */

/**
 * @typedef {Object} StreamingOptions
 * @property {number} [yieldInterval=1000] - Number of tokens to process before yielding control
 */

/**
 * Represents a node in the mapped token structure, providing access to relationships.
 * Designed for lazy evaluation of relationships.
 */
class MappedTokenNode {
  /**
   * @param {Token} token - The token this node represents
   * @param {MappedTokenNode|null} [parent=null] - The parent node
   */
  constructor(token, parent = null) {
    this.token = token;
    /** @type {MappedTokenNode|null} */
    this._parent = parent;
    /** @type {MappedTokenNode[]} */
    this.children = [];
    /** @type {Map<string, any[]>} */
    this.externalAssociations = new Map();
  }

  /**
   * @returns {MappedTokenNode|null} The parent node
   */
  get parent() {
    return this._parent;
  }

  /**
   * Sets the parent and updates the parent's children list.
   * @param {MappedTokenNode|null} newParent - The new parent node
   */
  setParent(newParent) {
    if (this._parent && this._parent !== newParent) {
      const index = this._parent.children.indexOf(this);
      if (index > -1) {
        this._parent.children.splice(index, 1);
      }
    }
    this._parent = newParent;
    if (newParent && !newParent.children.includes(this)) {
      newParent.children.push(this);
    }
  }

  /**
   * Lazily iterates over ancestors.
   */
  *ancestors() {
    let current = this._parent;
    while (current) {
      yield current;
      current = current._parent;
    }
  }

  /**
   * Lazily iterates over descendants (depth-first traversal).
   * @returns {Generator<MappedTokenNode, void, unknown>}
   */
  *descendants() {
    for (const child of this.children) {
      yield child;
      yield* child.descendants();
    }
  }

  /**
   * Adds an association to an external data layer.
   * @param {string} layerName - Name of the external layer
   * @param {any} data - Data to associate with this layer
   */
  addExternalAssociation(layerName, data) {
    if (!this.externalAssociations.has(layerName)) {
      this.externalAssociations.set(layerName, []);
    }
    /** @type {any[]} */ this.externalAssociations.get(layerName).push(data);
  }
}

/**
 * Consumes a stream of tokens and builds an interconnected structure based on association rules.
 * Optimized for lazy processing and includes streaming support (v6).
 */
class TokenMapper {
  /**
   * Processes a token stream lazily and applies association functions.
   * Handles both sync and async streams.
   * @param {Iterable<any> | AsyncIterable<any>} tokenStream - Stream of tokens to process
   * @param {AssociationFunction[]} associationFunctions - Functions to apply for association
   * @returns {AsyncGenerator<MappedTokenNode, void, unknown>} Mapped token nodes as they are processed
   */
  async *map(tokenStream, associationFunctions) {
    /** @type {MappingContext} */
    const context = { history: [] };

    for await (const token of tokenStream) {
      const node = new MappedTokenNode(/** @type {Token} */ token);

      for (const assocFn of associationFunctions) {
        assocFn(node, context);
      }

      context.history.push(node);
      yield node;
    }
  }

  /**
   * (V6 Optimization) Streaming Token Mapper for massive datasets.
   * Processes tokens and periodically yields control to the event loop to improve responsiveness
   * during heavy computations.
   *
   * @param {AsyncIterable<any> | Iterable<any>} tokenStream - Stream of tokens to process
   * @param {AssociationFunction[]} associationFunctions - Functions to apply for association
   * @param {StreamingOptions} [options={}] - Configuration options
   * @returns {AsyncGenerator<MappedTokenNode, void, unknown>} Mapped token nodes as they are processed
   */
  async *streamingMap(tokenStream, associationFunctions, options = {}) {
    const { yieldInterval = 1000 } = options;
    /** @type {MappingContext} */
    const context = { history: [] };
    let count = 0;

    for await (const token of tokenStream) {
      const node = new MappedTokenNode(/** @type {Token} */ token);

      for (const assocFn of associationFunctions) {
        assocFn(node, context);
      }

      context.history.push(node);
      yield node;

      count++;

      if (count % yieldInterval === 0) {
        await nextTick();
      }
    }
  }

  /**
   * Factory for creating an association function that builds hierarchy based on block markers.
   * @param {string} startMarkerType - Token type that starts a block
   * @param {string} endMarkerType - Token type that ends a block
   * @returns {AssociationFunction} Association function for building hierarchy
   */
  static createHierarchyBuilder(startMarkerType, endMarkerType) {
    /** @type {MappedTokenNode[]} */
    const stack = [];

    /**
     * @param {MappedTokenNode} node
     * @param {MappingContext} context
     */
    return (node, context) => {
      const currentParent = stack.length > 0 ? stack[stack.length - 1] : null;

      if (node.token.type === startMarkerType) {
        node.setParent(currentParent);
        stack.push(node);
      } else if (node.token.type === endMarkerType) {
        if (stack.length > 0) {
          stack.pop();
        }

        node.setParent(currentParent);
      } else {
        node.setParent(currentParent);
      }
    };
  }

  /**
   * Factory for linking tokens to an external metadata layer based on a lookup map.
   * @param {string} layerName - Name of the external layer
   * @param {Map<any, any>} metadataMap - Map containing metadata to link
   * @param {string} [lookupKeyProperty='value'] - Property to use as lookup key
   * @returns {AssociationFunction} Association function for external linking
   */
  static createExternalLinker(
    layerName,
    metadataMap,
    lookupKeyProperty = "value",
  ) {
    /**
     * @param {MappedTokenNode} node
     * @param {MappingContext} context
     */
    return (node, context) => {
      const key = /** @type {any} */ node.token[lookupKeyProperty];
      if (metadataMap.has(key)) {
        node.addExternalAssociation(layerName, metadataMap.get(key));
      }
    };
  }
}

type index$a_MappedTokenNode = MappedTokenNode;
declare const index$a_MappedTokenNode: typeof MappedTokenNode;
type index$a_TokenMapper = TokenMapper;
declare const index$a_TokenMapper: typeof TokenMapper;
declare const index$a_tokenize: typeof tokenize;
declare namespace index$a {
  export {
    index$a_MappedTokenNode as MappedTokenNode,
    index$a_TokenMapper as TokenMapper,
    index$a_tokenize as tokenize,
  };
}

/**
 * Creates an asynchronous generator that yields DOM mutations observed on a target element.
 * Wraps the MutationObserver API.
 * @param {Element} targetElement - The DOM element to observe for mutations.
 * @param {MutationObserverInit} [options] - Configuration options for the MutationObserver.
 * @returns {AsyncGenerator<MutationRecord[], void, unknown>} An async generator yielding mutation records.
 */
async function* observeMutations(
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
async function* animate(duration) {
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

declare const index$9_animate: typeof animate;
declare const index$9_observeMutations: typeof observeMutations;
declare namespace index$9 {
  export {
    index$9_animate as animate,
    index$9_observeMutations as observeMutations,
  };
}

/**
 * Creates a finite state machine using a generator.
 * @param {Record<string, Record<string, string>>} transitions - An object defining the state transitions.
 *    Keys are state names, values are objects where keys are action types and values are the next state.
 * @param {string} initialState - The starting state.
 * @yields {string} The current state.
 * @returns {Generator<string, never, {type: string}>}
 */
function* stateMachine(transitions, initialState) {
  let currentState = initialState;

  if (!(/** @type {Record<string, any>} */ transitions[currentState])) {
    throw new Error(
      `Initial state "${initialState}" is not defined in transitions.`,
    );
  }

  while (true) {
    const action = yield currentState;

    if (!action || typeof action.type !== "string") {
      if (action !== undefined && action !== null) {
        console.warn(
          "Received invalid action format. Expected { type: string }.",
        );
      }
      continue;
    }

    const nextState =
      /** @type {Record<string, any>} */ transitions[currentState]?.[
        action.type
      ];

    if (
      nextState &&
      /** @type {Record<string, any>} */ transitions[nextState]
    ) {
      currentState = nextState;
    } else {
      console.warn(
        `Invalid transition: State '${currentState}' cannot transition via action '${action.type}'`,
      );
    }
  }
}

/**
 * Creates a reactive state management system using a Proxy and a generator.
 * (V6 Update: Enhanced to properly support multiple subscribers).
 * @param {object} initialState - The initial state object.
 * @returns {{state: Proxy, updates: Generator<object, void, object>, subscribe: (listener: Function) => Function}}
 */
function createReactiveState(initialState) {
  let internalState = { ...initialState };
  const listeners = new Set();

  /**


   * Update Generator function


   * @returns {Generator} Generator function


   */

  function* updateGenerator() {
    while (true) {
      const newState = yield internalState;

      if (newState && newState !== internalState) {
        internalState = newState;

        for (const listener of listeners) {
          try {
            listener(internalState);
          } catch (e) {
            console.error("Error in reactive state listener:", e);
          }
        }
      }
    }
  }

  const updates = updateGenerator();

  updates.next();

  const handler = {
    /**
     * @param {object} target
     * @param {string | symbol} property
     * @param {any} value
     * @returns {boolean}
     */
    set(target, property, value) {
      if (Reflect.get(target, property) === value) {
        return true;
      }

      const success = Reflect.set(target, property, value);

      if (success) {
        const newState = { ...target };

        updates.next(newState);
      }
      return success;
    },
  };

  /** @type {any} */
  const state = new Proxy({ ...initialState }, handler);

  /**
   * Subscribes a listener function to state changes (V6 enhancement).
   * @param {Function} listener - The listener function to call on state changes.
   * @returns {Function} An unsubscribe function.
   */
  const subscribe = (listener) => {
    listeners.add(listener);

    return () => listeners.delete(listener);
  };

  return { state, updates, subscribe };
}

/**
 * @typedef {Object} FormConfig
 * @property {Record<string, any>} [initialValues] - The starting values of the form fields
 * @property {(values: Record<string, any>) => Promise<Record<string, string>> | Record<string, string>} [validate] - Validation function returning an errors object
 * @property {(values: Record<string, any>) => Promise<any>} [onSubmit] - Function called upon successful submission
 */

/**
 * @typedef {Object} FormState
 * @property {Record<string, any>} values - Current field values
 * @property {Record<string, string>} errors - Validation errors
 * @property {Record<string, boolean>} touched - Fields the user has interacted with
 * @property {boolean} isDirty - Has the form changed from initial values?
 * @property {boolean} isValid - Is the form currently valid?
 * @property {boolean} isSubmitting - Is a submission in progress?
 * @property {number} submitCount - Number of submission attempts
 */

/**
 * (V6 Feature) Manages complex form state, validation, and submission.
 * Built on top of createReactiveState for reactivity.
 */
class FormManager extends Emitter {
  /**
   * @param {FormConfig} config - Configuration object
   */
  constructor(config) {
    super();
    this.config = config;
    this.initialValues = config.initialValues || {};

    const { state, updates, subscribe } = createReactiveState({
      values: { ...this.initialValues },
      errors: {},
      touched: {},
      isDirty: false,
      isValid: true,
      isSubmitting: false,
      submitCount: 0,
    });

    this.state = state;
    this.updates = updates;
    this.subscribe = subscribe;

    this.validate();
  }

  /**
   * Updates a specific field value.
   * @param {string} name - Field name
   * @param {any} value - New field value
   */
  setField(name, value) {
    if (/** @type {any} */ this.state.values[name] !== value) {
      /** @type {any} */ this.state.values = {
        .../** @type {any} */ this.state.values,
        [name]: value,
      };
      this.updateMetadata();
      this.validate();
      this.emit("change", { field: name, value });
    }
  }

  /**
   * Marks a field as touched (e.g., on blur event).
   * @param {string} name - Field name
   */
  touchField(name) {
    if (!(/** @type {any} */ this.state.touched[name])) {
      /** @type {any} */ this.state.touched = {
        .../** @type {any} */ this.state.touched,
        [name]: true,
      };

      this.validate();
    }
  }

  /**
   * Updates internal metadata like isDirty.
   */
  updateMetadata() {
    const isDirty =
      JSON.stringify(/** @type {any} */ this.state.values) !==
      JSON.stringify(this.initialValues);
    /** @type {any} */ this.state.isDirty = isDirty;
  }

  /**
   * Runs the validation function provided in the config.
   * @returns {Promise<boolean>} Whether the form is valid
   */
  async validate() {
    if (!this.config.validate) return true;

    try {
      const errors = await this.config.validate(
        /** @type {any} */ this.state.values,
      );
      /** @type {any} */ this.state.errors = errors || {};
      const isValid =
        Object.keys(/** @type {any} */ this.state.errors).length === 0;
      /** @type {any} */ this.state.isValid = isValid;
      return isValid;
    } catch (error) {
      console.error("Form validation threw an error:", error);

      /** @type {any} */ this.state.errors = {
        _form: "Validation failed unexpectedly.",
      };
      /** @type {any} */ this.state.isValid = false;
      return false;
    }
  }

  /**
   * Handles form submission.
   * @returns {Promise<void>}
   */
  async submit() {
    /** @type {any} */ this.state.submitCount += 1;
    /** @type {any} */ this.state.isSubmitting = true;

    const allTouched = Object.keys(/** @type {any} */ this.state.values).reduce(
      (
        /** @type {Record<string, boolean>} */ acc,
        /** @type {string} */ key,
      ) => {
        acc[key] = true;
        return acc;
      },
      /** @type {Record<string, boolean>} */ {},
    );
    /** @type {any} */ this.state.touched = allTouched;

    const isValid = await this.validate();

    if (!isValid) {
      /** @type {any} */ this.state.isSubmitting = false;
      this.emit("submitFailed", {
        errors: /** @type {any} */ this.state.errors,
      });
      return;
    }

    if (this.config.onSubmit) {
      try {
        const result = await this.config.onSubmit(
          /** @type {any} */ this.state.values,
        );
        /** @type {any} */ this.state.isSubmitting = false;
        this.emit("submitSuccess", { result });
      } catch (/** @type {any} */ error) {
        /** @type {any} */ this.state.isSubmitting = false;

        /** @type {any} */ this.state.errors = {
          .../** @type {any} */ this.state.errors,
          _form: error.message || "Submission failed.",
        };
        this.emit("submitFailed", {
          errors: /** @type {any} */ this.state.errors,
          error,
        });
      }
    } else {
      /** @type {any} */ this.state.isSubmitting = false;
    }
  }

  /**
   * Resets the form to its initial state.
   */
  reset() {
    /** @type {any} */ this.state.values = { ...this.initialValues };
    /** @type {any} */ this.state.errors = {};
    /** @type {any} */ this.state.touched = {};
    /** @type {any} */ this.state.isDirty = false;
    /** @type {any} */ this.state.isSubmitting = false;
    this.validate();
    this.emit("reset");
  }
}

/**
 * Helper function to create a FormManager instance.
 * @param {FormConfig} config - Form configuration
 * @returns {FormManager} A new FormManager instance
 */
function createForm(config) {
  return new FormManager(config);
}

type index$8_FormManager = FormManager;
declare const index$8_FormManager: typeof FormManager;
declare const index$8_createForm: typeof createForm;
declare namespace index$8 {
  export {
    index$8_FormManager as FormManager,
    index$8_createForm as createForm,
  };
}

/**
 * (V6 Feature) Manages internationalization (i18n) and localization.
 * Supports lazy-loading language files and caching translations.
 */
class I18nService extends Emitter {
  /**
   * @param {{ defaultLanguage?: string, loader?: (lang: string) => Promise<object> }} [options] - Configuration options.
   */
  constructor(
    options = { defaultLanguage: "en", loader: () => Promise.resolve({}) },
  ) {
    super();
    this.defaultLanguage = options.defaultLanguage || "en";
    this.loader = options.loader;

    if (!this.loader) {
      throw new Error("A loader function is required for I18nService.");
    }

    this.currentLanguage = this.defaultLanguage;

    this.translations = new Map();

    this.cache = new LRUCache(500);
  }

  /**
   * Loads a language file asynchronously using the provided loader.
   * @param {string} lang - The language code to load.
   * @returns {Promise<void>}
   */
  async loadLanguage(lang) {
    if (this.translations.has(lang)) {
      this.setLanguage(lang);
      return;
    }

    try {
      const data = await this.loader(lang);
      this.translations.set(lang, data);
      this.setLanguage(lang);
    } catch (error) {
      console.error(`Failed to load language "${lang}":`, error);
      if (
        lang !== this.defaultLanguage &&
        !this.translations.has(this.defaultLanguage)
      ) {
        await this.loadLanguage(this.defaultLanguage);
      }
    }
  }

  /**
   * Sets the current active language.
   * @param {string} lang - The language code to set as current.
   */
  setLanguage(lang) {
    if (this.translations.has(lang) && this.currentLanguage !== lang) {
      this.currentLanguage = lang;
      this.cache.clear();
      this.emit("languageChanged", lang);
    }
  }

  /**
   * Translates a key using the current language.
   * @param {string} key - The translation key (e.g., 'errors.notFound').
   * @param {object} interpolations - Values to substitute into the translation string.
   */
  translate(key, interpolations = {}) {
    const cacheKey = `${key}:${JSON.stringify(interpolations)}`;
    const cachedValue = this.cache.get(cacheKey);

    if (cachedValue !== undefined) {
      return cachedValue;
    }

    let template = this.lookupKey(this.currentLanguage, key);

    if (
      template === undefined &&
      this.currentLanguage !== this.defaultLanguage
    ) {
      template = this.lookupKey(this.defaultLanguage, key);
    }

    if (template === undefined) {
      return key;
    }

    const translatedValue = this.interpolate(template, interpolations);
    this.cache.set(cacheKey, translatedValue);
    return translatedValue;
  }

  /**
   * Helper to look up nested keys in the translation object.
   * @param {string} lang - The language code.
   * @param {string} key - The translation key to lookup.
   * @returns {any} The translation value or undefined.
   */
  lookupKey(lang, key) {
    const translations = this.translations.get(lang);
    if (!translations) return undefined;

    return key
      .split(".")
      .reduce(
        (/** @type {any} */ obj, /** @type {string} */ k) =>
          obj && obj[k] !== undefined ? obj[k] : undefined,
        translations,
      );
  }

  /**
   * Helper for string interpolation (e.g., "Hello {name}").
   * @param {any} template - The template string to interpolate.
   * @param {Record<string, any>} values - The values to interpolate into the template.
   * @returns {any} The interpolated string or the original template if not a string.
   */
  interpolate(template, values) {
    if (typeof template !== "string") return template;

    return template.replace(/{([^{}]*)}/g, (match, key) => {
      const value = values[key.trim()];
      return value !== undefined ? value : match;
    });
  }
}

type index$7_I18nService = I18nService;
declare const index$7_I18nService: typeof I18nService;
declare namespace index$7 {
  export { index$7_I18nService as I18nService };
}

/**
 * Adapters for Node.js specific functionalities, enabling cross-platform compatibility.
 */

/**
 * Creates a Node.js worker thread instance, adapting it to mimic the Web Worker API interface.
 * @param {string} scriptPath - Path to the worker script file (must be resolvable in Node.js).
 * @param {object} options - Worker options.
 * @returns {Promise<Worker | null>} A promise resolving to the adapted Node.js Worker instance, or null if unsupported.
 */
const createNodeWorker = async (scriptPath, options = {}) => {
  if (!Platform.isNode) {
    return null;
  }

  if (!(await features.isWorkerThreadsSupported())) {
    console.warn(
      "Node.js worker_threads module is not available. Cannot create worker.",
    );
    return null;
  }

  try {
    const { Worker } = await import("worker_threads");

    const worker = new Worker(scriptPath, options);

    // Add browser-like properties to make it compatible with Web Worker API
    /** @type {((event: { data: any }) => void) | null} */
    /** @type {any} */ worker.onmessage = null;
    /** @type {((error: any) => void) | null} */
    /** @type {any} */ worker.onerror = null;

    worker.on("message", (message) => {
      if (/** @type {any} */ worker.onmessage) {
        /** @type {any} */ worker.onmessage({ data: message });
      }
    });

    worker.on("error", (error) => {
      if (/** @type {any} */ worker.onerror) {
        /** @type {any} */ worker.onerror(error);
      }
    });

    worker.on("exit", (code) => {
      if (code !== 0) {
        console.warn(`Node.js Worker exited with code ${code}`);
      }
    });

    return /** @type {any} */ worker;
  } catch (error) {
    console.error("Failed to initialize Node.js worker thread:", error);
    return null;
  }
};

declare const index$6_createNodeWorker: typeof createNodeWorker;
declare namespace index$6 {
  export { index$6_createNodeWorker as createNodeWorker };
}

/**
 * @template T
 * @typedef {Object} Observer
 * @property {(value: T) => void} [next] - Called when the observable emits a value
 * @property {(error: any) => void} [error] - Called when the observable encounters an error
 * @property {() => void} [complete] - Called when the observable completes
 */

/**
 * @typedef {Object} Subscription
 * @property {() => void} unsubscribe - Function to unsubscribe from the observable
 */

/**
 * A lightweight implementation of the Observable pattern.
 * Allows for reactive programming and transformation of asynchronous data streams.
 * @template T
 */
class Observable {
  /**
   * @param {(observer: Observer<T>) => (() => void) | void} subscribeFn
   *    The function that defines how the observable emits values. It receives an observer object.
   *    It should return a cleanup function (unsubscribe).
   */
  constructor(subscribeFn) {
    this._subscribe = subscribeFn;
  }

  /**
   * Subscribes to the observable stream.
   * @param {Observer<T> | ((value: T) => void)} observerOrNext - Observer object or next function
   * @param {(error: any) => void} [error] - Error handler function
   * @param {() => void} [complete] - Complete handler function
   * @returns {Subscription} Subscription object with unsubscribe method
   */
  subscribe(observerOrNext, error, complete) {
    const observer = this.normalizeObserver(observerOrNext, error, complete);
    let isUnsubscribed = false;
    /** @type {(() => void) | void} */
    let cleanup;

    const safeObserver = {
      /**
       * @param {T} value
       */
      next: (value) => {
        if (!isUnsubscribed && observer.next) {
          try {
            observer.next(value);
          } catch (/** @type {any} */ err) {
            console.error("Error in observable next handler:", err);
          }
        }
      },
      /**
       * @param {any} err
       */
      error: (err) => {
        if (!isUnsubscribed) {
          isUnsubscribed = true;
          if (observer.error) observer.error(err);
          else console.error("Uncaught error in observable:", err);
          if (cleanup) cleanup();
        }
      },
      complete: () => {
        if (!isUnsubscribed) {
          isUnsubscribed = true;
          if (observer.complete) observer.complete();
          if (cleanup) cleanup();
        }
      },
    };

    setTimeout(() => {
      if (!isUnsubscribed) {
        try {
          cleanup = this._subscribe(safeObserver);
        } catch (err) {
          safeObserver.error(err);
        }
      }
    }, 0);

    return {
      unsubscribe: () => {
        if (!isUnsubscribed) {
          isUnsubscribed = true;
          if (cleanup) cleanup();
        }
      },
    };
  }

  /**
   * Normalize observer parameters
   * @param {Observer<T> | ((value: T) => void)} observerOrNext - Observer object or next function
   * @param {(error: any) => void} [error] - Error handler function
   * @param {() => void} [complete] - Complete handler function
   * @returns {Observer<T>} Normalized observer object
   */
  normalizeObserver(observerOrNext, error, complete) {
    if (typeof observerOrNext === "object" && observerOrNext !== null) {
      return observerOrNext;
    }
    return {
      next: observerOrNext,
      error: error,
      complete: complete,
    };
  }

  /**
   * Applies operators to the observable stream (Functional style).
   * @param {...((source: any) => any)} operators - Observable operators
   * @returns {any} New observable with operators applied
   */
  pipe(...operators) {
    return /** @type {any} */ operators.reduce(
      (source, operator) => operator(source),
      this,
    );
  }

  /**
   * Maps values emitted by the observable.
   * @template U
   * @param {(value: T) => U} transformFn - Function to transform values
   * @returns {Observable<U>} New observable with transformed values
   */
  map(transformFn) {
    return map(transformFn)(this);
  }

  /**
   * Filters values emitted by the observable.
   * @param {(value: T) => boolean} predicateFn - Function to test values
   * @returns {Observable<T>} New observable with filtered values
   */
  filter(predicateFn) {
    return filter(predicateFn)(this);
  }

  /**
   * Takes only the first n values from the observable.
   * @param {number} count - Number of values to take
   * @returns {Observable<T>} New observable with limited values
   */
  take(count) {
    return take(count)(this);
  }

  /**
   * Creates an observable from an async iterator (e.g., GenX async generators) or sync iterator.
   * @template U
   * @param {AsyncIterable<U> | Iterable<U>} iterator - The iterator to convert
   * @returns {Observable<U>} Observable that emits values from the iterator
   */
  static fromIterator(iterator) {
    return new Observable((observer) => {
      let isCancelled = false;

      (async () => {
        try {
          for await (const value of iterator) {
            if (isCancelled) break;
            observer.next?.(value);
          }

          if (!isCancelled) {
            observer.complete?.();
          }
        } catch (error) {
          if (!isCancelled) {
            observer.error?.(error);
          }
        }
      })();

      return () => {
        isCancelled = true;

        if (
          iterator &&
          typeof (/** @type {any} */ iterator.return) === "function"
        ) {
          /** @type {any} */ iterator.return();
        }
      };
    });
  }

  /**
   * Creates an observable from DOM events.
   * @template U
   * @param {EventTarget} target - The event target
   * @param {string} eventName - Name of the event to listen for
   * @returns {Observable<U>} Observable that emits DOM events
   */
  static fromEvent(target, eventName) {
    return new Observable((observer) => {
      /**
       * @param {any} event
       */
      const handler = (event) => observer.next?.(event);
      target.addEventListener(eventName, handler);

      return () => {
        target.removeEventListener(eventName, handler);
      };
    });
  }

  /**
   * Creates an observable from an array
   * @template U
   * @param {U[]} array - Array to convert to observable
   * @returns {Observable<U>} Observable that emits array values
   */
  static from(array) {
    return new Observable((observer) => {
      let isCancelled = false;

      setTimeout(() => {
        if (isCancelled) return;
        try {
          for (const value of array) {
            if (isCancelled) break;
            observer.next?.(value);
          }
          if (!isCancelled) {
            observer.complete?.();
          }
        } catch (error) {
          if (!isCancelled) {
            observer.error?.(error);
          }
        }
      }, 0);

      return () => {
        isCancelled = true;
      };
    });
  }

  /**
   * Creates an observable that emits a single value
   * @template U
   * @param {U} value - Value to emit
   * @returns {Observable<U>} Observable that emits the value
   */
  static of(value) {
    return new Observable((observer) => {
      let isCancelled = false;

      setTimeout(() => {
        if (!isCancelled) {
          observer.next?.(value);
          observer.complete?.();
        }
      }, 0);

      return () => {
        isCancelled = true;
      };
    });
  }

  /**
   * Creates an observable that completes immediately without emitting values
   * @template U
   * @returns {Observable<U>} Empty observable
   */
  static empty() {
    return new Observable((observer) => {
      setTimeout(() => {
        observer.complete?.();
      }, 0);

      return () => {};
    });
  }

  /**
   * Creates an observable that never emits values or completes
   * @template U
   * @returns {Observable<U>} Never-ending observable
   */
  static never() {
    return new Observable(() => {
      return () => {};
    });
  }
}

/**
 * Operator: Maps values emitted by the source observable.
 * @template T, U
 * @param {(value: T) => U} transformFn - Function to transform values
 * @returns {(source: Observable<T>) => Observable<U>} Operator function
 */
const map = (transformFn) => (source) => {
  return new Observable((observer) => {
    const subscription = source.subscribe({
      /**
       * @param {any} value
       */
      next: (value) => {
        try {
          observer.next?.(transformFn(value));
        } catch (error) {
          observer.error?.(error);
        }
      },
      /**
       * @param {any} err
       */
      error: (err) => observer.error?.(err),
      complete: () => observer.complete?.(),
    });

    return subscription.unsubscribe;
  });
};

/**
 * Operator: Filters values emitted by the source observable.
 * @template T
 * @param {(value: T) => boolean} predicateFn - Function to test values
 * @returns {(source: Observable<T>) => Observable<T>} Operator function
 */
const filter = (predicateFn) => (source) => {
  return new Observable((observer) => {
    const subscription = source.subscribe({
      /**
       * @param {any} value
       */
      next: (value) => {
        try {
          if (predicateFn(value)) {
            observer.next?.(value);
          }
        } catch (error) {
          observer.error?.(error);
        }
      },
      /**
       * @param {any} err
       */
      error: (err) => observer.error?.(err),
      complete: () => observer.complete?.(),
    });

    return subscription.unsubscribe;
  });
};

/**
 * Operator: Takes only the first n values from the source observable.
 * @template T
 * @param {number} count - Number of values to take
 * @returns {(source: Observable<T>) => Observable<T>} Operator function
 */
const take = (count) => (source) => {
  return new Observable((observer) => {
    let taken = 0;
    let isCompleted = false;

    const subscription = source.subscribe({
      /**
       * @param {any} value
       */
      next: (value) => {
        if (taken < count && !isCompleted) {
          observer.next?.(value);
          taken++;

          if (taken >= count) {
            isCompleted = true;
            observer.complete?.();
            subscription.unsubscribe();
          }
        }
      },
      /**
       * @param {any} err
       */
      error: (err) => {
        if (!isCompleted) {
          observer.error?.(err);
        }
      },
      complete: () => {
        if (!isCompleted) {
          observer.complete?.();
        }
      },
    });

    return subscription.unsubscribe;
  });
};

type index$5_Observable = Observable;
declare const index$5_Observable: typeof Observable;
declare const index$5_filter: typeof filter;
declare const index$5_map: typeof map;
declare const index$5_take: typeof take;
declare namespace index$5 {
  export {
    index$5_Observable as Observable,
    index$5_filter as filter,
    index$5_map as map,
    index$5_take as take,
  };
}

const State = {
  CLOSED: "CLOSED",
  OPEN: "OPEN",
  HALF_OPEN: "HALF_OPEN",
};

/**
 * Implements the Circuit Breaker pattern to prevent repeated failures.
 * Protects resources by temporarily blocking requests when a service is failing.
 */
class CircuitBreaker extends Emitter {
  /**
   * @param {{ failureThreshold?: number, resetTimeout?: number, successThreshold?: number }} [options]
   */
  constructor(
    options = { failureThreshold: 5, resetTimeout: 30000, successThreshold: 2 },
  ) {
    super();
    this.failureThreshold = options.failureThreshold || 5;
    this.resetTimeout = options.resetTimeout || 30000;
    this.successThreshold = options.successThreshold || 2;

    this.state = State.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.nextAttempt = 0;
  }

  /**
   * Executes an asynchronous operation protected by the circuit breaker.
   * @template T
   * @param {() => Promise<T>} operation - The function to execute.
   * @returns {Promise<T>} The result of the operation or rejects if the circuit is open.
   */
  async execute(operation) {
    if (this.state === State.OPEN) {
      if (Date.now() < this.nextAttempt) {
        const error = new Error("Circuit breaker is OPEN. Failing fast.");
        this.emit("rejected", { error, state: this.state });
        throw error;
      }

      this.transitionTo(State.HALF_OPEN);
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure(error);
      throw error;
    }
  }

  onSuccess() {
    this.failureCount = 0;

    if (this.state === State.HALF_OPEN) {
      this.successCount++;
      if (this.successCount >= this.successThreshold) {
        this.transitionTo(State.CLOSED);
      }
    }
    this.emit("success", {
      state: this.state,
      successCount: this.successCount,
    });
  }

  /**
   * Handles a failure by updating failure count and potentially opening the circuit.
   * @param {any} error - The error that caused the failure.
   */
  onFailure(error) {
    this.failureCount++;

    if (this.state === State.HALF_OPEN) {
      this.transitionTo(State.OPEN);
    } else if (this.failureCount >= this.failureThreshold) {
      this.transitionTo(State.OPEN);
    }
    this.emit("failure", {
      error,
      state: this.state,
      failureCount: this.failureCount,
    });
  }

  /**
   * Transitions the circuit breaker to a new state.
   * @param {string} newState - The new state to transition to.
   */
  transitionTo(newState) {
    if (this.state === newState) return;

    const oldState = this.state;
    this.state = newState;

    if (newState === State.OPEN) {
      this.nextAttempt = Date.now() + this.resetTimeout;
      this.successCount = 0;
    } else if (newState === State.CLOSED) {
      this.failureCount = 0;
      this.successCount = 0;
    }

    this.emit("stateChange", { from: oldState, to: newState });
    console.info(
      `[CircuitBreaker] Transitioned from ${oldState} to ${newState}`,
    );
  }
}

type index$4_CircuitBreaker = CircuitBreaker;
declare const index$4_CircuitBreaker: typeof CircuitBreaker;
declare namespace index$4 {
  export { index$4_CircuitBreaker as CircuitBreaker };
}

const ALGORITHM = "AES-GCM";
const IV_LENGTH = 12;
const PBKDF2_ITERATIONS = 250000;

/**
 * Checks if Web Crypto API is available and throws if not.
 */
function checkSupport() {
  if (!features.isCryptoSupported()) {
    throw new Error(
      "Web Crypto API (SubtleCrypto) is not supported or not available in the current context. Encryption features are disabled.",
    );
  }
}

/**
 * Derives a cryptographic key from a password using PBKDF2.
 * @param {string} password
 * @param {Uint8Array} salt
 * @returns {Promise<CryptoKey>} The derived key.
 */
let deriveKey = async function (password, salt) {
  checkSupport();
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveKey"],
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: /** @type {BufferSource} */ salt,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: ALGORITHM, length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
};

/**
 * Generates a new random salt.
 * @returns {Uint8Array}
 */
let generateSalt = function () {
  checkSupport();
  return crypto.getRandomValues(new Uint8Array(16));
};

/**
 * Encrypts data using AES-GCM.
 * @param {CryptoKey} key
 * @param {object | string} data - The data to encrypt (will be JSON stringified).
 * @returns {Promise<{iv: Uint8Array, ciphertext: ArrayBuffer}>} The IV and ciphertext.
 */
let encryptData = async function (key, data) {
  checkSupport();
  const encoder = new TextEncoder();

  const encodedData = encoder.encode(JSON.stringify(data));

  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

  const ciphertext = await crypto.subtle.encrypt(
    {
      name: ALGORITHM,
      iv: iv,
    },
    key,
    encodedData,
  );

  return { iv, ciphertext };
};

/**
 * Decrypts data using AES-GCM.
 * @param {CryptoKey} key
 * @param {Uint8Array} iv
 * @param {ArrayBuffer} ciphertext
 * @returns {Promise<object | string>} The decrypted data.
 */
let decryptData = async function (key, iv, ciphertext) {
  checkSupport();
  try {
    const decrypted = await crypto.subtle.decrypt(
      {
        name: ALGORITHM,
        iv: /** @type {BufferSource} */ iv,
      },
      key,
      ciphertext,
    );

    const decoder = new TextDecoder();
    const plaintext = decoder.decode(decrypted);

    return JSON.parse(plaintext);
  } catch (e) {
    console.error(
      "Decryption failed (likely incorrect key or corrupted data):",
      e,
    );
    throw new Error("Decryption failed.");
  }
};

/**
 * Converts an ArrayBuffer to a base64 string.
 * @param {ArrayBuffer} buffer - The buffer to convert.
 * @returns {string} The base64 encoded string.
 */
let bufferToBase64 = function (buffer) {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }

  if (typeof globalThis.btoa === "function") {
    return globalThis.btoa(binary);
  }
  if (typeof Buffer === "function") {
    return Buffer.from(binary, "binary").toString("base64");
  }
  throw new Error("Base64 encoding not supported in this environment.");
};

/**
 * Converts a base64 string to an ArrayBuffer.
 * @param {string} base64 - The base64 string to convert.
 * @returns {ArrayBuffer} The decoded ArrayBuffer.
 */
let base64ToBuffer = function (base64) {
  if (typeof globalThis.atob === "function") {
    const binaryString = globalThis.atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }
  if (typeof Buffer === "function") {
    return /** @type {ArrayBuffer} */ Buffer.from(base64, "base64").buffer;
  }
  throw new Error("Base64 decoding not supported in this environment.");
};

/**
 * Exports a cryptographic key.
 * @param {CryptoKey} key - The key to export.
 * @returns {Promise<ArrayBuffer>} The exported key data.
 */
function exportKey(key) {
  throw new Error("Function not implemented.");
}

/**
 * Imports a cryptographic key.
 * @param {ArrayBuffer} exportedKey - The exported key data.
 * @returns {Promise<CryptoKey>} The imported key.
 */
function importKey(exportedKey) {
  throw new Error("Function not implemented.");
}

const MessageType = {
  REGISTER_TASK: "REGISTER_TASK",
  START_JOB: "START_JOB",
  JOB_RESULT: "JOB_RESULT",
  JOB_PROGRESS: "JOB_PROGRESS",
  JOB_ERROR: "JOB_ERROR",
  ABORT_JOB: "ABORT_JOB",
  WORKER_READY: "WORKER_READY",
};

/**
 * @typedef {Object} WorkerServiceOptions
 * @property {number} [poolSize] - Number of workers to initialize
 * @property {string} [cspPolicyName] - Name for the Trusted Types policy (Security)
 */

/**
 * @typedef {Object} JobOptions
 * @property {number} [priority=0] - Job priority (higher numbers = higher priority)
 * @property {number} [chunkSize=100] - Number of iterations before yielding
 * @property {AbortSignal} [signal] - Signal to abort the job
 * @property {(progress: any) => void} [onProgress] - Progress callback
 */

/**
 * @typedef {Object} JobInfo
 * @property {string} jobId - Unique job identifier
 * @property {string} taskName - Name of the task
 * @property {any} context - Task context/parameters
 * @property {number} priority - Job priority
 * @property {number} chunkSize - Chunk size
 * @property {AbortSignal} [signal] - Abort signal
 * @property {(progress: any) => void} [onProgress] - Progress callback
 * @property {(result: any) => void} resolve - Promise resolve function
 * @property {(error: Error) => void} reject - Promise reject function
 * @property {Worker} [worker] - Assigned worker
 */

/**
 * Manages a pool of Web Workers (or Node.js worker threads), dtsributing generator-based tasks.
 * Implements secure task registration and CSP awareness.
 */
class GeneratorWorkerService extends Emitter {
  /**
   * @param {string} workerScriptUrl - The URL (browser) or path (Node.js) of the worker script file
   * @param {WorkerServiceOptions} [options={}] - Configuration options
   */
  constructor(workerScriptUrl, options = {}) {
    super();
    this.baseWorkerScriptUrl = workerScriptUrl;
    this.poolSize =
      options.poolSize ||
      (typeof navigator !== "undefined" && navigator.hardwareConcurrency) ||
      4;
    this.cspPolicyName = options.cspPolicyName || "genx-worker-service";

    /** @type {Worker[]} */
    this.workers = [];
    this.idleWorkers = new AsyncQueue();
    this.activeJobs = new Map();
    /** @type {JobInfo[]} */
    this.jobQueue = [];
    this.registeredTasks = new Set();
    /** @type {any} */
    this.trustedTypesPolicy = null;

    this.isSupported = features.isWorkerSupported() || Platform.isNode;

    if (!this.isSupported) {
      console.error("Workers are not supported in this environment.");
      return;
    }

    this.initCSP();
    this.initWorkers();
  }

  /**
   * (V6 Security) Initializes Content Security Policy (CSP) Trusted Types integration.
   */
  initCSP() {
    if (
      features.isTrustedTypesSupported() &&
      /** @type {any} */ window.trustedTypes
    ) {
      try {
        this.trustedTypesPolicy =
          /** @type {any} */ window.trustedTypes.createPolicy(
            this.cspPolicyName,
            {
              /**
               * @param {string} url - URL to validate
               * @returns {string} The trusted URL
               */
              createScriptURL: (url) => {
                if (url === this.baseWorkerScriptUrl) {
                  return url;
                }
                throw new Error(
                  `Untrusted URL attempted for worker script: ${url}`,
                );
              },
            },
          );
      } catch (error) {
        console.warn("Failed to create Trusted Types policy:", error);
      }
    }
  }

  /**
   * (V6 Architecture) Creates a worker instance (Browser or Node.js), applying CSP policy if available.
   */
  async createWorker() {
    let worker;

    if (Platform.isNode) {
      worker = await createNodeWorker(this.baseWorkerScriptUrl);
    } else {
      let scriptUrl = this.baseWorkerScriptUrl;

      if (this.trustedTypesPolicy) {
        scriptUrl = this.trustedTypesPolicy.createScriptURL(scriptUrl);
      }

      try {
        worker = new Worker(scriptUrl, {
          type: "module",
          credentials: "same-origin",
        });
      } catch (error) {
        console.error("Failed to create browser worker:", error);
        return null;
      }
    }

    if (worker) {
      worker.onmessage = (event) =>
        this.handleWorkerMessage(worker, event.data);
      worker.onerror = (error) => this.handleWorkerError(worker, error);
      /** @type {any} */ worker.isReady = false;
      return worker;
    }
    return null;
  }

  async initWorkers() {
    if (!this.isSupported) return;

    const workerPromises = [];
    for (let i = 0; i < this.poolSize; i++) {
      workerPromises.push(this.createWorker());
    }

    const createdWorkers = await Promise.all(workerPromises);
    this.workers = createdWorkers.filter((w) => w !== null);
  }

  /**
   * Handle messages from workers
   * @param {any} worker - The worker that sent the message
   * @param {any} message - The message data
   */
  handleWorkerMessage(worker, message) {
    const { type, payload, jobId } = message;

    const handlers = {
      [MessageType.WORKER_READY]: () => {
        worker.isReady = true;
        this.idleWorkers.enqueueValue(worker);
        this.processQueue();
        this.emit("workerReady", { worker });
      },
      [MessageType.JOB_RESULT]: () => {
        const job = this.activeJobs.get(jobId);
        if (job) {
          job.resolve(payload);
          this.cleanupJob(jobId, worker);
          this.emit("jobComplete", { jobId, result: payload });
        }
      },
      [MessageType.JOB_PROGRESS]: () => {
        const job = this.activeJobs.get(jobId);
        if (job) {
          job.onProgress?.(payload);
          this.emit("jobProgress", { jobId, progress: payload });
        }
      },
      [MessageType.JOB_ERROR]: () => {
        const job = this.activeJobs.get(jobId);
        if (job) {
          job.reject(new Error(payload.error));
          this.cleanupJob(jobId, worker);
          this.emit("jobError", { jobId, error: payload.error });
        }
      },
    };

    if (handlers[type]) {
      handlers[type]();
    }
  }

  /**
   * Clean up a completed or failed job
   * @param {string} jobId - The job ID
   * @param {any} worker - The worker that was running the job
   */
  cleanupJob(jobId, worker) {
    this.activeJobs.delete(jobId);

    if (worker && worker.isReady && !worker.isTerminating) {
      this.idleWorkers.enqueueValue(worker);
    }
    this.processQueue();
  }

  /**
   * Handle worker errors
   * @param {any} worker - The worker that errored
   * @param {any} error - The error that occurred
   */
  handleWorkerError(worker, error) {
    console.error("Worker encountered a critical error:", error);
    this.emit("workerError", { worker, error });
    this.replaceWorker(worker);
  }

  /**
   * Replace a failed worker with a new one
   * @param {any} worker - The worker to replace
   * @returns {Promise<void>}
   */
  async replaceWorker(worker) {
    worker.isTerminating = true;
    if (worker.terminate) worker.terminate();
    const index = this.workers.indexOf(worker);
    if (index > -1) {
      this.workers.splice(index, 1);
    }

    for (const [jobId, job] of this.activeJobs.entries()) {
      if (job.worker === worker) {
        this.activeJobs.delete(jobId);
        job.priority += 5;
        this.jobQueue.unshift(job);
        this.emit("jobRequeued", { jobId });
      }
    }

    const newWorker = await this.createWorker();
    if (newWorker) {
      this.workers.push(newWorker);

      this.registeredTasks.forEach((taskName) =>
        this.sendRegistration(newWorker, taskName),
      );
    }
    this.processQueue();
  }

  /**
   * Register a task that can be executed by workers
   * @param {string} taskName - Name of the task to register
   */
  registerTask(taskName) {
    if (!this.isSupported) return;

    if (this.registeredTasks.has(taskName)) {
      return;
    }

    this.registeredTasks.add(taskName);

    for (const worker of this.workers) {
      this.sendRegistration(worker, taskName);
    }
  }

  /**
   * Send task registration to a worker
   * @param {any} worker - The worker to send registration to
   * @param {string} taskName - Name of the task to register
   */
  sendRegistration(worker, taskName) {
    const message = {
      type: MessageType.REGISTER_TASK,
      payload: { taskName },
    };

    if (worker.postMessage) {
      worker.postMessage(message);
    }
  }

  /**
   * Submits a job to the service.
   * @param {string} taskName - Name of the task to execute
   * @param {any} context - Context/parameters for the task
   * @param {JobOptions} [options={}] - Job options
   * @returns {Promise<any>} Promise that resolves with the job result
   */
  submitJob(taskName, context, options = {}) {
    if (!this.isSupported) {
      return Promise.reject(new Error("Workers are not supported."));
    }

    if (!this.registeredTasks.has(taskName)) {
      return Promise.reject(
        new Error(
          `Task "${taskName}" is not registered. Use registerTask() first.`,
        ),
      );
    }

    const jobId = `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const { priority = 0, chunkSize = 100, signal, onProgress } = options;

    return new Promise((resolve, reject) => {
      const job = {
        jobId,
        taskName,
        context,
        priority,
        chunkSize,
        signal,
        onProgress,
        resolve,
        reject,
      };

      this.jobQueue.push(job);
      this.emit("jobSubmitted", { jobId, taskName, priority });
      this.processQueue();

      if (signal) {
        signal.addEventListener("abort", () => this.abortJob(jobId, "signal"), {
          once: true,
        });
      }
    });
  }

  async processQueue() {
    if (this.jobQueue.length === 0) return;

    this.jobQueue.sort((a, b) => b.priority - a.priority);

    try {
      const iterator = this.idleWorkers[Symbol.asyncIterator]();
      const { value: worker, done } = await iterator.next();

      if (done || !worker) return;

      if (this.jobQueue.length > 0) {
        const job = this.jobQueue.shift();

        if (!job) {
          this.idleWorkers.enqueueValue(worker);
          this.processQueue();
          return;
        }

        if (job.signal && job.signal.aborted) {
          job.reject(
            new DOMException("Job aborted while queued", "AbortError"),
          );
          this.idleWorkers.enqueueValue(worker);
          this.processQueue();
          return;
        }

        this.activeJobs.set(job.jobId, { ...job, worker });

        const message = {
          type: MessageType.START_JOB,
          jobId: job.jobId,
          payload: {
            taskName: job.taskName,
            context: job.context,
            chunkSize: job.chunkSize,
          },
        };

        worker.postMessage(message);
        this.emit("jobStarted", { jobId: job.jobId });
      } else {
        this.idleWorkers.enqueueValue(worker);
      }
    } catch (error) {
      console.error("Error processing worker queue:", error);
    }
  }

  /**
   * Abort a running or queued job
   * @param {string} jobId - The job ID to abort
   * @param {string} [reason='manual'] - Reason for aborting
   */
  abortJob(jobId, reason = "manual") {
    const job = this.activeJobs.get(jobId);
    if (job) {
      job.worker.postMessage({ type: MessageType.ABORT_JOB, jobId });
      this.emit("jobAborted", { jobId, reason, status: "running" });
    } else {
      const index = this.jobQueue.findIndex((j) => j.jobId === jobId);
      if (index > -1) {
        const [removedJob] = this.jobQueue.splice(index, 1);
        removedJob.reject(
          new DOMException(`Job aborted: ${reason}`, "AbortError"),
        );
        this.emit("jobAborted", { jobId, reason, status: "queued" });
      }
    }
  }
}

/**
 * @typedef {Object} AdaptiveWorkerOptions
 * @property {number} [initialSize] - Initial number of workers
 * @property {number} [maxWorkers] - Maximum number of workers
 * @property {number} [minWorkers] - Minimum number of workers
 * @property {number} [scaleThreshold] - Threshold for scaling up workers
 * @property {number} [scaleDownThreshold] - Threshold for scaling down workers
 * @property {number} [scaleInterval] - Interval for auto-scaling checks
 */

/**
 * (V6 Optimization) An extension of GeneratorWorkerService that dynamically scales the worker pool based on load.
 */
class AdaptiveWorkerPool extends GeneratorWorkerService {
  /**
   * @param {string} workerScriptUrl - The worker script URL
   * @param {AdaptiveWorkerOptions} [options={}] - Configuration options
   */
  constructor(workerScriptUrl, options = {}) {
    const initialSize =
      options.initialSize ||
      (typeof navigator !== "undefined" && navigator.hardwareConcurrency) ||
      4;
    super(workerScriptUrl, { ...options, poolSize: initialSize });

    this.maxWorkers = options.maxWorkers || initialSize * 2;
    this.minWorkers =
      options.minWorkers || Math.max(1, Math.floor(initialSize / 2));
    this.scaleUpThreshold = options.scaleThreshold || 0.8;
    this.scaleDownThreshold = options.scaleDownThreshold || 0.3;
    this.scaleIntervalMs = options.scaleInterval || 5000;

    if (this.isSupported) {
      this.autoScaleInterval = setInterval(
        () => this.autoScale(),
        this.scaleIntervalMs,
      );
    }
  }

  autoScale() {
    if (!this.isSupported || this.workers.length === 0) return;

    const utilization = this.activeJobs.size / this.workers.length;

    if (
      utilization > this.scaleUpThreshold &&
      this.workers.length < this.maxWorkers
    ) {
      this.addWorker();
    } else if (
      utilization < this.scaleDownThreshold &&
      this.workers.length > this.minWorkers
    ) {
      this.removeIdleWorker();
    }

    this.emit("autoScaleMetrics", {
      utilization,
      workers: this.workers.length,
    });
  }

  async addWorker() {
    if (this.workers.length >= this.maxWorkers) return;

    const worker = await this.createWorker();
    if (worker) {
      this.workers.push(worker);

      this.registeredTasks.forEach((taskName) =>
        this.sendRegistration(worker, taskName),
      );
      this.emit("workerAdded", { worker });
    }
  }

  async removeIdleWorker() {
    if (this.workers.length <= this.minWorkers) return;

    try {
      const iterator = this.idleWorkers[Symbol.asyncIterator]();
      const timeout = new Promise((resolve) =>
        setTimeout(() => resolve({ timeout: true }), 100),
      );
      const result = await Promise.race([iterator.next(), timeout]);

      if (result.timeout || result.done) {
        return;
      }

      const worker = result.value;

      worker.isTerminating = true;
      if (worker.terminate) worker.terminate();
      if (/** @type {any} */ worker.unref) /** @type {any} */ worker.unref();

      const index = this.workers.indexOf(worker);
      if (index > -1) {
        this.workers.splice(index, 1);
      }
      this.emit("workerRemoved", { worker });
    } catch (error) {
      console.error("Error during worker removal:", error);
    }
  }

  shutdown() {
    clearInterval(this.autoScaleInterval);

    this.isSupported = false;
    this.idleWorkers.close();
    this.workers.forEach((worker) => {
      if (worker.terminate) worker.terminate();
      if (/** @type {any} */ worker.unref) /** @type {any} */ worker.unref();
    });
    this.activeJobs.forEach((job) =>
      job.reject(new Error("Worker service shut down.")),
    );
    this.activeJobs.clear();
    this.jobQueue = [];
    this.emit("shutdown");
  }
}

/**
 * The corresponding worker script logic (Conceptual).
 * This content should be placed in the file specified by workerScriptUrl (e.g., worker.js).
 */
const WorkerScript = `







const TaskRegistry = {};

const MessageType = {
  REGISTER_TASK: 'REGISTER_TASK',
  START_JOB: 'START_JOB',
  JOB_RESULT: 'JOB_RESULT',
  JOB_PROGRESS: 'JOB_PROGRESS',
  JOB_ERROR: 'JOB_ERROR',
  ABORT_JOB: 'ABORT_JOB',
  WORKER_READY: 'WORKER_READY',
};


const ActiveJobs = new Map();


const environment = {
    postMessage: (msg) => {
        if (typeof self !== 'undefined' && typeof self.postMessage === 'function') {
            self.postMessage(msg);
        } else {

            try {
                const { parentPort } = require('worker_threads');
                if (parentPort) parentPort.postMessage(msg);
            } catch (e) {}
        }
    },
    onMessage: (handler) => {
        if (typeof self !== 'undefined' && typeof self.onmessage !== 'undefined') {
            self.onmessage = (event) => handler(event.data);
        } else {

             try {
                const { parentPort } = require('worker_threads');
                if (parentPort) parentPort.on('message', handler);
            } catch (e) {}
        }
    }
};


environment.onMessage((message) => {
  const { type, payload, jobId } = message;

  const handlers = {
      [MessageType.REGISTER_TASK]: () => {

        if (!TaskRegistry[payload.taskName]) {


        }
      },
      [MessageType.START_JOB]: () => startJob(jobId, payload.taskName, payload.context, payload.chunkSize),
      [MessageType.ABORT_JOB]: () => {
        const job = ActiveJobs.get(jobId);
        if (job) {
            job.aborted = true;
        }
      }
  };

  if (handlers[type]) {
      handlers[type]();
  }
});
/**

 * Start Job function

 * @param {*} jobId - Parameter jobId

 * @param {*} taskName - Parameter taskName

 * @param {*} context - Parameter context

 * @param {*} chunkSize - Parameter chunkSize

 * @returns {Promise} Promise that resolves when operation completes

 */


async function startJob(jobId, taskName, context, chunkSize) {
  try {
    const taskGeneratorFn = TaskRegistry[taskName];
    if (!taskGeneratorFn) {
        throw new Error(\`Task "\${taskName}" not found or not registered in worker.\`);
    }

    const generator = taskGeneratorFn(context);
    const jobState = { generator, aborted: false };
    ActiveJobs.set(jobId, jobState);

    let result = { done: false };
    let iterations = 0;


    while (!result.done) {

        if (jobState.aborted) {
            throw new Error('Job aborted by request.');
        }

        result = generator.next();

        if (!result.done) {

            environment.postMessage({
                type: MessageType.JOB_PROGRESS,
                jobId,
                payload: result.value,
            });
        }

        iterations++;


        if (iterations % chunkSize === 0) {
            await new Promise(resolve => setTimeout(resolve, 0));
        }
    }


    environment.postMessage({
      type: MessageType.JOB_RESULT,
      jobId,
      payload: result.value,
    });

  } catch (error) {

    environment.postMessage({
      type: MessageType.JOB_ERROR,
      jobId,
      payload: { error: error.message },
    });
  } finally {
      ActiveJobs.delete(jobId);
  }
}


environment.postMessage({ type: MessageType.WORKER_READY });
`;

/**
 * (V6 Feature) A collection of common conflict resolution strategies for OfflineDBService.
 */

/**
 * Last-Write-Wins (Timestamp-based). The record with the highest timestamp wins.
 * Requires records to have a 'timestamp' field (or specified field).
 * @param {string} [timestampField] - The field to use for timestamp comparison.
 * @returns {(localRecord: any, remoteRecord: any) => any}
 */
const timestampLWW =
  (timestampField = "timestamp") =>
  (/** @type {any} */ localRecord, /** @type {any} */ remoteRecord) => {
    const localTime = localRecord[timestampField] || 0;
    const remoteTime = remoteRecord[timestampField] || 0;

    if (localTime >= remoteTime) {
      return localRecord;
    } else {
      return remoteRecord;
    }
  };

/**
 * Version-based (Higher Version Wins). The record with the highest version wins.
 * This is the recommended default strategy.
 * @param {any} localRecord - The local record.
 * @param {any} remoteRecord - The remote record.
 * @returns {any} The winning record.
 */
const higherVersionWins = (localRecord, remoteRecord) => {
  const localVersion = localRecord.version || 0;
  const remoteVersion = remoteRecord.version || 0;

  if (localVersion > remoteVersion) {
    return localRecord;
  } else {
    return remoteRecord;
  }
};

/**
 * Simple Merge Resolver. Attempts to merge fields, favoring remote data for conflicting fields.
 * @param {any} localRecord - The local record.
 * @param {any} remoteRecord - The remote record.
 * @returns {any} The merged record.
 */
const simpleMergeRemoteWins = (localRecord, remoteRecord) => {
  const merged = { ...localRecord, ...remoteRecord };

  merged.version = remoteRecord.version;
  if (remoteRecord.timestamp) {
    merged.timestamp = remoteRecord.timestamp;
  }
  return merged;
};

/**
 * Manual Resolver (Placeholder). In a real application, this would trigger a UI prompt.
 * @param {any} localRecord - The local record.
 * @param {any} remoteRecord - The remote record.
 * @returns {Promise<any>} The resolved record.
 */
const manualResolver = async (localRecord, remoteRecord) => {
  console.warn(
    "Manual conflict resolution required. Defaulting to local record.",
    { localRecord, remoteRecord },
  );

  return localRecord;
};

/**
 * Error handling utilities for consistent error management across the library
 */

/**
 * Creates a standardized error with additional context
 * @param {string} message - The error message
 * @param {Record<string, any>} [context] - Additional context for debugging
 * @param {ErrorConstructor} [ErrorType] - The error constructor to use (default: Error)
 * @returns {Error} The created error
 */
function createError(message, context = {}, ErrorType = Error) {
  const error = new ErrorType(message);

  if (context && typeof context === "object") {
    Object.keys(context).forEach((key) => {
      Object.defineProperty(error, key, {
        value: /** @type {Record<string, any>} */ context[key],
        writable: false,
        enumerable: false,
        configurable: true,
      });
    });
  }

  return error;
}

/**
 * Logs an error with consistent formatting and context
 * @param {string} component - The component/module where the error occurred
 * @param {Error|string} error - The error to log
 * @param {object} context - Additional context for debugging
 */
function logError(component, error, context = {}) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : "";

  console.error(`[${component}] ${errorMessage}`, {
    ...context,
    stack: stack || "No stack trace available",
  });
}

/**
 * Wraps an async function to provide consistent error handling
 * @param {Function} fn - The async function to wrap
 * @param {string} component - The component name for logging
 * @param {object} options - Error handling options
 * @param {Function} [options.onError] - Custom error handler
 * @param {boolean} [options.rethrow=true] - Whether to rethrow the error after handling
 * @returns {Function} The wrapped function
 */
function withErrorHandling(fn, component, options = {}) {
  const { onError, rethrow = true } = options;

  return async function wrappedFunction(/** @type {any[]} */ ...args) {
    try {
      // @ts-ignore - Dynamic this context is intentional for error handling wrapper
      return await fn.apply(this, args);
    } catch (error) {
      const enhancedError = createError(
        `Error in ${component}: ${error instanceof Error ? error.message : String(error)}`,
        {
          component,
          originalError: error,
          args: args.length > 0 ? "[redacted for privacy]" : [],
        },
      );

      if (onError) {
        try {
          onError(enhancedError);
        } catch (handlerError) {
          logError(
            "ErrorHandler",
            handlerError instanceof Error ? handlerError : String(handlerError),
            { originalError: error },
          );
        }
      } else {
        logError(component, enhancedError);
      }

      if (rethrow) {
        throw enhancedError;
      }

      return undefined;
    }
  };
}

/**
 * Common error types used throughout the library
 */
class ValidationError extends Error {
  /**
   * @param {string} message - The error message.
   * @param {string | null} [field] - The field that failed validation.
   */
  constructor(message, field = null) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

/**
 * Configuration Error function class
 */
class ConfigurationError extends Error {
  /**
   * @param {string} message - The error message.
   * @param {any} [config] - The configuration that caused the error.
   */
  constructor(message, config = null) {
    super(message);
    this.name = "ConfigurationError";
    this.config = config;
  }
}

/**
 * Network Error function class
 */
class NetworkError extends Error {
  /**
   * @param {string} message - The error message.
   * @param {number | null} [status] - The HTTP status code.
   * @param {string | null} [url] - The URL that caused the error.
   */
  constructor(message, status = null, url = null) {
    super(message);
    this.name = "NetworkError";
    this.status = status;
    this.url = url;
  }
}

/**
 * Timeout Error function class
 */
class TimeoutError extends Error {
  /**
   * @param {string} message - The error message.
   * @param {number | null} [timeout] - The timeout value that was exceeded.
   */
  constructor(message, timeout = null) {
    super(message);
    this.name = "TimeoutError";
    this.timeout = timeout;
  }
}

/**
 * Safely extracts an error message from various error types
 * @param {any} error - The error to extract message from
 * @returns {string} The error message
 */
function getErrorMessage(error) {
  if (typeof error === "string") {
    return error;
  }

  if (error instanceof Error) {
    return error.message;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    typeof error.toString === "function"
  ) {
    return error.toString();
  }

  return "Unknown error occurred";
}

/**
 * Checks if an error is of a specific type or has specific properties
 * @param {any} error - The error to check
 * @param {object} criteria - The criteria to match
 * @param {Function} [criteria.type] - The error constructor to check against
 * @param {string} [criteria.name] - The error name to check
 * @param {string} [criteria.message] - Partial message to search for
 * @returns {boolean} Whether the error matches the criteria
 */
function isErrorType(error, criteria) {
  if (!error) return false;

  if (criteria.type && !(error instanceof criteria.type)) {
    return false;
  }

  if (criteria.name && error.name !== criteria.name) {
    return false;
  }

  if (criteria.message) {
    const errorMessage = getErrorMessage(error);
    if (!errorMessage.includes(criteria.message)) {
      return false;
    }
  }

  return true;
}

/**
 * Retries an async operation with exponential backoff
 * @param {Function} operation - The async operation to retry
 * @param {object} options - Retry options
 * @param {number} [options.maxRetries=3] - Maximum number of retries
 * @param {number} [options.baseDelay=1000] - Base delay in ms
 * @param {number} [options.maxDelay=10000] - Maximum delay in ms
 * @param {Function} [options.shouldRetry] - Function to determine if error should trigger retry
 * @returns {Promise<any>} The result of the operation
 */
async function retryWithBackoff(operation, options = {}) {
  const {
    maxRetries = 3,
    baseDelay = 1000,
    maxDelay = 10000,
    shouldRetry = () => true,
  } = options;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      if (attempt === maxRetries || !shouldRetry(error)) {
        throw error;
      }

      const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

const PENDING_STORE = "_pending_changes";
const SYNC_STATUS_STORE = "_sync_status";

/**
 * @typedef {Object} StoreConfig
 * @property {string} name - Name of the object store
 * @property {string} keyPath - Key path for the store
 */

/**
 * @typedef {Object} DBConfig
 * @property {number} [dbVersion] - The version of the database (for migrations)
 * @property {Array<StoreConfig>} [storeConfigs] - Configuration for object stores
 * @property {Record<number, (db: IDBDatabase, transaction: IDBTransaction) => void>} [migrations] - Functions to run during version upgrades
 */

/**
 * @typedef {Object} SyncStrategy
 * @property {(dbService: OfflineDBService) => void} [init] - Initialize the sync strategy
 * @property {(batch: Array<any>) => Promise<void>} pushChanges - Push local changes to remote
 * @property {(storeName: string, lastSyncTime: number) => Promise<Array<any>>} [pullUpdates] - Pull remote updates
 * @property {() => void} [connect] - Connect to remote service
 */

/**
 * @typedef {Object} Dependencies
 * @property {SyncStrategy} syncStrategy - Strategy for pushing/pulling data
 * @property {(localRecord: any, remoteRecord: any) => Promise<any>} [conflictResolver] - Function to handle sync conflicts
 */

/**
 * Manages IndexedDB operations, synchronization, encryption, and schema migrations.
 */
class OfflineDBService extends Emitter {
  /**
   * @param {string} dbName - Name of the database.
   * @param {DBConfig} config - Configuration object.
   * @param {Dependencies} dependencies - Injected dependencies.
   * @param {CryptoKey|null} [encryptionKey=null] - Optional key for client-side encryption.
   */
  constructor(dbName, config, dependencies, encryptionKey = null) {
    super();
    this.dbName = dbName;
    this.dbVersion = config.dbVersion || 1;
    this.storeConfigs = config.storeConfigs || [];
    this.migrations = config.migrations || {};
    this.db = null;

    this.syncStrategy = dependencies.syncStrategy;
    this.conflictResolver = dependencies.conflictResolver || higherVersionWins;
    this.encryptionKey = encryptionKey;

    this.isOnline =
      Platform.isBrowser &&
      typeof navigator !== "undefined" &&
      navigator.onLine;

    if (!features.isIndexedDBSupported()) {
      console.error(
        "IndexedDB is not supported. OfflineDBService will operate in degraded mode.",
      );
      this.isSupported = false;
      return;
    }
    this.isSupported = true;

    this.setupListeners();
    this.init();
  }

  setupListeners() {
    if (!Platform.isBrowser) return;
    window.addEventListener("online", () =>
      this.handleOnlineStatusChange(true),
    );
    window.addEventListener("offline", () =>
      this.handleOnlineStatusChange(false),
    );
  }

  async init() {
    if (!this.isSupported) return;
    try {
      this.db = await this.openDB();

      if (this.syncStrategy && typeof this.syncStrategy.init === "function") {
        this.syncStrategy.init(this);
      }

      if (this.isOnline && this.syncStrategy) {
        this.sync();
      }
    } catch (error) {
      logError("OfflineDBService", "Failed to initialize OfflineDBService", {
        error,
      });
      this.emit("error", { type: "init", error });
    }
  }

  /**
   * Handle online/offline status changes
   * @param {boolean} online - Whether the device is online
   */
  handleOnlineStatusChange(online) {
    this.isOnline = online;
    this.emit("statusChange", { online });
    if (online && this.isSupported && this.syncStrategy) {
      if (typeof this.syncStrategy.connect === "function") {
        this.syncStrategy.connect();
      }
      this.sync();
    }
  }

  /**
   * (V6 Update) Opens the IndexedDB connection and handles schema migrations.
   * @returns {Promise<IDBDatabase>} The opened database
   */
  openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      /**
       * @param {IDBVersionChangeEvent} event
       */
      request.onupgradeneeded = (event) => {
        const db /** @type {IDBDatabase} */ =
          /** @type {IDBOpenDBRequest} */ event.target.result;
        const transaction /** @type {IDBTransaction} */ =
          /** @type {IDBOpenDBRequest} */ event.target.transaction;
        const oldVersion = event.oldVersion;

        console.info(
          `[OfflineDB] Upgrade needed. Old: ${oldVersion}, New: ${this.dbVersion}`,
        );

        this.initializeSystemStores(db);

        for (let v = oldVersion + 1; v <= this.dbVersion; v++) {
          console.info(`[OfflineDB] Running migration for version ${v}...`);

          this.applyStoreConfigs(db, transaction);

          if (this.migrations[v]) {
            try {
              this.migrations[v](db, transaction);
            } catch (error) {
              console.error(
                `[OfflineDB] Migration failed at version ${v}:`,
                error,
              );
              transaction.abort();
              reject(new Error(`Database migration failed at version ${v}.`));
              return;
            }
          }
        }
      };

      /**
       * @param {Event} event
       */
      request.onsuccess = (event) =>
        resolve(
          /** @type {IDBDatabase} */ /** @type {IDBOpenDBRequest} */ event
            .target.result,
        );
      /**
       * @param {Event} event
       */
      request.onerror = (event) =>
        reject(/** @type {IDBOpenDBRequest} */ event.target.error);
      request.onblocked = () =>
        reject(new Error("IndexedDB connection blocked."));
    });
  }

  /**
   * Initialize system stores for pending changes and sync status
   * @param {IDBDatabase} db - The database instance
   */
  initializeSystemStores(db) {
    if (!db.objectStoreNames.contains(PENDING_STORE)) {
      db.createObjectStore(PENDING_STORE, { autoIncrement: true });
    }
    if (!db.objectStoreNames.contains(SYNC_STATUS_STORE)) {
      db.createObjectStore(SYNC_STATUS_STORE);
    }
  }

  /**
   * Ensures stores defined in storeConfigs exist.
   * @param {IDBDatabase} db - The database instance
   * @param {IDBTransaction} transaction - The transaction instance
   */
  applyStoreConfigs(db, transaction) {
    for (const config of this.storeConfigs) {
      if (!db.objectStoreNames.contains(config.name)) {
        db.createObjectStore(config.name, { keyPath: config.keyPath });
      }
    }
  }

  /**
   * Encrypt a record if encryption key is available
   * @param {any} record - The record to encrypt
   * @param {string} keyPath - The key path for the primary key
   * @returns {Promise<any>} The encrypted record
   */
  async encryptRecord(record, keyPath) {
    if (!this.encryptionKey) return record;
    try {
      const { iv, ciphertext } = await encryptData(this.encryptionKey, record);
      const encryptedRecord = {
        [keyPath]: record[keyPath],
        encrypted: true,
        iv: iv,
        data: ciphertext,
      };
      return encryptedRecord;
    } catch (error) {
      console.error(`Encryption failed for record:`, error);
      throw error;
    }
  }

  /**
   * Decrypt a stored record if it's encrypted
   * @param {any} storedRecord - The stored record to decrypt
   * @returns {Promise<any>} The decrypted record
   */
  async decryptRecord(storedRecord) {
    if (!this.encryptionKey || !storedRecord || !storedRecord.encrypted)
      return storedRecord;
    try {
      const decrypted = await decryptData(
        this.encryptionKey,
        storedRecord.iv,
        storedRecord.data,
      );
      return decrypted;
    } catch (error) {
      return {
        error: "Decryption failed",
        version: -1,
        id: storedRecord.id || "unknown",
      };
    }
  }

  /**
   * Execute operations within an IndexedDB transaction
   * @template T
   * @param {string | string[]} storeNames - Store names to include in transaction
   * @param {IDBTransactionMode} mode - Transaction mode ('readonly' | 'readwrite' | 'versionchange')
   * @param {(tx: IDBTransaction) => Promise<T> | T} operation - Operation to execute
   * @returns {Promise<T>} The result of the operation
   */
  async transaction(storeNames, mode, operation) {
    if (!this.isSupported) {
      throw new Error("IndexedDB not supported.");
    }

    if (!this.db) {
      await this.init();
      if (!this.db) throw new Error("Failed to connect to IndexedDB.");
    }

    return new Promise((resolve, reject) => {
      const stores = Array.isArray(storeNames) ? storeNames : [storeNames];
      /** @type {IDBTransaction} */
      let tx;
      try {
        tx = /** @type {IDBDatabase} */ this.db.transaction(stores, mode);
      } catch (error) {
        reject(error);
        return;
      }

      /** @type {any} */
      let result;

      tx.oncomplete = () => resolve(result);
      /**
       * @param {Event} event
       */
      tx.onerror = (event) =>
        reject(/** @type {IDBRequest} */ event.target?.error);
      /**
       * @param {Event} event
       */
      tx.onabort = (event) =>
        reject(
          /** @type {IDBRequest} */ event.target?.error ||
            new Error("Transaction aborted."),
        );

      tryAsync(() => operation(tx))
        .then((res) => {
          result = res;
        })
        .catch((error) => {
          try {
            if (tx) tx.abort();
          } catch (e) {}
          reject(error);
        });
    });
  }

  /**
   * Sets (adds or updates) a record.
   * @param {string} storeName - Name of the store
   * @param {any} record - The record to store (must have a version field)
   * @returns {AsyncGenerator<{storeName: string, record: any, changeType: string}, void, unknown>}
   */
  async *set(storeName, record) {
    const config = this.storeConfigs.find((c) => c.name === storeName);
    if (!config) throw new Error(`Store "${storeName}" not configured.`);

    if (record.version === undefined) {
      throw new Error(
        "Record must have a 'version' field for synchronization.",
      );
    }

    const encryptedRecord = await this.encryptRecord(record, config.keyPath);

    await this.transaction(
      [storeName, PENDING_STORE],
      "readwrite",
      async (tx) => {
        const dataStore = tx.objectStore(storeName);
        const pendingStore = tx.objectStore(PENDING_STORE);

        dataStore.put(encryptedRecord);

        pendingStore.add({
          storeName,
          recordId: record[config.keyPath],
          type: "set",
          timestamp: Date.now(),
        });
      },
    );

    yield { storeName, record, changeType: "set" };

    if (this.isOnline && this.syncStrategy) {
      this.sync();
    }
  }

  /**
   * Get a record by its ID
   * @param {string} storeName - Name of the store
   * @param {any} id - The record ID
   * @returns {Promise<any | undefined>} The decrypted record or undefined if not found
   */
  async get(storeName, id) {
    const storedRecord = await this.transaction(
      [storeName],
      "readonly",
      (tx) => {
        return new Promise((resolve, reject) => {
          const request = tx.objectStore(storeName).get(id);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      },
    );

    if (storedRecord) {
      return await this.decryptRecord(storedRecord);
    }
    return undefined;
  }

  /**
   * Delete a record by ID
   * @param {string} storeName - Name of the store
   * @param {any} id - The record ID to delete
   * @returns {AsyncGenerator<{storeName: string, recordId: any, changeType: string}, void, unknown>}
   */
  async *clear(storeName, id) {
    const config = this.storeConfigs.find((c) => c.name === storeName);
    if (!config) throw new Error(`Store "${storeName}" not configured.`);

    await this.transaction(
      [storeName, PENDING_STORE],
      "readwrite",
      async (tx) => {
        const dataStore = tx.objectStore(storeName);
        const pendingStore = tx.objectStore(PENDING_STORE);

        dataStore.delete(id);
        pendingStore.add({
          storeName,
          recordId: id,
          type: "delete",
          timestamp: Date.now(),
        });
      },
    );

    yield { storeName, recordId: id, changeType: "delete" };

    if (this.isOnline && this.syncStrategy) {
      this.sync();
    }
  }

  async sync() {
    if (!this.isOnline || !this.syncStrategy || !this.db) return;

    if (this.isSyncing) return;
    this.isSyncing = true;

    this.emit("syncStart");
    try {
      await this.pushChanges();

      if (typeof this.syncStrategy.pullUpdates === "function") {
        await this.pullUpdates();
      }

      this.emit("syncComplete");
    } catch (error) {
      console.error("Synchronization failed:", error);
      this.emit("syncError", error);
    } finally {
      this.isSyncing = false;
    }
  }

  async pushChanges() {
    const pendingChanges = await this.transaction(
      [PENDING_STORE],
      "readonly",
      (tx) => {
        const store = tx.objectStore(PENDING_STORE);
        return Promise.all([
          new Promise((r) => {
            const req = store.getAll();
            req.onsuccess = () => r(req.result);
          }),
          new Promise((r) => {
            const req = store.getAllKeys();
            req.onsuccess = () => r(req.result);
          }),
        ]).then(([changes, keys]) => {
          return changes.map(
            (/** @type {any} */ change, /** @type {number} */ index) => ({
              ...change,
              key: keys[index],
            }),
          );
        });
      },
    );

    if (pendingChanges.length === 0) return;

    const batch = [];
    for (const change of pendingChanges) {
      if (change.type === "set") {
        const record = await this.get(change.storeName, change.recordId);

        if (record && !record.error) {
          batch.push({ ...change, data: record });
        }
      } else if (change.type === "delete") {
        batch.push(change);
      }
    }

    if (batch.length === 0) return;

    await this.syncStrategy.pushChanges(batch);

    await this.transaction([PENDING_STORE], "readwrite", (tx) => {
      const store = tx.objectStore(PENDING_STORE);
      for (const change of pendingChanges) {
        store.delete(change.key);
      }
    });
  }

  async pullUpdates() {
    for (const config of this.storeConfigs) {
      const storeName = config.name;
      const lastSyncTime = await this.getLastSyncTime(storeName);

      const remoteUpdates = await this.syncStrategy?.pullUpdates?.(
        storeName,
        lastSyncTime,
      );

      if (remoteUpdates && remoteUpdates.length > 0) {
        await this.processRemoteUpdates(storeName, remoteUpdates);
      }
    }
  }

  /**
   * (V6) Processes incoming remote updates, handling conflicts and encryption.
   * Can be called directly by real-time SyncStrategies (e.g., WebSocket).
   * @param {string} storeName - Name of the store
   * @param {any[]} remoteUpdates - Array of remote updates to process
   * @returns {Promise<void>}
   */
  async processRemoteUpdates(storeName, remoteUpdates) {
    const config = this.storeConfigs.find((c) => c.name === storeName);
    if (!config) throw new Error(`Store "${storeName}" not configured.`);
    const keyPath = config.keyPath;

    let latestTimestamp = await this.getLastSyncTime(storeName);

    await this.transaction([storeName], "readwrite", async (tx) => {
      const store = tx.objectStore(storeName);

      for (const remoteRecord of remoteUpdates) {
        if (
          remoteRecord.timestamp &&
          remoteRecord.timestamp > latestTimestamp
        ) {
          latestTimestamp = remoteRecord.timestamp;
        }

        const localRecordEncrypted = await new Promise((resolve) => {
          const req = store.get(remoteRecord[keyPath]);
          req.onsuccess = () => resolve(req.result);
        });

        let resolvedRecord = remoteRecord;

        if (localRecordEncrypted) {
          const localRecord = await this.decryptRecord(localRecordEncrypted);

          resolvedRecord = await this.conflictResolver(
            localRecord,
            remoteRecord,
          );
          if (resolvedRecord !== remoteRecord) {
            this.emit("conflictResolved", {
              storeName,
              localRecord,
              remoteRecord,
              resolvedRecord,
            });
          }
        }

        const encryptedRecord = await this.encryptRecord(
          resolvedRecord,
          keyPath,
        );
        store.put(encryptedRecord);
      }
    });

    if (latestTimestamp > (await this.getLastSyncTime(storeName))) {
      await this.updateLastSyncTime(storeName, latestTimestamp);
    }
  }

  /**
   * Get the last sync timestamp for a store
   * @param {string} storeName - Name of the store
   * @returns {Promise<number>} The last sync timestamp (0 if never synced)
   */
  async getLastSyncTime(storeName) {
    const status = await this.transaction(
      [SYNC_STATUS_STORE],
      "readonly",
      (tx) => {
        return new Promise((resolve) => {
          const req = tx.objectStore(SYNC_STATUS_STORE).get(storeName);
          req.onsuccess = () => resolve(req.result);
        });
      },
    );
    return status ? status.lastSyncTime : 0;
  }

  /**
   * Update the last sync timestamp for a store
   * @param {string} storeName - Name of the store
   * @param {number} timestamp - The timestamp to set
   * @returns {Promise<void>}
   */
  async updateLastSyncTime(storeName, timestamp) {
    await this.transaction([SYNC_STATUS_STORE], "readwrite", (tx) => {
      tx.objectStore(SYNC_STATUS_STORE).put(
        { lastSyncTime: timestamp },
        storeName,
      );
    });
  }
}

/**
 * (V6 Feature) Manages the lifecycle of cryptographic keys, focusing on key rotation.
 * This class helps coordinate the process of changing keys and re-encrypting data.
 */
class SecureKeyManager {
  constructor() {
    checkSupport$1("isCryptoSupported", true);
  }

  /**
   * Generates a new key and salt from a user password.
   * @param {string} password - The password to derive the key from.
   * @returns {Promise<{key: CryptoKey, salt: Uint8Array}>} The derived key and salt.
   */
  async generateKeyFromPassword(password) {
    const salt = generateSalt();
    const key = await deriveKey(password, salt);
    return { key, salt };
  }

  /**
   * Coordinates key rotation. Derives a new key and executes a handler to re-encrypt existing data.
   * @param {CryptoKey} oldKey - The current encryption key.
   * @param {string} newPassword - The new password to derive the new key from.
   * @param {(oldKey: CryptoKey, newKey: CryptoKey) => Promise<void>} reencryptionHandler
   *    A function provided by the data service (e.g., OfflineDBService) that handles the data transformation.
   * @returns {Promise<{key: CryptoKey, salt: Uint8Array}>} The new key and salt.
   */
  async rotateKey(oldKey, newPassword, reencryptionHandler) {
    if (typeof reencryptionHandler !== "function") {
      throw new Error(
        "reencryptionHandler function is required for key rotation.",
      );
    }

    const { key: newKey, salt: newSalt } =
      await this.generateKeyFromPassword(newPassword);

    try {
      console.info("[SecureKeyManager] Starting data re-encryption...");

      await reencryptionHandler(oldKey, newKey);
      console.info("[SecureKeyManager] Data re-encryption completed.");
    } catch (error) {
      console.error(
        "[SecureKeyManager] Key rotation failed during data re-encryption:",
        error,
      );

      throw new Error(
        "Key rotation failed. Data integrity may be compromised.",
      );
    }

    return { key: newKey, salt: newSalt };
  }
}

type index$3_AdaptiveWorkerPool = AdaptiveWorkerPool;
declare const index$3_AdaptiveWorkerPool: typeof AdaptiveWorkerPool;
type index$3_GeneratorWorkerService = GeneratorWorkerService;
declare const index$3_GeneratorWorkerService: typeof GeneratorWorkerService;
type index$3_OfflineDBService = OfflineDBService;
declare const index$3_OfflineDBService: typeof OfflineDBService;
type index$3_SecureKeyManager = SecureKeyManager;
declare const index$3_SecureKeyManager: typeof SecureKeyManager;
declare const index$3_WorkerScript: typeof WorkerScript;
declare const index$3_base64ToBuffer: typeof base64ToBuffer;
declare const index$3_bufferToBase64: typeof bufferToBase64;
declare const index$3_decryptData: typeof decryptData;
declare const index$3_deriveKey: typeof deriveKey;
declare const index$3_encryptData: typeof encryptData;
declare const index$3_exportKey: typeof exportKey;
declare const index$3_generateSalt: typeof generateSalt;
declare const index$3_importKey: typeof importKey;
declare namespace index$3 {
  export {
    index$3_AdaptiveWorkerPool as AdaptiveWorkerPool,
    index$3_GeneratorWorkerService as GeneratorWorkerService,
    index$3_OfflineDBService as OfflineDBService,
    index$3_SecureKeyManager as SecureKeyManager,
    index$3_WorkerScript as WorkerScript,
    index$3_base64ToBuffer as base64ToBuffer,
    index$3_bufferToBase64 as bufferToBase64,
    index$3_decryptData as decryptData,
    index$3_deriveKey as deriveKey,
    index$3_encryptData as encryptData,
    index$3_exportKey as exportKey,
    index$3_generateSalt as generateSalt,
    index$3_importKey as importKey,
  };
}

declare const index$2_createReactiveState: typeof createReactiveState;
declare const index$2_stateMachine: typeof stateMachine;
declare namespace index$2 {
  export {
    index$2_createReactiveState as createReactiveState,
    index$2_stateMachine as stateMachine,
  };
}

/**
 * (V6 Feature) Defines synchronization strategies for OfflineDBService.
 */

/**
 * Base class/interface for synchronization strategies.
 */
class SyncStrategy {
  constructor() {
    /** @type {any} */
    this.dbService = null;
  }

  /**
   * Initialize the strategy with a database service
   * @param {any} dbService - The database service instance
   */
  init(dbService) {
    this.dbService = dbService;
  }

  /**
   * Push changes to the remote server
   * @param {any} batch - The batch of changes to push
   * @returns {Promise<void>}
   */
  async pushChanges(batch) {
    throw new Error("Method 'pushChanges()' must be implemented.");
  }

  /**
   * Pull updates from the remote server
   * @param {any} storeName - The name of the store to sync
   * @param {any} lastSyncTime - The timestamp of the last sync
   * @returns {Promise<void>}
   */
  async pullUpdates(storeName, lastSyncTime) {
    throw new Error("Method 'pullUpdates()' must be implemented.");
  }

  /**
   * Connect to the remote service
   */
  connect() {}

  /**
   * Disconnect from the remote service
   */
  disconnect() {}
}

/**
 * Polling strategy using the Fetch API (Standard HTTP).
 */
class PollingSyncStrategy extends SyncStrategy {
  /**
   * @param {object} options
   * @param {string} options.apiUrl - Base URL for the API endpoints.
   * @param {Record<string, string>} [options.headers] - Optional HTTP headers.
   */
  constructor(options) {
    super();
    /** @type {string} */
    this.apiUrl = options.apiUrl;
    /** @type {Record<string, string>} */
    this.headers = options.headers || {};
  }

  /**
   * Push changes to the remote server
   * @param {any} batch - The batch of changes to push
   * @returns {Promise<void>}
   */
  async pushChanges(batch) {
    const response = await fetch(`${this.apiUrl}/sync/push`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...this.headers,
      },
      body: JSON.stringify({ changes: batch }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      throw new Error(
        `Failed to push changes. Status: ${response.status}. Error: ${errorText}`,
      );
    }
  }

  /**
   * Pull updates from the remote server
   * @param {any} storeName - The name of the store to sync
   * @param {any} lastSyncTime - The timestamp of the last sync
   * @returns {Promise<void>}
   */
  async pullUpdates(storeName, lastSyncTime) {
    const response = await fetch(
      `${this.apiUrl}/sync/pull/${storeName}?since=${lastSyncTime}`,
      {
        method: "GET",
        headers: this.headers,
      },
    );

    if (!response.ok) {
      throw new Error(
        `Failed to pull updates for ${storeName}. Status: ${response.status}`,
      );
    }

    const data = await response.json();
    return data.updates || [];
  }
}

/**
 * WebSocket strategy for real-time synchronization.
 */
class WebSocketSyncStrategy extends SyncStrategy {
  /**
   * @param {object} options
   * @param {string} options.wsUrl - WebSocket server URL.
   */
  constructor(options) {
    super();
    /** @type {string} */
    this.wsUrl = options.wsUrl;
    /** @type {WebSocket | null} */
    this.ws = null;
    /** @type {boolean} */
    this.isConnected = false;
  }

  /**
   * Initialize the strategy with a database service
   * @param {any} dbService - The database service instance
   */
  init(dbService) {
    super.init(dbService);
    this.connect();
  }

  /**
   * Connect to the WebSocket server
   */
  connect() {
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.ws = new WebSocket(this.wsUrl);

    this.ws.onopen = () => {
      this.isConnected = true;
      console.info("[WebSocketSync] Connected.");

      if (this.dbService) {
        this.dbService.sync();
      }
    };

    this.ws.onmessage = (/** @param {MessageEvent} event */ event) =>
      this.handleMessage(event);
    this.ws.onclose = () => {
      this.isConnected = false;
      console.info("[WebSocketSync] Disconnected.");
    };
    this.ws.onerror = (error) => console.error("[WebSocketSync] Error:", error);
  }

  /**
   * Handle incoming WebSocket messages
   * @param {any} event - The message event
   */
  handleMessage(event) {
    try {
      const message = JSON.parse(event.data);
      if (message.type === "remote_update" && message.payload) {
        const { storeName, data } = message.payload;

        if (this.dbService && storeName && data) {
          this.dbService.processRemoteUpdates(
            storeName,
            Array.isArray(data) ? data : [data],
          );
        }
      }
    } catch (error) {
      console.error("Error parsing WebSocket message:", error);
    }
  }

  /**
   * Push changes to the remote server
   * @param {any} batch - The batch of changes to push
   * @returns {Promise<void>}
   */
  async pushChanges(batch) {
    if (!this.isConnected) {
      throw new Error("WebSocket not connected. Changes remain queued.");
    }

    if (this.ws) {
      this.ws.send(JSON.stringify({ type: "push", payload: batch }));
    }
  }

  /**
   * Pull updates from the remote server (WebSocket doesn't typically pull, it receives pushes)
   * @param {any} storeName - The name of the store to sync
   * @param {any} lastSyncTime - The timestamp of the last sync
   * @returns {Promise<void>}
   */
  async pullUpdates(storeName, lastSyncTime) {
    console.info(
      "[WebSocketSync] Pull requested. Relying on server push or implementing request/response pattern.",
    );
    // WebSocket typically doesn't pull, it receives pushes
    // This is a no-op for WebSocket strategy
  }

  /**
   * Disconnect from the WebSocket server
   */
  disconnect() {
    if (this.ws) {
      this.ws.close();
    }
  }
}

type index$1_PollingSyncStrategy = PollingSyncStrategy;
declare const index$1_PollingSyncStrategy: typeof PollingSyncStrategy;
type index$1_WebSocketSyncStrategy = WebSocketSyncStrategy;
declare const index$1_WebSocketSyncStrategy: typeof WebSocketSyncStrategy;
declare const index$1_higherVersionWins: typeof higherVersionWins;
declare const index$1_manualResolver: typeof manualResolver;
declare const index$1_simpleMergeRemoteWins: typeof simpleMergeRemoteWins;
declare const index$1_timestampLWW: typeof timestampLWW;
declare namespace index$1 {
  export {
    index$1_PollingSyncStrategy as PollingSyncStrategy,
    index$1_WebSocketSyncStrategy as WebSocketSyncStrategy,
    index$1_higherVersionWins as higherVersionWins,
    index$1_manualResolver as manualResolver,
    index$1_simpleMergeRemoteWins as simpleMergeRemoteWins,
    index$1_timestampLWW as timestampLWW,
  };
}

/**
 * Provides tools for measuring and recording performance metrics.
 */
class PerformanceMonitor extends Emitter {
  constructor() {
    super();

    this.metrics = new Map();

    this.timer =
      typeof performance !== "undefined" &&
      typeof performance.now === "function"
        ? performance
        : Date;
  }

  /**
   * Starts a timer for a specific label.
   * @param {string} label - The metric label.
   * @returns {{ end: (status?: string) => number }} An object with an `end` function to stop the timer.
   */
  time(label) {
    const start = this.timer.now();
    return {
      end: (status = "success") => {
        const duration = this.timer.now() - start;
        this.recordMetric(label, duration, status);
        return duration;
      },
    };
  }

  /**
   * Measures the execution time of an asynchronous operation.
   * @template T
   * @param {string} label - The metric label.
   * @param {() => Promise<T>} operation - The operation to measure.
   * @returns {Promise<T>} The result of the operation.
   */
  async measure(label, operation) {
    const timer = this.time(label);
    try {
      const result = await operation();
      timer.end("success");
      return result;
    } catch (error) {
      timer.end("error");
      throw error;
    }
  }

  /**
   * Records a metric data point.
   * @param {string} label - The metric label.
   * @param {number} duration - The duration in milliseconds.
   * @param {string} [status] - The status of the operation.
   */
  recordMetric(label, duration, status = "default") {
    if (!this.metrics.has(label)) {
      this.metrics.set(label, {
        count: 0,
        totalDuration: 0,
        average: 0,
        min: Infinity,
        max: -Infinity,
      });
    }

    const metric = this.metrics.get(label);
    metric.count++;
    metric.totalDuration += duration;
    metric.average = metric.totalDuration / metric.count;

    if (duration < metric.min) metric.min = duration;
    if (duration > metric.max) metric.max = duration;

    this.emit("metricRecorded", { label, duration, status, metrics: metric });
  }

  /**
   * Generates a summary report of all recorded metrics.
   * @returns {Record<string, any>} The performance report.
   */
  report() {
    /** @type {Record<string, any>} */
    const report = {};
    for (const [label, metrics] of this.metrics.entries()) {
      report[label] = {
        count: metrics.count,
        averageDurationMs: metrics.average.toFixed(3),
        minDurationMs: metrics.min.toFixed(3),
        maxDurationMs: metrics.max.toFixed(3),
        totalDurationMs: metrics.totalDuration.toFixed(3),
      };
    }
    return report;
  }

  /**
   * Clears all recorded metrics.
   */
  clear() {
    this.metrics.clear();
  }
}

const globalPerformanceMonitor = new PerformanceMonitor();

type index_ConfigurationError = ConfigurationError;
declare const index_ConfigurationError: typeof ConfigurationError;
type index_Emitter = Emitter;
declare const index_Emitter: typeof Emitter;
type index_EventBus = EventBus;
declare const index_EventBus: typeof EventBus;
type index_NetworkError = NetworkError;
declare const index_NetworkError: typeof NetworkError;
type index_PerformanceMonitor = PerformanceMonitor;
declare const index_PerformanceMonitor: typeof PerformanceMonitor;
type index_TimeoutError = TimeoutError;
declare const index_TimeoutError: typeof TimeoutError;
type index_ValidationError = ValidationError;
declare const index_ValidationError: typeof ValidationError;
declare const index_createError: typeof createError;
declare const index_debounceAsync: typeof debounceAsync;
declare const index_delay: typeof delay;
declare const index_executeWithConcurrency: typeof executeWithConcurrency;
declare const index_getErrorMessage: typeof getErrorMessage;
declare const index_globalPerformanceMonitor: typeof globalPerformanceMonitor;
declare const index_isErrorType: typeof isErrorType;
declare const index_logError: typeof logError;
declare const index_nextTick: typeof nextTick;
declare const index_promisify: typeof promisify;
declare const index_raceWithInfo: typeof raceWithInfo;
declare const index_retryWithBackoff: typeof retryWithBackoff;
declare const index_throttleAsync: typeof throttleAsync;
declare const index_tryAsync: typeof tryAsync;
declare const index_validateArray: typeof validateArray;
declare const index_validateFunction: typeof validateFunction;
declare const index_validateInstanceOf: typeof validateInstanceOf;
declare const index_validateNonEmptyString: typeof validateNonEmptyString;
declare const index_validateNumber: typeof validateNumber;
declare const index_validateObject: typeof validateObject;
declare const index_validatePositiveNumber: typeof validatePositiveNumber;
declare const index_validateRequired: typeof validateRequired;
declare const index_validateString: typeof validateString;
declare const index_withErrorHandling: typeof withErrorHandling;
declare const index_withPeriodicYield: typeof withPeriodicYield;
declare const index_withTimeout: typeof withTimeout;
declare namespace index {
  export {
    index_ConfigurationError as ConfigurationError,
    index_Emitter as Emitter,
    index_EventBus as EventBus,
    index_NetworkError as NetworkError,
    index_PerformanceMonitor as PerformanceMonitor,
    index_TimeoutError as TimeoutError,
    index_ValidationError as ValidationError,
    index_createError as createError,
    index_debounceAsync as debounceAsync,
    index_delay as delay,
    index_executeWithConcurrency as executeWithConcurrency,
    index_getErrorMessage as getErrorMessage,
    index_globalPerformanceMonitor as globalPerformanceMonitor,
    index_isErrorType as isErrorType,
    index_logError as logError,
    index_nextTick as nextTick,
    index_promisify as promisify,
    index_raceWithInfo as raceWithInfo,
    index_retryWithBackoff as retryWithBackoff,
    index_throttleAsync as throttleAsync,
    index_tryAsync as tryAsync,
    index_validateArray as validateArray,
    index_validateFunction as validateFunction,
    index_validateInstanceOf as validateInstanceOf,
    index_validateNonEmptyString as validateNonEmptyString,
    index_validateNumber as validateNumber,
    index_validateObject as validateObject,
    index_validatePositiveNumber as validatePositiveNumber,
    index_validateRequired as validateRequired,
    index_validateString as validateString,
    index_withErrorHandling as withErrorHandling,
    index_withPeriodicYield as withPeriodicYield,
    index_withTimeout as withTimeout,
  };
}

export {
  index$c as async,
  index$b as core,
  index$a as data,
  index$9 as dom,
  index$8 as forms,
  index$7 as i18n,
  index$6 as platform,
  index$5 as reactive,
  index$4 as resilience,
  index$3 as services,
  index$2 as state,
  index$1 as sync,
  index as utils,
};
