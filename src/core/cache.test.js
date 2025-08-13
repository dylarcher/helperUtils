/**
 * @file cache.test.js - Unit Tests for LRUCache
 * @description Node.js unit tests using node:test and node:assert
 */

import assert from 'node:assert';
import { describe, test } from 'node:test';
import { LRUCache } from './cache.js';

describe('LRUCache', () => {
  describe('constructor', () => {
    test('should create cache with default parameters', () => {
      const cache = new LRUCache();
      assert.strictEqual(cache.maxSize, 100);
      assert.strictEqual(cache.ttl, 0);
      assert.ok(cache.cache instanceof Map);
    });

    test('should create cache with custom parameters', () => {
      const cache = new LRUCache(50, 5000);
      assert.strictEqual(cache.maxSize, 50);
      assert.strictEqual(cache.ttl, 5000);
    });

    test('should throw RangeError for invalid maxSize', () => {
      assert.throws(
        () => new LRUCache(0),
        RangeError,
        'maxSize must be greater than 0.'
      );
      assert.throws(
        () => new LRUCache(-1),
        RangeError,
        'maxSize must be greater than 0.'
      );
    });
  });

  describe('set and get operations', () => {
    test('should set and get values', () => {
      const cache = new LRUCache(3);
      cache.set('key1', 'value1');
      cache.set('key2', 'value2');

      assert.strictEqual(cache.get('key1'), 'value1');
      assert.strictEqual(cache.get('key2'), 'value2');
    });

    test('should return undefined for non-existent keys', () => {
      const cache = new LRUCache(3);
      assert.strictEqual(cache.get('nonexistent'), undefined);
    });

    test('should update existing key', () => {
      const cache = new LRUCache(3);
      cache.set('key1', 'value1');
      cache.set('key1', 'updated_value1');

      assert.strictEqual(cache.get('key1'), 'updated_value1');
    });

    test('should evict least recently used item when max size reached', () => {
      const cache = new LRUCache(2);
      cache.set('key1', 'value1');
      cache.set('key2', 'value2');
      cache.set('key3', 'value3');

      
      assert.strictEqual(cache.get('key1'), undefined);
      assert.strictEqual(cache.get('key2'), 'value2');
      assert.strictEqual(cache.get('key3'), 'value3');
    });

    test('should update recency on get', () => {
      const cache = new LRUCache(2);
      cache.set('key1', 'value1');
      cache.set('key2', 'value2');

      
      cache.get('key1');

      
      cache.set('key3', 'value3');

      assert.strictEqual(cache.get('key1'), 'value1');
      assert.strictEqual(cache.get('key2'), undefined);
      assert.strictEqual(cache.get('key3'), 'value3');
    });
  });

  describe('TTL functionality', () => {
    test('should expire entries after TTL', async () => {
      const cache = new LRUCache(10, 50); 
      cache.set('key1', 'value1');

      
      assert.strictEqual(cache.get('key1'), 'value1');

      
      await new Promise(resolve => setTimeout(resolve, 60));

      
      assert.strictEqual(cache.get('key1'), undefined);
    });

    test('should not expire when TTL is 0', async () => {
      const cache = new LRUCache(10, 0); 
      cache.set('key1', 'value1');

      await new Promise(resolve => setTimeout(resolve, 60));

      assert.strictEqual(cache.get('key1'), 'value1');
    });
  });

  describe('has method', () => {
    test('should return true for existing keys', () => {
      const cache = new LRUCache(10);
      cache.set('key1', 'value1');

      assert.strictEqual(cache.has('key1'), true);
    });

    test('should return false for non-existent keys', () => {
      const cache = new LRUCache(10);
      assert.strictEqual(cache.has('nonexistent'), false);
    });

    test('should return false for expired keys with TTL', async () => {
      const cache = new LRUCache(10, 50);
      cache.set('key1', 'value1');

      assert.strictEqual(cache.has('key1'), true);

      await new Promise(resolve => setTimeout(resolve, 60));

      assert.strictEqual(cache.has('key1'), false);
    });

    test('should not update recency when checking existence', () => {
      const cache = new LRUCache(2);
      cache.set('key1', 'value1');
      cache.set('key2', 'value2');

      
      cache.has('key1');

      
      cache.set('key3', 'value3');

      assert.strictEqual(cache.get('key1'), undefined);
      assert.strictEqual(cache.get('key2'), 'value2');
      assert.strictEqual(cache.get('key3'), 'value3');
    });
  });

  describe('clear method', () => {
    test('should clear all entries', () => {
      const cache = new LRUCache(10);
      cache.set('key1', 'value1');
      cache.set('key2', 'value2');

      cache.clear();

      assert.strictEqual(cache.get('key1'), undefined);
      assert.strictEqual(cache.get('key2'), undefined);
      assert.strictEqual(cache.cache.size, 0);
    });
  });

  describe('memoize method', () => {
    test('should memoize function results', () => {
      const cache = new LRUCache(10);
      let callCount = 0;

      const expensiveFunction = (x) => {
        callCount++;
        return x * 2;
      };

      const memoized = cache.memoize(expensiveFunction);

      
      assert.strictEqual(memoized(5), 10);
      assert.strictEqual(callCount, 1);

      
      assert.strictEqual(memoized(5), 10);
      assert.strictEqual(callCount, 1);

      
      assert.strictEqual(memoized(10), 20);
      assert.strictEqual(callCount, 2);
    });

    test('should use custom key generator', () => {
      const cache = new LRUCache(10);
      let callCount = 0;

      const func = (obj) => {
        callCount++;
        return obj.value * 2;
      };

      const memoized = cache.memoize(func, (obj) => obj.id);

      const obj1 = { id: 'a', value: 5 };
      const obj2 = { id: 'a', value: 10 }; 

      assert.strictEqual(memoized(obj1), 10);
      assert.strictEqual(callCount, 1);

      
      assert.strictEqual(memoized(obj2), 10);
      assert.strictEqual(callCount, 1);
    });

    test('should handle async functions', async () => {
      const cache = new LRUCache(10);
      let callCount = 0;

      const asyncFunction = async (x) => {
        callCount++;
        await new Promise(resolve => setTimeout(resolve, 10));
        return x * 2;
      };

      const memoized = cache.memoize(asyncFunction);

      
      const result1 = await memoized(5);
      assert.strictEqual(result1, 10);
      assert.strictEqual(callCount, 1);

      
      const result2 = await memoized(5);
      assert.strictEqual(result2, 10);
      assert.strictEqual(callCount, 1);
    });

    test('should handle concurrent async calls (thundering herd)', async () => {
      const cache = new LRUCache(10);
      let callCount = 0;

      const asyncFunction = async (x) => {
        callCount++;
        await new Promise(resolve => setTimeout(resolve, 50));
        return x * 2;
      };

      const memoized = cache.memoize(asyncFunction);

      
      const [result1, result2, result3] = await Promise.all([
        memoized(5),
        memoized(5),
        memoized(5)
      ]);

      assert.strictEqual(result1, 10);
      assert.strictEqual(result2, 10);
      assert.strictEqual(result3, 10);
      assert.strictEqual(callCount, 1); 
    });

    test('should remove failed promises from cache', async () => {
      const cache = new LRUCache(10);
      let callCount = 0;

      const failingFunction = async (x) => {
        callCount++;
        if (callCount === 1) {
          throw new Error('First call fails');
        }
        return x * 2;
      };

      const memoized = cache.memoize(failingFunction);

      
      try {
        await memoized(5);
        assert.fail('Should have thrown an error');
      } catch (error) {
        assert.strictEqual(error.message, 'First call fails');
      }

      
      const result = await memoized(5);
      assert.strictEqual(result, 10);
      assert.strictEqual(callCount, 2);
    });

    test('should use default JSON.stringify key generator', () => {
      const cache = new LRUCache(10);
      let callCount = 0;

      const func = (...args) => {
        callCount++;
        return args.join('-');
      };

      const memoized = cache.memoize(func);

      assert.strictEqual(memoized('a', 'b'), 'a-b');
      assert.strictEqual(callCount, 1);

      
      assert.strictEqual(memoized('a', 'b'), 'a-b');
      assert.strictEqual(callCount, 1);
    });
  });
});
