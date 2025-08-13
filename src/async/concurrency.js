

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
      const result = await Promise.race(Array.from(executing).map(p => p.then(res => ({ status: 'fulfilled', value: res })).catch(err => ({ status: 'rejected', reason: err }))));

      if (result.status === 'rejected') {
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
export class AsyncQueue {
  constructor() {

    this.taskChain = Promise.resolve();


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
          return result;
        })
        .catch(error => {
          reject(error);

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

      const resolve = this.pendingResolvers.shift();
      resolve({ value, done: false });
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
