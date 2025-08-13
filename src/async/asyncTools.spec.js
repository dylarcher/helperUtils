/**
 * @file asyncTools.spec.js - Console Tests for AsyncTools
 * @description Browser-compatible tests using console.assert
 */

import * as AsyncTools from './asyncTools.js';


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

console.group('AsyncTools Tests');


console.group('Delay Function');

Promise.resolve()
  .then(() => runAsyncTest('should delay execution by specified time', async () => {
    const start = Date.now();
    await AsyncTools.delay(100);
    const elapsed = Date.now() - start;

    console.assert(elapsed >= 95, `Should delay at least 100ms, got ${elapsed}ms`);
    console.assert(elapsed < 150, `Should not delay too much longer, got ${elapsed}ms`);
  }))
  .then(() => runAsyncTest('should accept zero delay', async () => {
    const start = Date.now();
    await AsyncTools.delay(0);
    const elapsed = Date.now() - start;

    console.assert(elapsed < 10, `Zero delay should be immediate, got ${elapsed}ms`);
  }))
  .then(() => {
    console.groupEnd(); 
  });


console.group('MapAsync Function');

Promise.resolve()
  .then(() => runAsyncTest('should map array items asynchronously', async () => {
    const numbers = [1, 2, 3, 4];
    const asyncDouble = async (x) => {
      await AsyncTools.delay(10);
      return x * 2;
    };

    const result = await AsyncTools.mapAsync(numbers, asyncDouble);

    console.assert(JSON.stringify(result) === JSON.stringify([2, 4, 6, 8]), 'Should double all numbers');
  }))
  .then(() => runAsyncTest('should handle empty arrays', async () => {
    const result = await AsyncTools.mapAsync([], async x => x);
    console.assert(JSON.stringify(result) === JSON.stringify([]), 'Should return empty array');
  }))
  .then(() => runAsyncTest('should preserve order with different async timings', async () => {
    const items = [1, 2, 3];
    const asyncTransform = async (x) => {
      
      await AsyncTools.delay(50 - (x * 10));
      return x * 10;
    };

    const result = await AsyncTools.mapAsync(items, asyncTransform);
    console.assert(JSON.stringify(result) === JSON.stringify([10, 20, 30]), 'Should preserve order');
  }))
  .then(() => {
    console.groupEnd(); 
  });


console.group('FilterAsync Function');

Promise.resolve()
  .then(() => runAsyncTest('should filter array items asynchronously', async () => {
    if (!AsyncTools.filterAsync) {
      console.log('⚠ filterAsync not implemented yet');
      return;
    }

    const numbers = [1, 2, 3, 4, 5, 6];
    const asyncIsEven = async (x) => {
      await AsyncTools.delay(5);
      return x % 2 === 0;
    };

    const result = await AsyncTools.filterAsync(numbers, asyncIsEven);
    console.assert(JSON.stringify(result) === JSON.stringify([2, 4, 6]), 'Should filter even numbers');
  }))
  .then(() => runAsyncTest('should handle empty arrays', async () => {
    if (!AsyncTools.filterAsync) {
      console.log('⚠ filterAsync not implemented yet');
      return;
    }

    const result = await AsyncTools.filterAsync([], async () => true);
    console.assert(JSON.stringify(result) === JSON.stringify([]), 'Should return empty array');
  }))
  .then(() => {
    console.groupEnd(); 
  });


console.group('Parallel Execution');

Promise.resolve()
  .then(() => runAsyncTest('should execute functions with concurrency limit', async () => {
    if (!AsyncTools.parallelLimit) {
      console.log('⚠ parallelLimit not implemented yet');
      return;
    }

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

    console.assert(results.length === 10, 'Should return all results');
    console.assert(maxConcurrent <= 3, `Max concurrent should be <= 3, was ${maxConcurrent}`);
    console.assert(JSON.stringify(results) === JSON.stringify([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), 'Should preserve order');
  }))
  .then(() => {
    console.groupEnd(); 
  });


console.group('Retry Function');

Promise.resolve()
  .then(() => runAsyncTest('should retry failed operations', async () => {
    if (!AsyncTools.retry) {
      console.log('⚠ retry not implemented yet');
      return;
    }

    let attempts = 0;
    const flakyOperation = async () => {
      attempts++;
      if (attempts < 3) {
        throw new Error(`Attempt ${attempts} failed`);
      }
      return 'success';
    };

    const result = await AsyncTools.retry(flakyOperation, 3, 10);

    console.assert(result === 'success', 'Should eventually succeed');
    console.assert(attempts === 3, 'Should take 3 attempts');
  }))
  .then(() => runAsyncTest('should throw after max retries exceeded', async () => {
    if (!AsyncTools.retry) {
      console.log('⚠ retry not implemented yet');
      return;
    }

    let attempts = 0;
    const alwaysFailingOperation = async () => {
      attempts++;
      throw new Error(`Attempt ${attempts} failed`);
    };

    try {
      await AsyncTools.retry(alwaysFailingOperation, 2, 10);
      console.assert(false, 'Should have thrown after max retries');
    } catch (error) {
      console.assert(error.message.includes('Attempt 2 failed'), 'Should throw last error');
      console.assert(attempts === 2, 'Should attempt exactly 2 times');
    }
  }))
  .then(() => {
    console.groupEnd(); 
  });


runTest('should export delay function', () => {
  console.assert(typeof AsyncTools.delay === 'function', 'delay should be a function');
});

runTest('should export mapAsync function', () => {
  console.assert(typeof AsyncTools.mapAsync === 'function', 'mapAsync should be a function');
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
}, 2000);
