import { expect, test } from "vitest";
import {
  debounceAsync,
  delay,
  fetchPaginatedData,
  filterAsync,
  filterAsyncGenerator,
  flatMapAsync,
  mapAsync,
  mapAsyncGenerator,
  parallelLimit,
  reduceAsync,
  retry,
  takeAsync,
  throttleAsync,
} from "./asyncTools.js";
import { AsyncQueue, pool } from "./concurrency.js";
import { createBufferedChannel, createChannel, go, select } from "./csp.js";
import * as asyncIndex from "./index.js";

async function* createAsyncIterable(arr) {
  for (const item of arr) {
    yield item;
  }
}

/** @type {number[]} */
let results = [];

// Async Tools Tests
test("mapAsyncGenerator maps values of an async iterable", async () => {
  const source = createAsyncIterable([1, 2, 3]);
  const mapped = mapAsyncGenerator(source, (x) => x * 2);
  const result = [];
  for await (const value of mapped) {
    result.push(value);
  }
  expect(result).toEqual([2, 4, 6]);
});

test("mapAsync maps array elements asynchronously", async () => {
  const result = await mapAsync([1, 2, 3], (x) => Promise.resolve(x * 2));
  expect(result).toEqual([2, 4, 6]);
});

test("filterAsyncGenerator filters values of an async iterable", async () => {
  const source = createAsyncIterable([1, 2, 3, 4]);
  const filtered = filterAsyncGenerator(source, (x) => x % 2 === 0);
  const result = [];
  for await (const value of filtered) {
    result.push(value);
  }
  expect(result).toEqual([2, 4]);
});

test("filterAsync filters array elements asynchronously", async () => {
  const result = await filterAsync([1, 2, 3, 4], (x) =>
    Promise.resolve(x % 2 === 0),
  );
  expect(result).toEqual([2, 4]);
});

test("takeAsync takes a specific number of items", async () => {
  const source = createAsyncIterable([1, 2, 3, 4, 5]);
  const taken = takeAsync(source, 3);
  const result = [];
  for await (const value of taken) {
    result.push(value);
  }
  expect(result).toEqual([1, 2, 3]);
});

test("takeAsync handles count larger than iterable", async () => {
  const source = createAsyncIterable([1, 2]);
  const taken = takeAsync(source, 5); // More than available
  const result = [];
  for await (const value of taken) {
    result.push(value);
  }
  expect(result).toEqual([1, 2]);
});

test("flatMapAsync maps and flattens an async iterable", async () => {
  const source = createAsyncIterable([1, 2]);
  const mapped = flatMapAsync(source, (x) => createAsyncIterable([x, x * 2]));
  const result = [];
  for await (const value of mapped) {
    result.push(value);
  }
  expect(result).toEqual([1, 2, 2, 4]);
});

test("flatMapAsync handles non-iterable results", async () => {
  const source = createAsyncIterable([1, 2]);
  const mapped = flatMapAsync(source, (x) => x * 2); // Returns non-iterable
  const result = [];
  for await (const value of mapped) {
    result.push(value);
  }
  expect(result).toEqual([2, 4]);
});

test("flatMapAsync handles null and undefined results", async () => {
  const source = createAsyncIterable([1, 2, 3]);
  const mapped = flatMapAsync(source, (x) =>
    x === 2 ? null : x === 3 ? undefined : x,
  );
  const result = [];
  for await (const value of mapped) {
    result.push(value);
  }
  expect(result).toEqual([1]);
});

test("flatMapAsync handles regular iterables", async () => {
  const source = createAsyncIterable([1, 2]);
  const mapped = flatMapAsync(source, (x) => [x, x * 2]); // Returns regular array
  const result = [];
  for await (const value of mapped) {
    result.push(value);
  }
  expect(result).toEqual([1, 2, 2, 4]);
});

test("debounceAsync debounces an async iterable", async () => {
  async function* source() {
    yield 1;
    await delay(50);
    yield 2;
    yield 3;
    await delay(150);
    yield 4;
  }
  const debounced = debounceAsync(source(), 100);
  const result = [];
  for await (const value of debounced) {
    result.push(value);
  }
  expect(result).toStrictEqual([3, 4]);
});

test("debounceAsync throws error for non-iterable input", async () => {
  try {
    const debounced = debounceAsync(42, 100);
    for await (const value of debounced) {
      // Should not reach here
    }
    expect(true).toBe(false); // Should not reach this line
  } catch (error) {
    expect(error.message).toBe("Provided value is not iterable");
  }
});

