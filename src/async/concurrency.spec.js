/**
 * @file concurrency.spec.js - Console Assert Tests for Concurrency Module
 * @description Console-based tests using console.assert for debugging
 */

import { AsyncQueue, pool } from './concurrency.js';

/**
 * Test suite for pool function functionality
 */
async function testPoolFunction() {
  console.log('🧪 Testing pool function...');

  
  try {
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

    console.assert(results.length === 5, '❌ Pool should execute all tasks');
    console.assert(maxConcurrent <= 2, `❌ Max concurrent should be <= 2, was ${maxConcurrent}`);
    console.assert(JSON.stringify(results.sort()) === JSON.stringify([0, 1, 2, 3, 4]), '❌ Pool should return correct results');
    console.log('✅ Pool function concurrency limit test passed');
  } catch (error) {
    console.error('❌ Pool function concurrency test failed:', error);
  }

  
  try {
    const results = [];
    for await (const result of pool([], 5)) {
      results.push(result);
    }
    console.assert(results.length === 0, '❌ Pool should handle empty task array');
    console.log('✅ Pool function empty array test passed');
  } catch (error) {
    console.error('❌ Pool function empty array test failed:', error);
  }

  
  try {
    let errorThrown = false;
    try {
      const generator = pool([async () => 1], 0);
      await generator.next();
    } catch (error) {
      errorThrown = true;
      console.assert(error instanceof RangeError, '❌ Should throw RangeError for invalid limit');
      console.assert(error.message === 'Concurrency limit must be greater than 0.', '❌ Should have correct error message');
    }
    console.assert(errorThrown, '❌ Should throw error for invalid concurrency limit');
    console.log('✅ Pool function invalid limit test passed');
  } catch (error) {
    console.error('❌ Pool function invalid limit test failed:', error);
  }
}

/**
 * Test suite for AsyncQueue functionality
 */
async function testAsyncQueue() {
  console.log('🧪 Testing AsyncQueue...');

  
  try {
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

    console.assert(result1 === 'task1', '❌ First task should return correct result');
    console.assert(result2 === 'task2', '❌ Second task should return correct result');
    console.assert(executionOrder[0] === 1, '❌ Tasks should execute sequentially');
    console.assert(executionOrder[1] === 2, '❌ Tasks should execute in order');
    console.log('✅ AsyncQueue basic functionality test passed');
  } catch (error) {
    console.error('❌ AsyncQueue basic test failed:', error);
  }

  
  try {
    const queue = new AsyncQueue();
    const values = [];

    
    const consumer = (async () => {
      for await (const value of queue) {
        values.push(value);
        if (values.length === 3) break;
      }
    })();

    
    await new Promise(resolve => setTimeout(resolve, 10));
    queue.enqueueValue('first');
    queue.enqueueValue('second');
    queue.enqueueValue('third');

    await consumer;

    console.assert(values.length === 3, '❌ Should consume all enqueued values');
    console.assert(values[0] === 'first', '❌ Should maintain order of values');
    console.assert(values[1] === 'second', '❌ Should maintain order of values');
    console.assert(values[2] === 'third', '❌ Should maintain order of values');
    console.log('✅ AsyncQueue enqueue/iteration test passed');
  } catch (error) {
    console.error('❌ AsyncQueue enqueue test failed:', error);
  }

  
  try {
    const queue = new AsyncQueue();
    queue.enqueueValue('test');
    queue.close();

    let errorThrown = false;
    try {
      queue.enqueueValue('should fail');
    } catch (error) {
      errorThrown = true;
      console.assert(error.message === 'Cannot enqueue value into a closed AsyncQueue.', '❌ Should have correct error message');
    }
    console.assert(errorThrown, '❌ Should throw error when enqueuing to closed queue');
    console.log('✅ AsyncQueue close functionality test passed');
  } catch (error) {
    console.error('❌ AsyncQueue close test failed:', error);
  }
}

/**
 * Run all console assert tests
 */
async function runAllTests() {
  console.log('🚀 Starting console assert tests for concurrency module...\n');

  await testPoolFunction();
  console.log('');
  await testAsyncQueue();

  console.log('\n✨ Console assert tests completed for concurrency module');
}


runAllTests().catch(console.error);
