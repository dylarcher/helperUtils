// src/async/concurrency.js

/**
 * Executes asynchronous tasks concurrently with a specified limit.
 * @param {Iterable<() => Promise<T>>} tasks - An iterable of functions that return a Promise (the tasks).
 * @param {number} limit - The maximum number of concurrent tasks.
 * @yields {T} The result of a completed task (in completion order).
 */
export async function* pool(tasks, limit) {
  if (limit <= 0) {
    throw new RangeError("Concurrency limit must be greater than 0.");
  }

  const executing = new Set();
  const iterator = tasks[Symbol.iterator]();

  // Helper to manage the lifecycle of a promise in the pool
  const managePromise = (taskFn) => {
    const promise = taskFn();
    executing.add(promise);
    promise.finally(() => executing.delete(promise));
    return promise;
  };

  // Initialize the pool
  for (let i = 0; i < limit; i++) {
    const nextTask = iterator.next();
    if (nextTask.done) break;
    managePromise(nextTask.value);
  }

  while (executing.size > 0) {
    try {
      // Wait for the fastest task to complete (or reject).
      // We use Promise.race on a map of promises that resolve with their own result or reject.
      const result = await Promise.race(Array.from(executing).map(p => p.then(res => ({ status: 'fulfilled', value: res })).catch(err => ({ status: 'rejected', reason: err }))));

      if (result.status === 'rejected') {
        // Propagate the error downstream.
        throw result.reason;
      }

      yield result.value;

      // Replenish the pool if tasks remain
      if (executing.size < limit) {
        const nextTask = iterator.next();
        if (!nextTask.done) {
          managePromise(nextTask.value);
        }
      }

      // Ensure loop termination if iterator is exhausted and pool drains
      if (executing.size === 0 && iterator.next().done) {
        break;
      }

    } catch (error) {
      // Handle errors from the pool.
      throw error;
    }
  }
}

/**
 * A simple asynchronous queue (FIFO) for managing sequential task execution or buffering stream data.
 */
export class AsyncQueue {
  constructor() {
    // --- Task Queue (Sequential execution) ---
    this.taskChain = Promise.resolve();

    // --- Value Buffer (Async Iterator functionality) ---
    this.valueBuffer = [];
    this.pendingResolvers = [];
    this.isClosed = false;
  }

  /**
   * Adds a task to the queue for sequential execution.
   * @param {() => Promise<T>} task - The task function.
   * @returns {Promise<T>} A promise that resolves with the task's result.
   */
  add(task) {
    return new Promise((resolve, reject) => {
      this.taskChain = this.taskChain
        .then(() => task())
        .then(result => {
          resolve(result);
          return result; // Keep the chain going
        })
        .catch(error => {
          reject(error);
          // Return resolved promise so the chain doesn't break for subsequent tasks
          return Promise.resolve();
        });
    });
  }

  /**
   * Enqueues a value to be consumed by the async iterator.
   */
  enqueueValue(value) {
    if (this.isClosed) {
      throw new Error("Cannot enqueue value into a closed AsyncQueue.");
    }

    if (this.pendingResolvers.length > 0) {
      // If someone is waiting, resolve their promise immediately
      const resolve = this.pendingResolvers.shift();
      resolve({ value, done: false });
    } else {
      // Otherwise, buffer the value
      this.valueBuffer.push(value);
    }
  }

  /**
   * Closes the queue. Consumers can drain the buffer, but no new values can be added.
   */
  close() {
    this.isClosed = true;
    // Notify pending resolvers that the queue is closed (only if the buffer is empty)
    while (this.pendingResolvers.length > 0 && this.valueBuffer.length === 0) {
      this.pendingResolvers.shift()({ value: undefined, done: true });
    }
  }

  /**
   * Creates an async iterator over the queue, allowing consumption of values added via `enqueueValue`.
   */
  async *[Symbol.asyncIterator]() {
    while (true) {
      const result = await new Promise(resolve => {
        if (this.valueBuffer.length > 0) {
          // If values are buffered, resolve immediately
          resolve({ value: this.valueBuffer.shift(), done: false });
        } else if (this.isClosed) {
          // Buffer empty and queue closed
          resolve({ value: undefined, done: true });
        } else {
          // Otherwise, wait for a new value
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