test("debounceAsync throws error for null input", async () => {
  try {
    const debounced = debounceAsync(null, 100);
    for await (const value of debounced) {
      // Should not reach here
    }
    expect(true).toBe(false); // Should not reach this line
  } catch (error) {
    expect(error.message).toBe("Provided value is not iterable");
  }
});

test("throttleAsync throttles an async iterable", async () => {
  async function* source() {
    yield 1;
    await delay(60);
    yield 2;
    await delay(60);
    yield 3;
  }
  const throttled = throttleAsync(source(), 100);
  const result = [];
  for await (const value of throttled) {
    result.push(value);
  }
  expect(result).toEqual([1, 3]);
});

test("reduceAsync reduces an array asynchronously", async () => {
  const result = await reduceAsync(
    [1, 2, 3],
    (acc, x) => Promise.resolve(acc + x),
    0,
  );
  expect(result).toBe(6);
});

test("reduceAsync throws error for empty array without initial value", async () => {
  await expect(() => reduceAsync([], (acc, x) => acc + x)).rejects.toThrow(
    "Reduce of empty array with no initial value",
  );
});

test("reduceAsync works without initial value", async () => {
  const result = await reduceAsync([1, 2, 3], (acc, x) =>
    Promise.resolve(acc + x),
  );
  expect(result).toBe(6);
});

test("parallelLimit executes tasks with a concurrency limit", async () => {
  const tasks = [
    () => delay(50).then(() => 1),
    () => delay(50).then(() => 2),
    () => delay(50).then(() => 3),
    () => delay(50).then(() => 4),
  ];
  const results = await parallelLimit(tasks, 2);
  expect(results).toEqual([1, 2, 3, 4]);
});

test("parallelLimit handles task errors", async () => {
  const tasks = [
    () => Promise.resolve(1),
    () => Promise.reject(new Error("task error")),
    () => Promise.resolve(3),
  ];
  const results = await parallelLimit(tasks, 2);
  expect(results[0]).toBe(1);
  expect(results[1]).toBeInstanceOf(Promise);
  expect(results[2]).toBe(3);

  // Verify the rejected promise
  await expect(results[1]).rejects.toThrow("task error");
});

test("retry retries a failing operation", async () => {
  let attempts = 0;
  const operation = async () => {
    attempts++;
    if (attempts < 3) throw new Error("fail");
    return "success";
  };
  const result = await retry(operation, 3, 10);
  expect(result).toBe("success");
  expect(attempts).toBe(3);
});

test("retry throws last error when all retries fail", async () => {
  let attempts = 0;
  const operation = async () => {
    attempts++;
    throw new Error(`fail attempt ${attempts}`);
  };

  await expect(retry(operation, 2, 10)).rejects.toThrow("fail attempt 2");
  expect(attempts).toBe(2);
});

// Concurrency Tests
test("pool executes tasks with a concurrency limit", async () => {
  const tasks = [
    () => delay(50).then(() => 1),
    () => delay(50).then(() => 2),
    () => delay(50).then(() => 3),
    () => delay(50).then(() => 4),
  ];
  results = [];
  for await (const result of pool(tasks, 2)) {
    results.push(result);
  }
  expect(results).toHaveLength(4);
  expect(results).toContain(1);
  expect(results).toContain(2);
  expect(results).toContain(3);
  expect(results).toContain(4);
});

test("AsyncQueue processes tasks sequentially", async () => {
  const queue = new AsyncQueue();
  results = [];
  const t1 = queue.add(async () => {
    await delay(50);
    results.push(1);
    return 1;
  });
  const t2 = queue.add(async () => {
    results.push(2);
    return 2;
  });
  await Promise.all([t1, t2]);
  expect(results).toEqual([1, 2]);
});

test("AsyncQueue can be used as an async iterator", async () => {
  const queue = new AsyncQueue();
  queue.enqueueValue(1);
  queue.enqueueValue(2);
  queue.close();

  results = [];
  for await (const value of queue) {
    results.push(value);
  }
  expect(results).toEqual([1, 2]);
});

test("pool throws RangeError for invalid concurrency limit", async () => {
  const tasks = [() => Promise.resolve(1)];

  try {
    const generator = pool(tasks, 0);
    await generator.next();
    expect(false).toBe(true); // Should not reach here
  } catch (error) {
    expect(error).toBeInstanceOf(RangeError);
  }

  try {
    const generator = pool(tasks, -1);
    await generator.next();
    expect(false).toBe(true); // Should not reach here
  } catch (error) {
    expect(error).toBeInstanceOf(RangeError);
  }
});

