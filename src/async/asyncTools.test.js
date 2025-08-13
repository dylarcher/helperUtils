/**
 * @file asyncTools.test.js - Unit Tests for AsyncTools
 * @description Node.js unit tests using node:test and node:assert
 */

import assert from 'node:assert';
import { describe, test } from 'node:test';
import * as AsyncTools from './asyncTools.js';

describe('AsyncTools', () => {
  describe('delay function', () => {
    test('should delay execution by specified time', async () => {
      const start = Date.now();
      await AsyncTools.delay(100);
      const elapsed = Date.now() - start;

      assert.ok(elapsed >= 95, `Should delay at least 100ms, got ${elapsed}ms`);
      assert.ok(elapsed < 150, `Should not delay too much longer, got ${elapsed}ms`);
    });

    test('should accept zero delay', async () => {
      const start = Date.now();
      await AsyncTools.delay(0);
      const elapsed = Date.now() - start;

      assert.ok(elapsed < 10, `Zero delay should be immediate, got ${elapsed}ms`);
    });
  });

  describe('mapAsync function', () => {
    test('should map array items asynchronously', async () => {
      const numbers = [1, 2, 3, 4];
      const asyncDouble = async (x) => {
        await AsyncTools.delay(10);
        return x * 2;
      };

      const result = await AsyncTools.mapAsync(numbers, asyncDouble);

      assert.deepStrictEqual(result, [2, 4, 6, 8]);
    });

    test('should handle empty arrays', async () => {
      const result = await AsyncTools.mapAsync([], async x => x);
      assert.deepStrictEqual(result, []);
    });

    test('should preserve order with different async timings', async () => {
      const items = [1, 2, 3];
      const asyncTransform = async (x) => {
        
        await AsyncTools.delay(50 - (x * 10));
        return x * 10;
      };

      const result = await AsyncTools.mapAsync(items, asyncTransform);
      assert.deepStrictEqual(result, [10, 20, 30]);
    });
  });

  describe('filterAsync function', () => {
    test('should filter array items asynchronously', async () => {
      const numbers = [1, 2, 3, 4, 5, 6];
      const asyncIsEven = async (x) => {
        await AsyncTools.delay(5);
        return x % 2 === 0;
      };

      const result = await AsyncTools.filterAsync(numbers, asyncIsEven);

      assert.deepStrictEqual(result, [2, 4, 6]);
    });

    test('should handle empty arrays', async () => {
      const result = await AsyncTools.filterAsync([], async () => true);
      assert.deepStrictEqual(result, []);
    });

    test('should handle all items filtered out', async () => {
      const numbers = [1, 3, 5];
      const asyncIsEven = async (x) => x % 2 === 0;

      const result = await AsyncTools.filterAsync(numbers, asyncIsEven);
      assert.deepStrictEqual(result, []);
    });
  });

  describe('reduceAsync function', () => {
    test('should reduce array items asynchronously', async () => {
      const numbers = [1, 2, 3, 4];
      const asyncSum = async (acc, x) => {
        await AsyncTools.delay(5);
        return acc + x;
      };

      const result = await AsyncTools.reduceAsync(numbers, asyncSum, 0);

      assert.strictEqual(result, 10);
    });

    test('should handle empty arrays with initial value', async () => {
      const result = await AsyncTools.reduceAsync([], async (acc, x) => acc + x, 42);
      assert.strictEqual(result, 42);
    });

    test('should work without initial value', async () => {
      const numbers = [1, 2, 3];
      const asyncSum = async (acc, x) => acc + x;

      const result = await AsyncTools.reduceAsync(numbers, asyncSum);
      assert.strictEqual(result, 6);
    });
  });

  describe('parallelLimit function', () => {
    test('should execute functions with concurrency limit', async () => {
      let runningCount = 0;
      let maxConcurrent = 0;

      const tasks = Array.from({ length: 10 }, (_, i) => async () => {
        runningCount++;
        maxConcurrent = Math.max(maxConcurrent, runningCount);
        await AsyncTools.delay(50);
        runningCount--;
        return i;
      });

      const results = await AsyncTools.parallelLimit(tasks, 3);

      assert.strictEqual(results.length, 10);
      assert.ok(maxConcurrent <= 3, `Max concurrent should be <= 3, was ${maxConcurrent}`);
      assert.deepStrictEqual(results, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    });

    test('should handle empty task array', async () => {
      const results = await AsyncTools.parallelLimit([], 5);
      assert.deepStrictEqual(results, []);
    });
  });

  describe('retry function', () => {
    test('should retry failed operations', async () => {
      let attempts = 0;
      const flakyOperation = async () => {
        attempts++;
        if (attempts < 3) {
          throw new Error(`Attempt ${attempts} failed`);
        }
        return 'success';
      };

      const result = await AsyncTools.retry(flakyOperation, 3, 10);

      assert.strictEqual(result, 'success');
      assert.strictEqual(attempts, 3);
    });

    test('should throw after max retries exceeded', async () => {
      let attempts = 0;
      const alwaysFailingOperation = async () => {
        attempts++;
        throw new Error(`Attempt ${attempts} failed`);
      };

      await assert.rejects(
        AsyncTools.retry(alwaysFailingOperation, 2, 10),
        /Attempt 2 failed/
      );

      assert.strictEqual(attempts, 2);
    });

    test('should succeed on first try without retries', async () => {
      let attempts = 0;
      const successfulOperation = async () => {
        attempts++;
        return 'immediate success';
      };

      const result = await AsyncTools.retry(successfulOperation, 3, 10);

      assert.strictEqual(result, 'immediate success');
      assert.strictEqual(attempts, 1);
    });
  });
});
