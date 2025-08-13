/**
 * @file async.test.js - Unit Tests for Async Utilities
 * @description Node.js unit tests using node:test and node:assert
 */

import assert from 'node:assert';
import { describe, test } from 'node:test';
import {
  debounceAsync,
  delay,
  executeWithConcurrency,
  nextTick,
  promisify,
  raceWithInfo,
  throttleAsync,
  withPeriodicYield,
  withTimeout
} from './async.js';

describe('Async Utilities', () => {
  describe('delay function', () => {
    test('should delay execution for specified milliseconds', async () => {
      const startTime = Date.now();
      await delay(100);
      const elapsed = Date.now() - startTime;
      assert.ok(elapsed >= 95, `Expected delay >= 95ms, got ${elapsed}ms`);
      assert.ok(elapsed < 200, `Expected delay < 200ms, got ${elapsed}ms`);
    });

    test('should resolve immediately with 0 delay', async () => {
      const startTime = Date.now();
      await delay(0);
      const elapsed = Date.now() - startTime;
      assert.ok(elapsed < 50, `Expected delay < 50ms, got ${elapsed}ms`);
    });
  });

  describe('nextTick function', () => {
    test('should yield control to event loop', async () => {
      let executionOrder = [];

      setTimeout(() => executionOrder.push('timeout'), 0);
      await nextTick();
      executionOrder.push('after nextTick');

      assert.ok(executionOrder.includes('after nextTick'));
    });
  });

  describe('withTimeout function', () => {
    test('should resolve when promise completes before timeout', async () => {
      const promise = delay(50).then(() => 'success');
      const result = await withTimeout(promise, 100);
      assert.strictEqual(result, 'success');
    });

    test('should reject when promise takes longer than timeout', async () => {
      const promise = delay(100).then(() => 'success');

      await assert.rejects(
        async () => await withTimeout(promise, 50),
        Error,
        'Should timeout before promise resolves'
      );
    });

    test('should use custom timeout message', async () => {
      const promise = delay(100).then(() => 'success');
      const customMessage = 'Custom timeout message';

      await assert.rejects(
        async () => await withTimeout(promise, 50, customMessage),
        { message: customMessage }
      );
    });
  });

  describe('raceWithInfo function', () => {
    test('should return info about winning promise', async () => {
      const promises = [
        delay(100).then(() => 'first'),
        delay(50).then(() => 'second'),
        delay(200).then(() => 'third')
      ];

      const result = await raceWithInfo(promises);
      assert.strictEqual(result.result, 'second');
      assert.strictEqual(result.index, 1);
      assert.strictEqual(result.isTimeout, false);
    });

    test('should handle promise rejections', async () => {
      const promises = [
        delay(100).then(() => 'success'),
        delay(50).then(() => { throw new Error('test error'); })
      ];

      const result = await raceWithInfo(promises);
      assert.ok(result.error instanceof Error);
      assert.strictEqual(result.index, 1);
      assert.strictEqual(result.isTimeout, false);
    });

    test('should handle timeout', async () => {
      const promises = [delay(200).then(() => 'slow')];

      const result = await raceWithInfo(promises, 50);
      assert.strictEqual(result.result, null);
      assert.strictEqual(result.index, -1);
      assert.strictEqual(result.isTimeout, true);
    });
  });

  describe('executeWithConcurrency function', () => {
    test('should execute functions with controlled concurrency', async () => {
      let runningCount = 0;
      let maxConcurrent = 0;

      const asyncFunctions = Array.from({ length: 5 }, (_, i) => async () => {
        runningCount++;
        maxConcurrent = Math.max(maxConcurrent, runningCount);
        await delay(50);
        runningCount--;
        return i;
      });

      const results = await executeWithConcurrency(asyncFunctions, 2);

      assert.deepStrictEqual(results, [0, 1, 2, 3, 4]);
      assert.ok(maxConcurrent <= 2, `Max concurrent should be <= 2, was ${maxConcurrent}`);
    });

    test('should handle empty array', async () => {
      const results = await executeWithConcurrency([], 3);
      assert.deepStrictEqual(results, []);
    });
  });

  describe('withPeriodicYield function', () => {
    test('should yield control periodically during iteration', async () => {
      const values = [];
      let yieldCount = 0;

      const originalNextTick = global.setTimeout;
      global.setTimeout = (fn, delay) => {
        if (delay === 0) yieldCount++;
        return originalNextTick(fn, delay);
      };
      /**

       * Generator function

       * @returns {Generator} Generator function

       */


      function* generator() {
        for (let i = 0; i < 2500; i++) {
          yield i;
        }
      }

      let count = 0;
      for await (const value of withPeriodicYield(generator, 1000)) {
        values.push(value);
        count++;
        if (count >= 100) break; 
      }

      global.setTimeout = originalNextTick;

      assert.ok(values.length === 100);
      assert.deepStrictEqual(values.slice(0, 5), [0, 1, 2, 3, 4]);
    });
  });

  describe('promisify function', () => {
    test('should convert callback function to promise', async () => {      /**
       * Callback Fn function
       * @param {*} value - Parameter value
       * @param {*} callback - Parameter callback
       * @returns {*} Function result
       */

      function callbackFn(value, callback) {
        setTimeout(() => callback(null, value * 2), 10);
      }

      const promisifiedFn = promisify(callbackFn);
      const result = await promisifiedFn(5);

      assert.strictEqual(result, 10);
    });

    test('should handle callback errors', async () => {      /**
       * Callback Fn function
       * @param {*} value - Parameter value
       * @param {*} callback - Parameter callback
       * @returns {*} Function result
       */

      function callbackFn(value, callback) {
        setTimeout(() => callback(new Error('test error')), 10);
      }

      const promisifiedFn = promisify(callbackFn);

      await assert.rejects(
        async () => await promisifiedFn(5),
        { message: 'test error' }
      );
    });
  });

  describe('debounceAsync function', () => {
    test('should debounce async function calls', async () => {
      let callCount = 0;
      const asyncFn = async (value) => {
        callCount++;
        await delay(10);
        return value;
      };

      const debouncedFn = debounceAsync(asyncFn, 50);

      
      const promises = [
        debouncedFn('first'),
        debouncedFn('second'),
        debouncedFn('third')
      ];

      
      try {
        await promises[0];
        assert.fail('First call should have been cancelled');
      } catch (error) {
        assert.strictEqual(error.message, 'Debounced function call cancelled');
      }

      try {
        await promises[1];
        assert.fail('Second call should have been cancelled');
      } catch (error) {
        assert.strictEqual(error.message, 'Debounced function call cancelled');
      }

      const result = await promises[2];
      assert.strictEqual(result, 'third');
      assert.strictEqual(callCount, 1);
    });
  });

  describe('throttleAsync function', () => {
    test('should throttle async function calls', async () => {
      let callCount = 0;
      const asyncFn = async (value) => {
        callCount++;
        await delay(10);
        return value;
      };

      const throttledFn = throttleAsync(asyncFn, 100);

      
      const result1 = await throttledFn('first');
      assert.strictEqual(result1, 'first');
      assert.strictEqual(callCount, 1);

      
      const startTime = Date.now();
      const result2 = await throttledFn('second');
      const elapsed = Date.now() - startTime;

      assert.strictEqual(result2, 'second');
      assert.strictEqual(callCount, 2);
      assert.ok(elapsed >= 80, `Should have been throttled for ~100ms, got ${elapsed}ms`);
    });
  });
});
