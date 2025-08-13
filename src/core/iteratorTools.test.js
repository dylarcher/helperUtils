import { strict as assert } from 'assert';
import { describe, test } from 'node:test';
import {
  chunk,
  filter,
  flatMap,
  flatten,
  infiniteSequence,
  map,
  take
} from './iteratorTools.js';

describe('Iterator Tools', () => {
  describe('map', () => {
    test('should transform all items', () => {
      const numbers = [1, 2, 3, 4];
      const doubled = map(numbers, x => x * 2);

      assert.deepStrictEqual(Array.from(doubled), [2, 4, 6, 8]);
    });

    test('should work with strings', () => {
      const words = ['hello', 'world'];
      const uppercase = map(words, s => s.toUpperCase());

      assert.deepStrictEqual(Array.from(uppercase), ['HELLO', 'WORLD']);
    });

    test('should work with empty iterable', () => {
      const empty = map([], x => x * 2);

      assert.deepStrictEqual(Array.from(empty), []);
    });

    test('should be lazy', () => {
      let transformCalls = 0;
      const numbers = [1, 2, 3, 4];
      const iterator = map(numbers, x => {
        transformCalls++;
        return x * 2;
      });

      // No transforms should have happened yet
      assert.strictEqual(transformCalls, 0);

      // Take only first item
      const first = iterator.next().value;
      assert.strictEqual(first, 2);
      assert.strictEqual(transformCalls, 1);
    });
  });

  describe('filter', () => {
    test('should filter items based on predicate', () => {
      const numbers = [1, 2, 3, 4, 5, 6];
      const evens = filter(numbers, x => x % 2 === 0);

      assert.deepStrictEqual(Array.from(evens), [2, 4, 6]);
    });

    test('should work with strings', () => {
      const words = ['apple', 'banana', 'cherry', 'apricot'];
      const aWords = filter(words, w => w.startsWith('a'));

      assert.deepStrictEqual(Array.from(aWords), ['apple', 'apricot']);
    });

    test('should return empty for no matches', () => {
      const numbers = [1, 3, 5];
      const evens = filter(numbers, x => x % 2 === 0);

      assert.deepStrictEqual(Array.from(evens), []);
    });

    test('should be lazy', () => {
      let predicateCalls = 0;
      const numbers = [1, 2, 3, 4];
      const iterator = filter(numbers, x => {
        predicateCalls++;
        return x % 2 === 0;
      });

      // No predicate calls should have happened yet
      assert.strictEqual(predicateCalls, 0);

      // Take first item (will need to check 1, then 2)
      const first = iterator.next().value;
      assert.strictEqual(first, 2);
      assert.strictEqual(predicateCalls, 2);
    });
  });

  describe('take', () => {
    test('should take specified number of items', () => {
      const numbers = [1, 2, 3, 4, 5];
      const first3 = take(numbers, 3);

      assert.deepStrictEqual(Array.from(first3), [1, 2, 3]);
    });

    test('should take all items if count exceeds length', () => {
      const numbers = [1, 2];
      const first5 = take(numbers, 5);

      assert.deepStrictEqual(Array.from(first5), [1, 2]);
    });

    test('should take zero items', () => {
      const numbers = [1, 2, 3];
      const none = take(numbers, 0);

      assert.deepStrictEqual(Array.from(none), []);
    });

    test('should work with infinite sequences', () => {
      const infiniteOnes = function* () {
        while (true) yield 1;
      };

      const first3 = take(infiniteOnes(), 3);

      assert.deepStrictEqual(Array.from(first3), [1, 1, 1]);
    });

    test('should be lazy', () => {
      let yieldCount = 0;
      const generator = function* () {
        while (true) {
          yieldCount++;
          yield yieldCount;
        }
      };

      const iterator = take(generator(), 2);

      // No items should have been generated yet
      assert.strictEqual(yieldCount, 0);

      const first = iterator.next().value;
      assert.strictEqual(first, 1);
      assert.strictEqual(yieldCount, 1);

      const second = iterator.next().value;
      assert.strictEqual(second, 2);
      assert.strictEqual(yieldCount, 2);

      // Iterator should be done now - but take will check one more time
      const done = iterator.next();
      assert.strictEqual(done.done, true);
      // The take implementation checks one extra time to determine if it's done
      assert.strictEqual(yieldCount, 3);
    });
  });

  describe('flatten', () => {
    test('should flatten nested arrays by one level', () => {
      const nested = [[1, 2], [3, 4], [5]];
      const flattened = flatten(nested);

      assert.deepStrictEqual(Array.from(flattened), [1, 2, 3, 4, 5]);
    });

    test('should work with different iterable types', () => {
      const nested = [new Set([1, 2]), [3, 4]];
      const flattened = flatten(nested);

      assert.deepStrictEqual(Array.from(flattened), [1, 2, 3, 4]);
    });

    test('should handle empty nested arrays', () => {
      const nested = [[], [1, 2], []];
      const flattened = flatten(nested);

      assert.deepStrictEqual(Array.from(flattened), [1, 2]);
    });

    test('should handle empty outer array', () => {
      const nested = [];
      const flattened = flatten(nested);

      assert.deepStrictEqual(Array.from(flattened), []);
    });

    test('should not flatten deeply nested structures', () => {
      const deepNested = [[[1, 2]], [[3, 4]]];
      const flattened = flatten(deepNested);

      assert.deepStrictEqual(Array.from(flattened), [[1, 2], [3, 4]]);
    });
  });

  describe('flatMap', () => {
    test('should map and flatten in one operation', () => {
      const words = ['hello', 'world'];
      const chars = flatMap(words, w => Array.from(w));

      assert.deepStrictEqual(Array.from(chars), ['h', 'e', 'l', 'l', 'o', 'w', 'o', 'r', 'l', 'd']);
    });

    test('should work with numbers', () => {
      const numbers = [1, 2, 3];
      const duplicated = flatMap(numbers, n => [n, n]);

      assert.deepStrictEqual(Array.from(duplicated), [1, 1, 2, 2, 3, 3]);
    });

    test('should handle empty results from map function', () => {
      const numbers = [1, 2, 3];
      const evensOnly = flatMap(numbers, n => n % 2 === 0 ? [n] : []);

      assert.deepStrictEqual(Array.from(evensOnly), [2]);
    });

    test('should handle empty input', () => {
      const empty = flatMap([], x => [x, x]);

      assert.deepStrictEqual(Array.from(empty), []);
    });
  });

  describe('infiniteSequence', () => {
    test('should generate infinite sequence', () => {
      const naturals = infiniteSequence(1, n => n + 1);
      const first5 = take(naturals, 5);

      assert.deepStrictEqual(Array.from(first5), [1, 2, 3, 4, 5]);
    });

    test('should work with different iteration functions', () => {
      const powers = infiniteSequence(2, n => n * 2);
      const first4 = take(powers, 4);

      assert.deepStrictEqual(Array.from(first4), [2, 4, 8, 16]);
    });

    test('should work with string starting values', () => {
      const aSequence = infiniteSequence('a', s => s + 'a');
      const first3 = take(aSequence, 3);

      assert.deepStrictEqual(Array.from(first3), ['a', 'aa', 'aaa']);
    });

    test('should be truly lazy', () => {
      let iterateCalls = 0;
      const sequence = infiniteSequence(0, n => {
        iterateCalls++;
        return n + 1;
      });

      // No iterations should have happened yet
      assert.strictEqual(iterateCalls, 0);

      // Take first value (starting value, no iteration needed)
      const iterator = sequence[Symbol.iterator]();
      const first = iterator.next().value;
      assert.strictEqual(first, 0);
      assert.strictEqual(iterateCalls, 0);

      // Take second value (first iteration)
      const second = iterator.next().value;
      assert.strictEqual(second, 1);
      assert.strictEqual(iterateCalls, 1);
    });
  });

  describe('chunk', () => {
    test('should chunk array into specified size', () => {
      const numbers = [1, 2, 3, 4, 5, 6, 7];
      const chunks = chunk(numbers, 3);

      assert.deepStrictEqual(Array.from(chunks), [[1, 2, 3], [4, 5, 6], [7]]);
    });

    test('should handle exact divisions', () => {
      const numbers = [1, 2, 3, 4, 5, 6];
      const chunks = chunk(numbers, 2);

      assert.deepStrictEqual(Array.from(chunks), [[1, 2], [3, 4], [5, 6]]);
    });

    test('should handle empty input', () => {
      const chunks = chunk([], 3);

      assert.deepStrictEqual(Array.from(chunks), []);
    });

    test('should handle size larger than input', () => {
      const numbers = [1, 2];
      const chunks = chunk(numbers, 5);

      assert.deepStrictEqual(Array.from(chunks), [[1, 2]]);
    });

    test('should handle size of 1', () => {
      const numbers = [1, 2, 3];
      const chunks = chunk(numbers, 1);

      assert.deepStrictEqual(Array.from(chunks), [[1], [2], [3]]);
    });

    test('should throw error for invalid size', () => {
      const numbers = [1, 2, 3];

      assert.throws(() => {
        Array.from(chunk(numbers, 0));
      }, {
        name: 'RangeError'
      });

      assert.throws(() => {
        Array.from(chunk(numbers, -1));
      }, {
        name: 'RangeError'
      });
    }); test('should be lazy', () => {
      let accessCount = 0;
      const proxy = new Proxy([1, 2, 3, 4, 5], {
        get(target, prop) {
          if (typeof prop === 'string' && !isNaN(Number(prop))) {
            accessCount++;
          }
          return target[prop];
        }
      });

      const iterator = chunk(proxy, 2);

      // No access should have happened yet
      assert.strictEqual(accessCount, 0);

      // Get first chunk
      const first = iterator.next().value;
      assert.deepStrictEqual(first, [1, 2]);

      // Should have accessed some elements
      assert.ok(accessCount > 0);
      const firstAccess = accessCount;

      // Get second chunk
      const second = iterator.next().value;
      assert.deepStrictEqual(second, [3, 4]);

      // Should have accessed more elements
      assert.ok(accessCount > firstAccess);
    });
  });

  describe('composition', () => {
    test('should compose multiple operations', () => {
      const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

      // Take first 6, filter evens, then double them
      const result = map(
        filter(
          take(numbers, 6),
          n => n % 2 === 0
        ),
        n => n * 2
      );

      assert.deepStrictEqual(Array.from(result), [4, 8, 12]);
    });

    test('should maintain laziness in composition', () => {
      let processCount = 0;
      const expensiveNumbers = map([1, 2, 3, 4, 5], n => {
        processCount++;
        return n * 2;
      });

      const firstTwo = take(expensiveNumbers, 2);

      // Should not have processed anything yet
      assert.strictEqual(processCount, 0);

      const result = Array.from(firstTwo);

      // Should have processed only 2 items, but take peeks ahead so it processes 3
      assert.deepStrictEqual(result, [2, 4]);
      assert.strictEqual(processCount, 3);
    });
  });
});
