/**
 * @file concurrency.test.js - Unit Tests for Concurrency Module
 * @description Node.js unit tests using node:test and node:assert
 */

import assert from 'node:assert';
import { describe, test } from 'node:test';
import { AsyncQueue, pool } from './concurrency.js';

describe('Concurrency Module', () => {
  describe('pool function', () => {
    test('should execute tasks with concurrency limit', async () => {
      let runningCount = 0;
      let maxConcurrent = 0;
      const results = [];

      const tasks = Array.from({ length: 5 }, (_, i) => async () => {
        runningCount++;
        maxConcurrent = Math.max(maxConcurrent, runningCount);
        await new Promise(resolve => setTimeout(resolve, 50));
        runningCount--;
        return i;
      });

      for await (const result of pool(tasks, 2)) {
        results.push(result);
      }

      assert.strictEqual(results.length, 5);
      assert.ok(maxConcurrent <= 2, `Max concurrent should be <= 2, was ${maxConcurrent}`);
      assert.deepStrictEqual(results.sort(), [0, 1, 2, 3, 4]);
    });

    test('should handle empty task array', async () => {
      const results = [];
      for await (const result of pool([], 5)) {
        results.push(result);
      }
      assert.deepStrictEqual(results, []);
    });

    test('should throw error for invalid concurrency limit', async () => {
      try {
        const generator = pool([async () => 1], 0);
        await generator.next();
        assert.fail('Should have thrown an error');
      } catch (error) {
        assert.ok(error instanceof RangeError);
        assert.strictEqual(error.message, 'Concurrency limit must be greater than 0.');
      }
    });

    test('should handle single task', async () => {
      const tasks = [async () => 'single result'];
      const results = [];

      for await (const result of pool(tasks, 1)) {
        results.push(result);
      }

      assert.deepStrictEqual(results, ['single result']);
    });

    test('should handle concurrency limit larger than task count', async () => {
      const tasks = [
        async () => {
          await new Promise(resolve => setTimeout(resolve, 10));
          return 1;
        },
        async () => {
          await new Promise(resolve => setTimeout(resolve, 10));
          return 2;
        }
      ];
      const results = [];

      for await (const result of pool(tasks, 10)) {
        results.push(result);
      }

      assert.strictEqual(results.length, 2);
      assert.ok(results.includes(1));
      assert.ok(results.includes(2));
    });
  });

  describe('AsyncQueue', () => {
    test('should execute tasks sequentially', async () => {
      const queue = new AsyncQueue();
      const executionOrder = [];

      const task1 = async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
        executionOrder.push(1);
        return 'task1';
      };

      const task2 = async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
        executionOrder.push(2);
        return 'task2';
      };

      const task3 = async () => {
        executionOrder.push(3);
        return 'task3';
      };

      const promises = [
        queue.add(task1),
        queue.add(task2),
        queue.add(task3)
      ];

      const results = await Promise.all(promises);

      assert.deepStrictEqual(results, ['task1', 'task2', 'task3']);
      assert.deepStrictEqual(executionOrder, [1, 2, 3]);
    });

    test('should handle task errors without breaking the chain', async () => {
      const queue = new AsyncQueue();
      const executionOrder = [];

      const task1 = async () => {
        executionOrder.push(1);
        throw new Error('Task 1 failed');
      };

      const task2 = async () => {
        executionOrder.push(2);
        return 'task2 success';
      };

      const promise1 = queue.add(task1);
      const promise2 = queue.add(task2);

      try {
        await promise1;
        assert.fail('Should have thrown an error');
      } catch (error) {
        assert.strictEqual(error.message, 'Task 1 failed');
      }

      const result2 = await promise2;
      assert.strictEqual(result2, 'task2 success');
      assert.deepStrictEqual(executionOrder, [1, 2]);
    });

    test('should work as async iterator with enqueueValue', async () => {
      const queue = new AsyncQueue();
      const results = [];


      const consumePromise = (async () => {
        for await (const value of queue) {
          results.push(value);
          if (value === 'end') break;
        }
      })();


      await new Promise(resolve => setTimeout(resolve, 10));
      queue.enqueueValue('value1');
      await new Promise(resolve => setTimeout(resolve, 10));
      queue.enqueueValue('value2');
      await new Promise(resolve => setTimeout(resolve, 10));
      queue.enqueueValue('end');
      queue.close();

      await consumePromise;
      assert.deepStrictEqual(results, ['value1', 'value2', 'end']);
    });

    test('should handle immediate consumption when values are buffered', async () => {
      const queue = new AsyncQueue();


      queue.enqueueValue('buffered1');
      queue.enqueueValue('buffered2');
      queue.close();

      const results = [];
      for await (const value of queue) {
        results.push(value);
      }

      assert.deepStrictEqual(results, ['buffered1', 'buffered2']);
    });

    test('should throw error when enqueuing to closed queue', () => {
      const queue = new AsyncQueue();
      queue.close();

      assert.throws(() => {
        queue.enqueueValue('should fail');
      }, /Cannot enqueue value into a closed AsyncQueue/);
    });

    test('should handle empty queue that is closed', async () => {
      const queue = new AsyncQueue();
      queue.close();

      const results = [];
      for await (const value of queue) {
        results.push(value);
      }

      assert.deepStrictEqual(results, []);
    });

    test('should handle mixed task execution and value iteration', async () => {
      const queue = new AsyncQueue();


      const taskPromise = queue.add(async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
        return 'task result';
      });


      queue.enqueueValue('iterator value');
      queue.close();

      const taskResult = await taskPromise;
      assert.strictEqual(taskResult, 'task result');

      const iteratorResults = [];
      for await (const value of queue) {
        iteratorResults.push(value);
      }
      assert.deepStrictEqual(iteratorResults, ['iterator value']);
    });
  });
});
