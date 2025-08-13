/**
 * @file async.e2e.js - End-to-End Tests for Async Utilities
 * @description Playwright-based integration tests for browser environment
 */

import { expect, test } from '@playwright/test';

test.describe('Async Utilities E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    
    await page.goto('data:text/html,<html><head><title>Async Utils Tests</title></head><body><div id="output"></div><script type="module" id="test-script"></script></body></html>');
  });

  test('delay function should work in browser environment', async ({ page }) => {
    const result = await page.evaluate(async () => {      
      /**
      
       * Creates a delay for specified milliseconds
      
       * @param {*} ms - Parameter ms
      
       * @returns {*} Function result
      
       */

      
      function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
      }

      const startTime = Date.now();
      await delay(100);
      const elapsed = Date.now() - startTime;

      return { elapsed, isValidTiming: elapsed >= 90 && elapsed < 200 };
    });

    expect(result.isValidTiming).toBe(true);
    expect(result.elapsed).toBeGreaterThan(90);
  });

  test('withTimeout function should work in browser environment', async ({ page }) => {
    const result = await page.evaluate(async () => {      /**
       * Creates a delay for specified milliseconds
       * @param {*} ms - Parameter ms
       * @returns {*} Function result
       */

      function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
      }
      /**

       * Wraps promise with timeout functionality

       * @param {*} promise - Parameter promise

       * @param {*} timeoutMs - Parameter timeoutMs

       * @param {*} timeoutMessage - Parameter timeoutMessage

       * @returns {*} Function result

       */


      function withTimeout(promise, timeoutMs, timeoutMessage = 'Operation timed out') {
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => {
            reject(new Error(timeoutMessage));
          }, timeoutMs);
        });

        return Promise.race([promise, timeoutPromise]);
      }

      try {
        
        const successResult = await withTimeout(delay(50).then(() => 'success'), 100);

        
        let timeoutOccurred = false;
        try {
          await withTimeout(delay(100).then(() => 'slow'), 50);
        } catch (error) {
          timeoutOccurred = error.message === 'Operation timed out';
        }

        return {
          successResult,
          timeoutOccurred
        };
      } catch (error) {
        return { error: error.message };
      }
    });

    expect(result.successResult).toBe('success');
    expect(result.timeoutOccurred).toBe(true);
  });

  test('debounceAsync function should work in browser environment', async ({ page }) => {
    const result = await page.evaluate(async () => {      /**
       * Creates a delay for specified milliseconds
       * @param {*} ms - Parameter ms
       * @returns {*} Function result
       */

      function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
      }
      /**

       * Creates debounced version of async function

       * @param {*} asyncFn - Parameter asyncFn

       * @param {*} delayMs - Parameter delayMs

       * @returns {*} Function result

       */


      function debounceAsync(asyncFn, delayMs) {
        let timeoutId;
        let latestResolve, latestReject;

        return function (...args) {
          return new Promise((resolve, reject) => {
            if (timeoutId) {
              clearTimeout(timeoutId);
              if (latestReject) {
                latestReject(new Error('Debounced function call cancelled'));
              }
            }

            latestResolve = resolve;
            latestReject = reject;

            timeoutId = setTimeout(async () => {
              try {
                const result = await asyncFn.apply(this, args);
                resolve(result);
              } catch (error) {
                reject(error);
              }
            }, delayMs);
          });
        };
      }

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

      for (let i = 0; i < promises.length - 1; i++) {
        try {
          await promises[i];
        } catch (error) {
          if (error.message === 'Debounced function call cancelled') {
            cancelledCount++;
          }
        }
      }

      try {
        finalResult = await promises[promises.length - 1];
      } catch (error) {
        console.error('Final promise should not fail', error);
      }

      return {
        cancelledCount,
        finalResult,
        callCount
      };
    });

    expect(result.cancelledCount).toBe(2);
    expect(result.finalResult).toBe('third');
    expect(result.callCount).toBe(1);
  });

  test('throttleAsync function should work in browser environment', async ({ page }) => {
    const result = await page.evaluate(async () => {      /**
       * Creates a delay for specified milliseconds
       * @param {*} ms - Parameter ms
       * @returns {*} Function result
       */

      function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
      }
      /**

       * Creates throttled version of async function

       * @param {*} asyncFn - Parameter asyncFn

       * @param {*} intervalMs - Parameter intervalMs

       * @returns {*} Function result

       */


      function throttleAsync(asyncFn, intervalMs) {
        let lastCallTime = 0;
        let timeoutId;

        return function (...args) {
          const now = Date.now();
          const timeSinceLastCall = now - lastCallTime;

          if (timeSinceLastCall >= intervalMs) {
            lastCallTime = now;
            return asyncFn.apply(this, args);
          } else {
            return new Promise((resolve, reject) => {
              const remainingTime = intervalMs - timeSinceLastCall;

              if (timeoutId) {
                clearTimeout(timeoutId);
              }

              timeoutId = setTimeout(async () => {
                try {
                  lastCallTime = Date.now();
                  const result = await asyncFn.apply(this, args);
                  resolve(result);
                } catch (error) {
                  reject(error);
                }
              }, remainingTime);
            });
          }
        };
      }

      let callCount = 0;
      const asyncFn = async (value) => {
        callCount++;
        await delay(10);
        return value;
      };

      const throttledFn = throttleAsync(asyncFn, 100);

      
      const result1 = await throttledFn('first');
      const callCountAfterFirst = callCount;

      
      const startTime = Date.now();
      const result2 = await throttledFn('second');
      const elapsed = Date.now() - startTime;
      const callCountAfterSecond = callCount;

      return {
        result1,
        result2,
        callCountAfterFirst,
        callCountAfterSecond,
        elapsed
      };
    });

    expect(result.result1).toBe('first');
    expect(result.result2).toBe('second');
    expect(result.callCountAfterFirst).toBe(1);
    expect(result.callCountAfterSecond).toBe(2);
    expect(result.elapsed).toBeGreaterThan(80);
  });

  test('promisify function should work in browser environment', async ({ page }) => {
    const result = await page.evaluate(async () => {      /**
       * Converts callback-based function to promise-based
       * @param {*} callbackFn - Parameter callbackFn
       * @returns {*} Function result
       */

      function promisify(callbackFn) {
        return function (...args) {
          return new Promise((resolve, reject) => {
            callbackFn.call(this, ...args, (error, result) => {
              if (error) {
                reject(error);
              } else {
                resolve(result);
              }
            });
          });
        };
      }
      
      /**

      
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
      
      /**

      
       * Error Callback Fn function

      
       * @param {*} value - Parameter value

      
       * @param {*} callback - Parameter callback

      
       * @returns {*} Function result

      
       */


      
      function errorCallbackFn(value, callback) {
        setTimeout(() => callback(new Error('test error')), 10);
      }

      const errorPromisifiedFn = promisify(errorCallbackFn);
      let errorCaught = false;

      try {
        await errorPromisifiedFn(5);
      } catch (error) {
        errorCaught = error.message === 'test error';
      }

      return {
        result,
        errorCaught
      };
    });

    expect(result.result).toBe(10);
    expect(result.errorCaught).toBe(true);
  });
});
