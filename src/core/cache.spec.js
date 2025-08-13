/**
 * @file cache.spec.js - Console Tests for LRUCache
 * @description Browser-compatible tests using console.assert
 */

import { LRUCache } from './cache.js';


let testCount = 0;
let passedCount = 0;
let failedCount = 0;
/**

 * Run Test function

 * @param {*} description - Parameter description

 * @param {*} testFn - Parameter testFn

 * @returns {*} Function result

 */


function runTest(description, testFn) {
  testCount++;
  try {
    testFn();
    passedCount++;
    console.log(`✓ ${description}`);
  } catch (error) {
    failedCount++;
    console.error(`✗ ${description}`, error);
  }
}
/**

 * Run Async Test function

 * @param {*} description - Parameter description

 * @param {*} testFn - Parameter testFn

 * @returns {*} Function result

 */


function runAsyncTest(description, testFn) {
  testCount++;
  return testFn()
    .then(() => {
      passedCount++;
      console.log(`✓ ${description}`);
    })
    .catch(error => {
      failedCount++;
      console.error(`✗ ${description}`, error);
    });
}

console.group('LRUCache Tests');


console.group('Constructor');

runTest('should create cache with default parameters', () => {
  const cache = new LRUCache();
  console.assert(cache.maxSize === 100, 'Default maxSize should be 100');
  console.assert(cache.ttl === 0, 'Default TTL should be 0');
  console.assert(cache.cache instanceof Map, 'Cache should be a Map instance');
});

runTest('should create cache with custom parameters', () => {
  const cache = new LRUCache(50, 5000);
  console.assert(cache.maxSize === 50, 'Custom maxSize should be 50');
  console.assert(cache.ttl === 5000, 'Custom TTL should be 5000');
});

runTest('should throw RangeError for invalid maxSize', () => {
  try {
    new LRUCache(0);
    console.assert(false, 'Should have thrown RangeError for maxSize 0');
  } catch (error) {
    console.assert(error instanceof RangeError, 'Should throw RangeError');
    console.assert(error.message === 'maxSize must be greater than 0.', 'Should have correct error message');
  }

  try {
    new LRUCache(-1);
    console.assert(false, 'Should have thrown RangeError for negative maxSize');
  } catch (error) {
    console.assert(error instanceof RangeError, 'Should throw RangeError');
    console.assert(error.message === 'maxSize must be greater than 0.', 'Should have correct error message');
  }
});

console.groupEnd(); 


console.group('Set and Get Operations');

runTest('should set and get values', () => {
  const cache = new LRUCache(3);
  cache.set('key1', 'value1');
  cache.set('key2', 'value2');

  console.assert(cache.get('key1') === 'value1', 'Should get correct value for key1');
  console.assert(cache.get('key2') === 'value2', 'Should get correct value for key2');
});

runTest('should return undefined for non-existent keys', () => {
  const cache = new LRUCache(3);
  console.assert(cache.get('nonexistent') === undefined, 'Should return undefined for non-existent key');
});

runTest('should update existing key', () => {
  const cache = new LRUCache(3);
  cache.set('key1', 'value1');
  cache.set('key1', 'updated_value1');

  console.assert(cache.get('key1') === 'updated_value1', 'Should return updated value');
});

runTest('should evict least recently used item when max size reached', () => {
  const cache = new LRUCache(2);
  cache.set('key1', 'value1');
  cache.set('key2', 'value2');
  cache.set('key3', 'value3');

  
  console.assert(cache.get('key1') === undefined, 'key1 should be evicted');
  console.assert(cache.get('key2') === 'value2', 'key2 should still exist');
  console.assert(cache.get('key3') === 'value3', 'key3 should exist');
});

runTest('should update recency on get', () => {
  const cache = new LRUCache(2);
  cache.set('key1', 'value1');
  cache.set('key2', 'value2');

  
  cache.get('key1');

  
  cache.set('key3', 'value3');

  console.assert(cache.get('key1') === 'value1', 'key1 should still exist');
  console.assert(cache.get('key2') === undefined, 'key2 should be evicted');
  console.assert(cache.get('key3') === 'value3', 'key3 should exist');
});

console.groupEnd(); 


console.group('TTL Functionality');

Promise.resolve()
  .then(() => runAsyncTest('should expire entries after TTL', async () => {
    const cache = new LRUCache(10, 50); 
    cache.set('key1', 'value1');

    
    console.assert(cache.get('key1') === 'value1', 'Should be available immediately');

    
    await new Promise(resolve => setTimeout(resolve, 60));

    
    console.assert(cache.get('key1') === undefined, 'Should be expired after TTL');
  }))
  .then(() => runAsyncTest('should not expire when TTL is 0', async () => {
    const cache = new LRUCache(10, 0); 
    cache.set('key1', 'value1');

    await new Promise(resolve => setTimeout(resolve, 60));

    console.assert(cache.get('key1') === 'value1', 'Should not expire with TTL 0');
  }))
  .then(() => {
    console.groupEnd(); 
  });


console.group('Has Method');

runTest('should return true for existing keys', () => {
  const cache = new LRUCache(10);
  cache.set('key1', 'value1');

  console.assert(cache.has('key1') === true, 'Should return true for existing key');
});

