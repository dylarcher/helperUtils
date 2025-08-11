// src/async/asyncTools.js

/**
 * Lazily applies an asynchronous transformation function to each item in an async iterable.
 */
export async function* mapAsync(iterable, transformFn) {
  for await (const item of iterable) {
    yield await transformFn(item);
  }
}

/**
 * Lazily filters items in an async iterable based on an asynchronous predicate function.
 */
export async function* filterAsync(iterable, predicateFn) {
  for await (const item of iterable) {
    if (await predicateFn(item)) {
      yield item;
    }
  }
}

/**
 * Lazily takes the first 'count' items from an async iterable.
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
 */
export async function* flatMapAsync(iterable, mapFn) {
    for await (const item of iterable) {
        const result = await mapFn(item);
        // Ensure result is iterable/async iterable before yielding from it
        if (result && (result[Symbol.asyncIterator] || result[Symbol.iterator])) {
            for await (const subItem of result) {
                yield subItem;
            }
        } else if (result !== undefined && result !== null) {
            // Handle cases where mapFn returns a single item instead of an iterable
            yield result;
        }
    }
}

/**
 * Helper function to create a delay.
 */
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Debounces an async iterable, yielding a value only after a specified time has passed without another value arriving.
 */
export async function* debounceAsync(iterable, ms) {
    // Manually manage the iterator to handle race conditions between next() and the timer.
    const iterator = iterable[Symbol.asyncIterator] ? iterable[Symbol.asyncIterator]() : iterable[Symbol.iterator]();
    let timeoutId = null;
    let latestValue = undefined;
    let hasValue = false;

    while (true) {
        // Race the next item arrival against the debounce timer.
        // Ensure iterator.next() is treated as a promise even if it's a sync iterator.
        const nextItemPromise = Promise.resolve(iterator.next()).catch(err => ({ done: true, error: err }));

        const timeoutPromise = new Promise(resolve => {
            // Clear previous timeout if it exists before setting a new one
             if (timeoutId) clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
                resolve({ timeout: true });
            }, ms);
        });

        const result = await Promise.race([nextItemPromise, timeoutPromise]);

        // Clear the timeout immediately after the race settles.
        if (timeoutId) {
             clearTimeout(timeoutId);
             timeoutId = null;
        }

        if (result.error) {
            throw result.error;
        }

        if (result.timeout) {
            // Timeout occurred. If we have a pending value, yield it.
            if (hasValue) {
                yield latestValue;
                hasValue = false;
                latestValue = undefined;
            }
            // Continue waiting for the next item.
            continue;
        }

        // A new item arrived (result is IteratorResult).
        if (result.done) {
            // The stream ended. Yield any pending value before finishing.
            if (hasValue) {
                yield latestValue;
            }
            break;
        }

        // Store the new value and reset the timer (handled by the next iteration's race).
        latestValue = result.value;
        hasValue = true;
    }
}


/**
 * Throttles an async iterable, yielding a value at most once every specified interval.
 * (Rate limiting).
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
 */
export async function* fetchPaginatedData(initialUrl, options = {}, getNextUrlFn) {
  let currentUrl = initialUrl;

  while (currentUrl) {
    const response = await fetch(currentUrl, options);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    yield data;

    // Use the provided function to determine the next URL
    currentUrl = await getNextUrlFn(response, data);
  }
}