test("pool handles empty task list", async () => {
  const tasks = [];
  const results = [];
  for await (const result of pool(tasks, 2)) {
    results.push(result);
  }
  expect(results).toEqual([]);
});

test("AsyncQueue task error handling", async () => {
  const queue = new AsyncQueue();

  const taskPromise = queue.add(async () => {
    throw new Error("Task error");
  });

  await expect(taskPromise).rejects.toThrow("Task error");
});

test("AsyncQueue enqueueValue throws error when closed", () => {
  const queue = new AsyncQueue();
  queue.close();

  expect(() => {
    queue.enqueueValue("value");
  }).toThrow("Cannot enqueue value into a closed AsyncQueue.");
});

test("AsyncQueue async iterator handles pending resolvers and closed state", async () => {
  const queue = new AsyncQueue();

  // Start iterating before any values are added
  const iteratorPromise = (async () => {
    const results = [];
    for await (const value of queue) {
      results.push(value);
    }
    return results;
  })();

  // Add some values after a delay
  setTimeout(() => {
    queue.enqueueValue(1);
    queue.enqueueValue(2);
    queue.close();
  }, 10);

  const results = await iteratorPromise;
  expect(results).toEqual([1, 2]);
});

test("AsyncQueue close resolves pending resolvers when buffer is empty", async () => {
  const queue = new AsyncQueue();

  // Start multiple async iterations
  const iteratorPromises = [
    (async () => {
      const result = [];
      for await (const value of queue) {
        result.push(value);
      }
      return result;
    })(),
    (async () => {
      const result = [];
      for await (const value of queue) {
        result.push(value);
      }
      return result;
    })(),
  ];

  // Close without adding any values
  setTimeout(() => queue.close(), 10);

  const results = await Promise.all(iteratorPromises);
  expect(results).toEqual([[], []]);
});

test("pool with single task executes successfully", async () => {
  const tasks = [() => Promise.resolve(42)];
  const results = [];
  for await (const result of pool(tasks, 1)) {
    results.push(result);
  }
  expect(results).toEqual([42]);
}); // CSP Tests
test("createChannel allows putting and taking values", async () => {
  const channel = createChannel();
  results = [];

  go(async () => {
    for await (const value of channel) {
      results.push(value);
    }
  });

  channel.put(1);
  channel.put(2);
  channel.close();

  await delay(50);

  expect(results).toEqual([1, 2]);
});

test("select chooses the first ready channel", async () => {
  const ch1 = createChannel();
  const ch2 = createChannel();

  const promise1 = go(async () => {
    await delay(50);
    try {
      ch1.put("one");
    } catch (error) {
      // Channel may be closed, ignore
    }
  });
  const promise2 = go(() => ch2.put("two"));

  const result = await select([
    { channel: ch1, action: (v) => `from ch1: ${v}` },
    { channel: ch2, action: (v) => `from ch2: ${v}` },
  ]);

  expect(result).toBe("from ch2: two");
  ch1.close();
  ch2.close();

  // Wait for background promises to complete
  await Promise.allSettled([promise1, promise2]);
});

test("go runs async routines concurrently", async () => {
  let flag = false;
  go(async () => {
    await delay(50);
    flag = true;
  });
  expect(flag).toBe(false);
  await delay(100);
  expect(flag).toBe(true);
});

test("createBufferedChannel blocks when capacity is reached", async () => {
  const channel = createBufferedChannel(1);
  let secondPutFinished = false;

  channel.put(1);
  const putPromise = channel.put(2).then(() => {
    secondPutFinished = true;
  });

  await delay(50);
  expect(secondPutFinished).toBe(false);

  let firstValue;
  for await (const value of channel) {
    firstValue = value;
    break;
  }

  expect(firstValue).toBe(1);
  await delay(50);
  expect(secondPutFinished).toBe(true);

  channel.close();
});

test("createBufferedChannel throws error when putting to closed channel", () => {
  const channel = createBufferedChannel(1);
  channel.close();

  expect(() => {
    channel.put("value");
  }).toThrow("Channel closed");
});

test("createChannel throws error when putting to closed channel", () => {
  const channel = createChannel();
  channel.close();

  expect(() => {
    channel.put("value");
  }).toThrow("Cannot put value into a closed channel.");
});

