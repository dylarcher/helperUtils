

/**
 * @template T, R
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {function(T): Promise<R>|R} transformFn
 * @returns {AsyncGenerator<R, void, unknown>}
 */
export async function* mapAsyncGenerator(iterable, transformFn) {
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
export async function mapAsync(array, transformFn) {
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
export async function* filterAsyncGenerator(iterable, predicateFn) {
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
export async function filterAsync(array, predicateFn) {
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
export async function* takeAsync(iterable, count) {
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
export async function* flatMapAsync(iterable, mapFn) {
    for await (const item of iterable) {
        const result = await mapFn(item);
        
      if (result && (/** @type {any} */(result)[Symbol.asyncIterator] || /** @type {any} */(result)[Symbol.iterator])) {
        for await (const subItem of /** @type {any} */(result)) {
                yield subItem;
            }
        } else if (result !== undefined && result !== null) {
            
        yield /** @type {any} */(result);
        }
    }
}

/**
 * Helper function to create a delay.
 * @param {number} ms - The delay in milliseconds
 * @returns {Promise<void>}
 */
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Debounces an async iterable, yielding a value only after a specified time has passed without another value arriving.
 * @template T
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {number} ms
 * @returns {AsyncGenerator<T, void, unknown>}
 */
export async function* debounceAsync(iterable, ms) {
    
  const iterator = /** @type {any} */(iterable)[Symbol.asyncIterator] ? /** @type {any} */(iterable)[Symbol.asyncIterator]() : /** @type {any} */(iterable)[Symbol.iterator]();
  /** @type {ReturnType<typeof setTimeout>|null} */
    let timeoutId = null;
    let latestValue = undefined;
    let hasValue = false;

    while (true) {
        
        
        const nextItemPromise = Promise.resolve(iterator.next()).catch(err => ({ done: true, error: err }));

        const timeoutPromise = new Promise(resolve => {
            
             if (timeoutId) clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
                resolve({ timeout: true });
            }, ms);
        });

        const result = await Promise.race([nextItemPromise, timeoutPromise]);

        
        if (timeoutId) {
             clearTimeout(timeoutId);
             timeoutId = null;
        }

        if (result.error) {
            throw result.error;
        }

        if (result.timeout) {
            
            if (hasValue) {
                yield latestValue;
                hasValue = false;
                latestValue = undefined;
            }
            
            continue;
        }

        
        if (result.done) {
            
            if (hasValue) {
                yield latestValue;
            }
            break;
        }

        
        latestValue = result.value;
        hasValue = true;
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
export async function* throttleAsync(iterable, ms) {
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
 * @param {RequestInit} [options={}]
 * @param {function(Response, T): Promise<string|null>|string|null} getNextUrlFn
 * @returns {AsyncGenerator<T, void, unknown>}
 */
/**
 * Fetches paginated data from an API until all pages are retrieved.
 * @template T
 * @param {string} initialUrl
 * @param {function(Response, T): Promise<string|null>|string|null} getNextUrlFn
 * @param {RequestInit} [options={}]
 * @returns {AsyncGenerator<T, void, unknown>}
 */
export async function* fetchPaginatedData(initialUrl, getNextUrlFn, options = {}) {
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


export { delay };

/**
 * Reduces array items asynchronously
 * @template T, R
 * @param {T[]} array
 * @param {function(R, T): Promise<R>|R} reducerFn
 * @param {R} [initialValue]
 * @returns {Promise<R>}
 */
export async function reduceAsync(array, reducerFn, initialValue) {
  if (array.length === 0 && initialValue === undefined) {
    throw new TypeError('Reduce of empty array with no initial value');
  }

  /** @type {R} */
  let accumulator;
  let startIndex = 0;

  if (initialValue === undefined) {
    
    accumulator = /** @type {R} */ (/** @type {unknown} */ (array[0]));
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
export async function parallelLimit(tasks, limit) {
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
export async function retry(operation, maxRetries, delayMs = 0) {
  let lastError;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries - 1 && delayMs > 0) {
        await delay(delayMs);
      }
    }
  }

  throw lastError;
}
