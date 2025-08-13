/**
 * @file async.spec.js - Console Assert Tests for Async Utilities
 * @description Console-based tests using console.assert for debugging
 */

import {
  debounceAsync,
  delay,
  executeWithConcurrency,
  promisify,
  raceWithInfo,
  throttleAsync,
  withTimeout
} from './async.js';

/**
 * Test suite for delay function
 */
async function testDelay() {
  console.log('🧪 Testing delay function...');

  
  try {
    const startTime = Date.now();
    await delay(100);
    const elapsed = Date.now() - startTime;
    console.assert(elapsed >= 95, `❌ Expected delay >= 95ms, got ${elapsed}ms`);
    console.assert(elapsed < 200, `❌ Expected delay < 200ms, got ${elapsed}ms`);
    console.log('✅ Delay function timing test passed');
  } catch (error) {
    console.error('❌ Delay function timing test failed:', error);
  }

  
  try {
    const startTime = Date.now();
    await delay(0);
    const elapsed = Date.now() - startTime;
    console.assert(elapsed < 50, `❌ Expected delay < 50ms for 0 delay, got ${elapsed}ms`);
    console.log('✅ Delay function zero delay test passed');
  } catch (error) {
    console.error('❌ Delay function zero delay test failed:', error);
  }
}

/**
 * Test suite for withTimeout function
 */
async function testWithTimeout() {
  console.log('🧪 Testing withTimeout function...');

  
  try {
    const promise = delay(50).then(() => 'success');
    const result = await withTimeout(promise, 100);
    console.assert(result === 'success', '❌ Should resolve with correct value');
    console.log('✅ WithTimeout resolution test passed');
  } catch (error) {
    console.error('❌ WithTimeout resolution test failed:', error);
  }

  
  try {
    const promise = delay(100).then(() => 'success');
    let errorThrown = false;

    try {
      await withTimeout(promise, 50);
    } catch (error) {
      errorThrown = true;
      console.assert(error.message === 'Operation timed out', '❌ Should have default timeout message');
    }

    console.assert(errorThrown, '❌ Should throw timeout error');
    console.log('✅ WithTimeout timeout test passed');
  } catch (error) {
    console.error('❌ WithTimeout timeout test failed:', error);
  }

  
  try {
    const promise = delay(100).then(() => 'success');
    const customMessage = 'Custom timeout message';
    let errorThrown = false;

    try {
      await withTimeout(promise, 50, customMessage);
    } catch (error) {
      errorThrown = true;
      console.assert(error.message === customMessage, '❌ Should use custom timeout message');
    }

    console.assert(errorThrown, '❌ Should throw custom timeout error');
    console.log('✅ WithTimeout custom message test passed');
  } catch (error) {
    console.error('❌ WithTimeout custom message test failed:', error);
  }
}

/**
 * Test suite for raceWithInfo function
 */
async function testRaceWithInfo() {
  console.log('🧪 Testing raceWithInfo function...');

  
  try {
    const promises = [
      delay(100).then(() => 'first'),
      delay(50).then(() => 'second'),
      delay(200).then(() => 'third')
    ];

    const result = await raceWithInfo(promises);
    console.assert(result.result === 'second', '❌ Should return winning result');
    console.assert(result.index === 1, '❌ Should return correct index');
    console.assert(result.isTimeout === false, '❌ Should not be timeout');
    console.log('✅ RaceWithInfo basic test passed');
  } catch (error) {
    console.error('❌ RaceWithInfo basic test failed:', error);
  }

  
  try {
    const promises = [delay(200).then(() => 'slow')];

    const result = await raceWithInfo(promises, 50);
    console.assert(result.result === null, '❌ Should return null on timeout');
    console.assert(result.index === -1, '❌ Should return -1 index on timeout');
    console.assert(result.isTimeout === true, '❌ Should indicate timeout');
    console.log('✅ RaceWithInfo timeout test passed');
  } catch (error) {
    console.error('❌ RaceWithInfo timeout test failed:', error);
  }
}

/**
 * Test suite for executeWithConcurrency function
 */