test("select handles channel errors gracefully", async () => {
  const ch1 = createChannel();
  const ch2 = createChannel();

  // Close one channel to cause an error
  ch1.close();
  ch2.put("success");

  const result = await select([
    { channel: ch1, action: (v) => `from ch1: ${v}` },
    { channel: ch2, action: (v) => `from ch2: ${v}` },
  ]);

  expect(result).toBe("from ch2: success");
});

test("createBufferedChannel handles waiting when buffer has space", async () => {
  const channel = createBufferedChannel(2);
  let firstPutFinished = false;
  let secondPutFinished = false;

  // Fill buffer to capacity
  channel.put(1).then(() => {
    firstPutFinished = true;
  });
  channel.put(2).then(() => {
    secondPutFinished = true;
  });

  await delay(10);
  expect(firstPutFinished).toBe(true);
  expect(secondPutFinished).toBe(true);

  // This should block because buffer is full
  let thirdPutFinished = false;
  channel.put(3).then(() => {
    thirdPutFinished = true;
  });

  await delay(50);
  expect(thirdPutFinished).toBe(false);

  // Drain one value to trigger waiting put
  let firstValue;
  for await (const value of channel) {
    firstValue = value;
    break;
  }

  expect(firstValue).toBe(1);
  await delay(100); // Wait for the delayed resolution
  expect(thirdPutFinished).toBe(true);

  channel.close();
});

test("createBufferedChannel triggers waiting puts when space becomes available", async () => {
  const channel = createBufferedChannel(1);
  let puts = [];

  // Fill to capacity
  channel.put("first").then(() => puts.push("first"));

  // These should wait
  channel.put("second").then(() => puts.push("second"));
  channel.put("third").then(() => puts.push("third"));

  await delay(10);
  expect(puts).toEqual(["first"]);

  // Consume values which should trigger waiting puts
  const values = [];
  for await (const value of channel) {
    values.push(value);
    if (values.length === 3) break;
  }

  expect(values).toEqual(["first", "second", "third"]);

  channel.close();
});

test("select handles iterator errors in done condition", async () => {
  const ch1 = createChannel();
  const ch2 = createChannel();

  // Create a mock channel that simulates iterator.next() returning done: true
  const mockChannel = {
    iterate: function () {
      return {
        next: async () => ({ value: undefined, done: true }),
      };
    },
  };

  ch2.put("success");

  const result = await select([
    { channel: mockChannel, action: (v) => `from mock: ${v}` },
    { channel: ch2, action: (v) => `from ch2: ${v}` },
  ]);

  expect(result).toBe("from ch2: success");
});
test("fetchPaginatedData fetches paginated data", async () => {
  // Mock global fetch
  const originalFetch = global.fetch;
  let callCount = 0;

  global.fetch = async (url) => {
    callCount++;
    if (url === "page1") {
      return {
        ok: true,
        json: async () => ({ data: "page1data", hasNext: true }),
      };
    } else if (url === "page2") {
      return {
        ok: true,
        json: async () => ({ data: "page2data", hasNext: false }),
      };
    }
    throw new Error("Unexpected URL");
  };

  try {
    const getNextUrl = (response, data) => (data.hasNext ? "page2" : null);
    const generator = fetchPaginatedData("page1", getNextUrl);

    const results = [];
    for await (const data of generator) {
      results.push(data);
    }

    expect(results).toEqual([
      { data: "page1data", hasNext: true },
      { data: "page2data", hasNext: false },
    ]);
    expect(callCount).toBe(2);
  } finally {
    global.fetch = originalFetch;
  }
});

test("fetchPaginatedData handles HTTP errors", async () => {
  const originalFetch = global.fetch;

  global.fetch = async () => ({
    ok: false,
    status: 404,
  });

  try {
    const getNextUrl = () => null;
    const generator = fetchPaginatedData("badurl", getNextUrl);

    await expect(async () => {
      for await (const data of generator) {
        // Should not reach here
      }
    }).rejects.toThrow("HTTP error! status: 404");
  } finally {
    global.fetch = originalFetch;
  }
});

test("index exports all async modules", () => {
  expect(asyncIndex).toBeDefined();
  expect(asyncIndex.debounceAsync).toBeDefined();
  expect(asyncIndex.createChannel).toBeDefined();
  expect(asyncIndex.AsyncQueue).toBeDefined();
});