runTest('should return false for non-existent keys', () => {
  const cache = new LRUCache(10);
  console.assert(cache.has('nonexistent') === false, 'Should return false for non-existent key');
});

Promise.resolve()
  .then(() => runAsyncTest('should return false for expired keys with TTL', async () => {
    const cache = new LRUCache(10, 50);
    cache.set('key1', 'value1');

    console.assert(cache.has('key1') === true, 'Should return true initially');

    await new Promise(resolve => setTimeout(resolve, 60));

    console.assert(cache.has('key1') === false, 'Should return false after expiration');
  }))
  .then(() => {
    console.groupEnd(); 
  });

runTest('should not update recency when checking existence', () => {
  const cache = new LRUCache(2);
  cache.set('key1', 'value1');
  cache.set('key2', 'value2');

  
  cache.has('key1');

  
  cache.set('key3', 'value3');

  console.assert(cache.get('key1') === undefined, 'key1 should be evicted');
  console.assert(cache.get('key2') === 'value2', 'key2 should exist');
  console.assert(cache.get('key3') === 'value3', 'key3 should exist');
});


console.group('Clear Method');

runTest('should clear all entries', () => {
  const cache = new LRUCache(10);
  cache.set('key1', 'value1');
  cache.set('key2', 'value2');

  cache.clear();

  console.assert(cache.get('key1') === undefined, 'key1 should be cleared');
  console.assert(cache.get('key2') === undefined, 'key2 should be cleared');
  console.assert(cache.cache.size === 0, 'Cache should be empty');
});

console.groupEnd(); 


console.group('Memoize Method');

runTest('should memoize function results', () => {
  const cache = new LRUCache(10);
  let callCount = 0;

  const expensiveFunction = (x) => {
    callCount++;
    return x * 2;
  };

  const memoized = cache.memoize(expensiveFunction);

  
  console.assert(memoized(5) === 10, 'Should return correct result');
  console.assert(callCount === 1, 'Should call function once');

  
  console.assert(memoized(5) === 10, 'Should return cached result');
  console.assert(callCount === 1, 'Should not call function again');

  
  console.assert(memoized(10) === 20, 'Should return correct result for new argument');
  console.assert(callCount === 2, 'Should call function again for new argument');
});

runTest('should use custom key generator', () => {
  const cache = new LRUCache(10);
  let callCount = 0;

  const func = (obj) => {
    callCount++;
    return obj.value * 2;
  };

  const memoized = cache.memoize(func, (obj) => obj.id);

  const obj1 = { id: 'a', value: 5 };
  const obj2 = { id: 'a', value: 10 }; 

  console.assert(memoized(obj1) === 10, 'Should return correct result');
  console.assert(callCount === 1, 'Should call function once');

  
  console.assert(memoized(obj2) === 10, 'Should return cached result');
  console.assert(callCount === 1, 'Should not call function again');
});

Promise.resolve()
  .then(() => runAsyncTest('should handle async functions', async () => {
    const cache = new LRUCache(10);
    let callCount = 0;

    const asyncFunction = async (x) => {
      callCount++;
      await new Promise(resolve => setTimeout(resolve, 10));
      return x * 2;
    };

    const memoized = cache.memoize(asyncFunction);

    
    const result1 = await memoized(5);
    console.assert(result1 === 10, 'Should return correct result');
    console.assert(callCount === 1, 'Should call function once');

    
    const result2 = await memoized(5);
    console.assert(result2 === 10, 'Should return cached result');
    console.assert(callCount === 1, 'Should not call function again');
  }))
  .then(() => runAsyncTest('should handle concurrent async calls (thundering herd)', async () => {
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

    console.assert(result1 === 10, 'Should return correct result 1');
    console.assert(result2 === 10, 'Should return correct result 2');
    console.assert(result3 === 10, 'Should return correct result 3');
    console.assert(callCount === 1, 'Should only call function once');
  }))
  .then(() => runAsyncTest('should remove failed promises from cache', async () => {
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
      console.assert(false, 'Should have thrown an error');
    } catch (error) {
      console.assert(error.message === 'First call fails', 'Should have correct error message');
    }

    
    const result = await memoized(5);
    console.assert(result === 10, 'Should return correct result');
    console.assert(callCount === 2, 'Should call function twice');
  }))
  .then(() => {
    console.groupEnd(); 
  });

runTest('should use default JSON.stringify key generator', () => {
  const cache = new LRUCache(10);
  let callCount = 0;

  const func = (...args) => {
    callCount++;
    return args.join('-');
  };

  const memoized = cache.memoize(func);

  console.assert(memoized('a', 'b') === 'a-b', 'Should return correct result');
  console.assert(callCount === 1, 'Should call function once');

  
  console.assert(memoized('a', 'b') === 'a-b', 'Should return cached result');
  console.assert(callCount === 1, 'Should not call function again');
});


setTimeout(() => {
  console.groupEnd(); 
  console.log(`\nTest Summary:`);
  console.log(`Total: ${testCount}, Passed: ${passedCount}, Failed: ${failedCount}`);
  if (failedCount === 0) {
    console.log('✓ All tests passed!');
  } else {
    console.error(`✗ ${failedCount} test(s) failed`);
  }
}, 1000);
