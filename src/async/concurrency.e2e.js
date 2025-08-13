/**
 * @file concurrency.e2e.js - End-to-End Tests for Concurrency Module
 * @description Playwright-based integration tests for browser environment
 */

import { expect, test } from '@playwright/test';

test.describe('Concurrency Module E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    
    await page.goto('data:text/html,<html><head><title>Concurrency Tests</title></head><body><div id="output"></div></body></html>');
  });

  test('pool function should work in browser environment', async ({ page }) => {
    
    const result = await page.evaluate(async () => {      
      /**
      
       * Executes tasks with concurrency control
      
       * @param {*} tasks - Parameter tasks
      
       * @param {*} limit - Parameter limit
      
       * @returns {AsyncGenerator} Async generator function
      
       */

      
      async function* pool(tasks, limit) {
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

        for (let i = 0; i < limit; i++) {
          const nextTask = iterator.next();
          if (nextTask.done) break;
          managePromise(nextTask.value);
        }

        while (executing.size > 0) {
          try {
            const result = await Promise.race(Array.from(executing).map(p =>
              p.then(res => ({ status: 'fulfilled', value: res }))
                .catch(err => ({ status: 'rejected', reason: err }))));

            if (result.status === 'rejected') {
              throw result.reason;
            }

            yield result.value;

            if (executing.size < limit) {
              const nextTask = iterator.next();
              if (!nextTask.done) {
                managePromise(nextTask.value);
              }
            }

            if (executing.size === 0 && iterator.next().done) {
              break;
            }
          } catch (error) {
            throw error;
          }
        }
      }

      let runningCount = 0;
      let maxConcurrent = 0;
      const results = [];

      const tasks = Array.from({ length: 3 }, (_, i) => async () => {
        runningCount++;
        maxConcurrent = Math.max(maxConcurrent, runningCount);
        await new Promise(resolve => setTimeout(resolve, 100));
        runningCount--;
        return i;
      });

      for await (const result of pool(tasks, 2)) {
        results.push(result);
      }

      return { results: results.sort(), maxConcurrent };
    });

    expect(result.results).toEqual([0, 1, 2]);
    expect(result.maxConcurrent).toBeLessThanOrEqual(2);
  });

  test('AsyncQueue should work in browser environment', async ({ page }) => {
    const result = await page.evaluate(async () => {      
      /**
      
       * Asynchronous FIFO queue implementation class
      
       */

      
      class AsyncQueue {
        constructor() {
          this.taskChain = Promise.resolve();
          this.valueBuffer = [];
          this.pendingResolvers = [];
          this.isClosed = false;
        }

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

        close() {
          this.isClosed = true;
          while (this.pendingResolvers.length > 0 && this.valueBuffer.length === 0) {
            this.pendingResolvers.shift()({ value: undefined, done: true });
          }
        }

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

      const queue = new AsyncQueue();
      let executionOrder = [];

      const task1 = () => new Promise(resolve => {
        setTimeout(() => {
          executionOrder.push(1);
          resolve('task1');
        }, 50);
      });

      const task2 = () => new Promise(resolve => {
        setTimeout(() => {
          executionOrder.push(2);
          resolve('task2');
        }, 20);
      });

      const [result1, result2] = await Promise.all([
        queue.add(task1),
        queue.add(task2)
      ]);

      return { result1, result2, executionOrder };
    });

    expect(result.result1).toBe('task1');
    expect(result.result2).toBe('task2');
    expect(result.executionOrder).toEqual([1, 2]);
  });

  test('AsyncQueue async iteration should work in browser', async ({ page }) => {
    const result = await page.evaluate(async () => {      /**
       * Asynchronous FIFO queue implementation class
       */

      class AsyncQueue {
        constructor() {
          this.valueBuffer = [];
          this.pendingResolvers = [];
          this.isClosed = false;
        }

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

        close() {
          this.isClosed = true;
          while (this.pendingResolvers.length > 0 && this.valueBuffer.length === 0) {
            this.pendingResolvers.shift()({ value: undefined, done: true });
          }
        }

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

      const queue = new AsyncQueue();
      const values = [];

      setTimeout(() => {
        queue.enqueueValue('first');
        queue.enqueueValue('second');
        queue.close();
      }, 100);

      for await (const value of queue) {
        values.push(value);
      }

      return values;
    });

    expect(result).toEqual(['first', 'second']);
  });
});