async function testExecuteWithConcurrency() {
  console.log('🧪 Testing executeWithConcurrency function...');

  
  try {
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

    console.assert(JSON.stringify(results) === JSON.stringify([0, 1, 2, 3, 4]), '❌ Should return results in order');
    console.assert(maxConcurrent <= 2, `❌ Max concurrent should be <= 2, was ${maxConcurrent}`);
    console.log('✅ ExecuteWithConcurrency test passed');
  } catch (error) {
    console.error('❌ ExecuteWithConcurrency test failed:', error);
  }

  
  try {
    const results = await executeWithConcurrency([], 3);
    console.assert(JSON.stringify(results) === JSON.stringify([]), '❌ Should handle empty array');
    console.log('✅ ExecuteWithConcurrency empty array test passed');
  } catch (error) {
    console.error('❌ ExecuteWithConcurrency empty array test failed:', error);
  }
}

/**
 * Test suite for promisify function
 */
async function testPromisify() {
  console.log('🧪 Testing promisify function...');

  
  try {    /**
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

    console.assert(result === 10, '❌ Should convert callback to promise correctly');
    console.log('✅ Promisify basic test passed');
  } catch (error) {
    console.error('❌ Promisify basic test failed:', error);
  }

  
  try {    /**
     * Callback Fn function
     * @param {*} value - Parameter value
     * @param {*} callback - Parameter callback
     * @returns {*} Function result
     */

    function callbackFn(value, callback) {
      setTimeout(() => callback(new Error('test error')), 10);
    }

    const promisifiedFn = promisify(callbackFn);
    let errorThrown = false;

    try {
      await promisifiedFn(5);
    } catch (error) {
      errorThrown = true;
      console.assert(error.message === 'test error', '❌ Should propagate callback errors');
    }

    console.assert(errorThrown, '❌ Should throw callback errors');
    console.log('✅ Promisify error handling test passed');
  } catch (error) {
    console.error('❌ Promisify error handling test failed:', error);
  }
}

/**
 * Test suite for debounceAsync function
 */
async function testDebounceAsync() {
  console.log('🧪 Testing debounceAsync function...');

  
  try {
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

    
    let cancelledCount = 0;
    let finalResult = null;

    try {
      await promises[0];
    } catch (error) {
      if (error.message === 'Debounced function call cancelled') {
        cancelledCount++;
      }
    }

    try {
      await promises[1];
    } catch (error) {
      if (error.message === 'Debounced function call cancelled') {
        cancelledCount++;
      }
    }

    try {
      finalResult = await promises[2];
    } catch (error) {
      console.error('Final promise should not fail', error);
    }

    console.assert(cancelledCount === 2, `❌ Should cancel 2 calls, cancelled ${cancelledCount}`);
    console.assert(finalResult === 'third', '❌ Should resolve last call');
    console.assert(callCount === 1, `❌ Should only call function once, called ${callCount} times`);
    console.log('✅ DebounceAsync test passed');
  } catch (error) {
    console.error('❌ DebounceAsync test failed:', error);
  }
}

/**
 * Test suite for throttleAsync function
 */
async function testThrottleAsync() {
  console.log('🧪 Testing throttleAsync function...');

  
  try {
    let callCount = 0;
    const asyncFn = async (value) => {
      callCount++;
      await delay(10);
      return value;
    };

    const throttledFn = throttleAsync(asyncFn, 100);

    
    const result1 = await throttledFn('first');
    console.assert(result1 === 'first', '❌ First call should resolve immediately');
    console.assert(callCount === 1, '❌ Should have called function once');

    
    const startTime = Date.now();
    const result2 = await throttledFn('second');
    const elapsed = Date.now() - startTime;

    console.assert(result2 === 'second', '❌ Second call should resolve correctly');
    console.assert(callCount === 2, '❌ Should have called function twice');
    console.assert(elapsed >= 80, `❌ Should have been throttled for ~100ms, got ${elapsed}ms`);
    console.log('✅ ThrottleAsync test passed');
  } catch (error) {
    console.error('❌ ThrottleAsync test failed:', error);
  }
}

/**
 * Run all console assert tests
 */
async function runAllTests() {
  console.log('🚀 Starting console assert tests for async utilities...\n');

  await testDelay();
  console.log('');
  await testWithTimeout();
  console.log('');
  await testRaceWithInfo();
  console.log('');
  await testExecuteWithConcurrency();
  console.log('');
  await testPromisify();
  console.log('');
  await testDebounceAsync();
  console.log('');
  await testThrottleAsync();

  console.log('\n✨ Console assert tests completed for async utilities');
}


runAllTests().catch(console.error);
