/**
 * @file dom.spec.js - Console Assert Tests for DOM utilities
 * @description Console assert tests using console.assert
 */

import { animate, observeMutations } from './dom.js';

console.log('Running DOM utilities console.assert tests...');


(() => {
  const mockElement = {};
  const generator = observeMutations(mockElement);

  console.assert(typeof generator.next === 'function', 'observeMutations should return generator');
  console.assert(typeof generator[Symbol.asyncIterator] === 'function', 'observeMutations should be async iterable');
  console.log('✓ observeMutations generator tests passed');
})();


(() => {
  const mockElement = {};
  const options = { childList: false, attributes: true };
  const generator = observeMutations(mockElement, options);

  console.assert(generator != null, 'observeMutations should accept custom options');
  console.log('✓ observeMutations options tests passed');
})();


(() => {
  const generator = animate(1000);

  console.assert(typeof generator.next === 'function', 'animate should return generator');
  console.assert(typeof generator[Symbol.asyncIterator] === 'function', 'animate should be async iterable');
  console.log('✓ animate generator tests passed');
})();


(() => {
  const generator1 = animate(500);
  const generator2 = animate(0);
  const generator3 = animate(2000);

  console.assert(generator1 != null, 'animate should handle 500ms duration');
  console.assert(generator2 != null, 'animate should handle 0ms duration');
  console.assert(generator3 != null, 'animate should handle 2000ms duration');
  console.log('✓ animate duration tests passed');
})();


setTimeout(async () => {
  const originalFeatures = await import('../core/featureDetection.js');
  const originalIsMutationObserverSupported = originalFeatures.features.isMutationObserverSupported;

  
  originalFeatures.features.isMutationObserverSupported = () => false;

  const originalWarn = console.warn;
  let warningCaptured = false;
  console.warn = (message) => {
    if (message.includes('MutationObserver not supported')) {
      warningCaptured = true;
    }
  };

  const mockElement = {};
  const generator = observeMutations(mockElement);
  const result = await generator.next();

  console.warn = originalWarn;
  originalFeatures.features.isMutationObserverSupported = originalIsMutationObserverSupported;

  console.assert(result.done === true, 'should complete when MutationObserver unsupported');
  console.assert(warningCaptured, 'should warn when MutationObserver unsupported');
  console.log('✓ MutationObserver unsupported tests passed');
}, 10);


setTimeout(async () => {
  const originalFeatures = await import('../core/featureDetection.js');
  const originalIsRAFSupported = originalFeatures.features.isRAFSupported;

  
  originalFeatures.features.isRAFSupported = () => false;

  const originalWarn = console.warn;
  let warningCaptured = false;
  console.warn = (message) => {
    if (message.includes('requestAnimationFrame not supported')) {
      warningCaptured = true;
    }
  };

  const generator = animate(1000);
  const result = await generator.next();

  console.warn = originalWarn;
  originalFeatures.features.isRAFSupported = originalIsRAFSupported;

  console.assert(result.done === false, 'should yield when RAF unsupported');
  console.assert(result.value === 1, 'should yield 1 when RAF unsupported');
  console.assert(warningCaptured, 'should warn when RAF unsupported');
  console.log('✓ requestAnimationFrame unsupported tests passed');
}, 50);

setTimeout(() => {
  console.log('All DOM utilities console.assert tests completed!');
}, 100);
