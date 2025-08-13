/**
 * @file dom.test.js - Unit Tests for DOM utilities
 * @description Node.js unit tests using node:test and node:assert
 */

import assert from 'node:assert';
import { describe, test } from 'node:test';
import { animate, observeMutations } from './dom.js';

describe('DOM utilities', () => {
  describe('observeMutations', () => {
    test('should handle unsupported MutationObserver', async () => {
      
      const originalFeatures = await import('../core/featureDetection.js');
      const originalIsMutationObserverSupported = originalFeatures.features.isMutationObserverSupported;

      
      originalFeatures.features.isMutationObserverSupported = () => false;

      
      const originalWarn = console.warn;
      let warningMessage = '';
      console.warn = (message) => {
        warningMessage = message;
      };

      
      const mockElement = {};

      const generator = observeMutations(mockElement);
      const result = await generator.next();

      
      console.warn = originalWarn;
      originalFeatures.features.isMutationObserverSupported = originalIsMutationObserverSupported;

      assert.strictEqual(result.done, true);
      assert.ok(warningMessage.includes('MutationObserver not supported'));
    });

    test('should be a generator function', () => {
      const mockElement = {};
      const generator = observeMutations(mockElement);

      assert.strictEqual(typeof generator.next, 'function');
      assert.strictEqual(typeof generator[Symbol.asyncIterator], 'function');
    });

    test('should use default options', () => {
      const mockElement = {};

      
      const generator = observeMutations(mockElement);
      assert.ok(generator);
    });

    test('should accept custom options', () => {
      const mockElement = {};
      const options = { childList: false, attributes: true };

      
      const generator = observeMutations(mockElement, options);
      assert.ok(generator);
    });
  });

  describe('animate', () => {
    test('should handle unsupported requestAnimationFrame', async () => {
      
      const originalFeatures = await import('../core/featureDetection.js');
      const originalIsRAFSupported = originalFeatures.features.isRAFSupported;

      
      originalFeatures.features.isRAFSupported = () => false;

      
      const originalWarn = console.warn;
      let warningMessage = '';
      console.warn = (message) => {
        warningMessage = message;
      };

      const generator = animate(1000);
      const result = await generator.next();

      
      console.warn = originalWarn;
      originalFeatures.features.isRAFSupported = originalIsRAFSupported;

      assert.strictEqual(result.done, false);
      assert.strictEqual(result.value, 1);
      assert.ok(warningMessage.includes('requestAnimationFrame not supported'));

      
      const finalResult = await generator.next();
      assert.strictEqual(finalResult.done, true);
    });

    test('should be a generator function', () => {
      const generator = animate(1000);

      assert.strictEqual(typeof generator.next, 'function');
      assert.strictEqual(typeof generator[Symbol.asyncIterator], 'function');
    });

    test('should accept duration parameter', () => {
      
      const generator = animate(500);
      assert.ok(generator);
    });

    test('should handle zero duration', async () => {
      
      const originalFeatures = await import('../core/featureDetection.js');
      const originalIsRAFSupported = originalFeatures.features.isRAFSupported;

      
      const originalPerformanceNow = global.performance?.now;
      const originalRequestAnimationFrame = global.requestAnimationFrame;

      let callCount = 0;
      global.performance = global.performance || {};
      global.performance.now = () => callCount * 10; 
      global.requestAnimationFrame = (callback) => {
        callCount++;
        setTimeout(() => callback(callCount * 10), 0);
        return callCount;
      };

      originalFeatures.features.isRAFSupported = () => true;

      const generator = animate(0); 
      const result = await generator.next();

      
      if (originalPerformanceNow) {
        global.performance.now = originalPerformanceNow;
      }
      if (originalRequestAnimationFrame) {
        global.requestAnimationFrame = originalRequestAnimationFrame;
      } else {
        delete global.requestAnimationFrame;
      }
      originalFeatures.features.isRAFSupported = originalIsRAFSupported;

      assert.strictEqual(result.done, false);
      assert.strictEqual(result.value, 1); 
    });

    test('should handle positive duration with mocked RAF', async () => {
      
      const originalFeatures = await import('../core/featureDetection.js');
      const originalIsRAFSupported = originalFeatures.features.isRAFSupported;

      const originalPerformanceNow = global.performance?.now;
      const originalRequestAnimationFrame = global.requestAnimationFrame;

      let frameCount = 0;
      const startTime = 1000;

      global.performance = global.performance || {};
      global.performance.now = () => startTime;

      global.requestAnimationFrame = (callback) => {
        const frameId = ++frameCount;
        
        setTimeout(() => callback(startTime + 500), 0);
        return frameId;
      };

      originalFeatures.features.isRAFSupported = () => true;

      const generator = animate(1000); 
      const result = await generator.next();

      
      if (originalPerformanceNow) {
        global.performance.now = originalPerformanceNow;
      }
      if (originalRequestAnimationFrame) {
        global.requestAnimationFrame = originalRequestAnimationFrame;
      } else {
        delete global.requestAnimationFrame;
      }
      originalFeatures.features.isRAFSupported = originalIsRAFSupported;

      assert.strictEqual(result.done, false);
      assert.strictEqual(result.value, 0.5); 
    });
  });
});
