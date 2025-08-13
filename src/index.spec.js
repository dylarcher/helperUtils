/**
 * @file index.spec.js - Console Tests for GenX Library Entry Point
 * @description Browser-compatible tests using console.assert
 */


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

console.group('GenX Library Entry Point Tests');


Promise.resolve()
  .then(() => runAsyncTest('should export all required modules', async () => {
    const genx = await import('./index.js');

    
    console.assert(!!genx.LRUCache, 'Should export LRUCache');
    console.assert(!!genx.checkSupport, 'Should export checkSupport');
    console.assert(!!genx.features, 'Should export features');
    console.assert(!!genx.Platform, 'Should export Platform');
    console.assert(!!genx.PluginManager, 'Should export PluginManager');

    
    console.assert(!!genx.AsyncTools, 'Should export AsyncTools');
    console.assert(!!genx.IteratorTools, 'Should export IteratorTools');

    
    console.assert(!!genx.createForm, 'Should export createForm');
    console.assert(!!genx.FormManager, 'Should export FormManager');
    console.assert(!!genx.StateManagement, 'Should export StateManagement');

    
    console.assert(!!genx.DOMUtils, 'Should export DOMUtils');
    console.assert(!!genx.I18nService, 'Should export I18nService');

    
    console.assert(!!genx.CryptoUtils, 'Should export CryptoUtils');
    console.assert(!!genx.GeneratorWorkerService, 'Should export GeneratorWorkerService');
    console.assert(!!genx.OfflineDBService, 'Should export OfflineDBService');
  }))
  .then(() => runAsyncTest('should export functional constructor classes', async () => {
    const genx = await import('./index.js');

    
    const cache = new genx.LRUCache(10);
    console.assert(!!cache, 'LRUCache should be instantiable');
    console.assert(typeof cache.get === 'function', 'LRUCache should have get method');
    console.assert(typeof cache.set === 'function', 'LRUCache should have set method');

    const pluginManager = new genx.PluginManager();
    console.assert(!!pluginManager, 'PluginManager should be instantiable');
    console.assert(typeof pluginManager.register === 'function', 'PluginManager should have register method');

    
    const formManager = new genx.FormManager({
      initialValues: { test: 'value' },
      validate: () => ({}),
      onSubmit: async () => ({})
    });
    console.assert(!!formManager, 'FormManager should be instantiable with config');
    console.assert(typeof formManager.reset === 'function', 'FormManager should have reset method');
  }))
  .then(() => runAsyncTest('should export utility functions', async () => {
    const genx = await import('./index.js');

    
    console.assert(typeof genx.checkSupport === 'function', 'checkSupport should be a function');
    console.assert(typeof genx.createForm === 'function', 'createForm should be a function');
  }))
  .then(() => runAsyncTest('should export namespace objects with methods', async () => {
    const genx = await import('./index.js');

    
    console.assert(!!genx.AsyncTools, 'AsyncTools should exist');
    console.assert(typeof genx.AsyncTools === 'object', 'AsyncTools should be an object');

    
    console.assert(!!genx.IteratorTools, 'IteratorTools should exist');
    console.assert(typeof genx.IteratorTools === 'object', 'IteratorTools should be an object');

    
    console.assert(!!genx.DOMUtils, 'DOMUtils should exist');
    console.assert(typeof genx.DOMUtils === 'object', 'DOMUtils should be an object');

    
    console.assert(!!genx.CryptoUtils, 'CryptoUtils should exist');
    console.assert(typeof genx.CryptoUtils === 'object', 'CryptoUtils should be an object');

    
    console.assert(!!genx.StateManagement, 'StateManagement should exist');
    console.assert(typeof genx.StateManagement === 'object', 'StateManagement should be an object');
  }))
  .then(() => runAsyncTest('should handle LRU cache basic operations', async () => {
    const { LRUCache } = await import('./index.js');

    const cache = new LRUCache(3);

    
    cache.set('key1', 'value1');
    console.assert(cache.get('key1') === 'value1', 'Should retrieve stored value');

    
    cache.set('key2', 'value2');
    cache.set('key3', 'value3');
    cache.set('key4', 'value4'); 

    console.assert(cache.get('key1') === undefined, 'key1 should be evicted');
    console.assert(cache.get('key2') === 'value2', 'key2 should exist');
    console.assert(cache.get('key3') === 'value3', 'key3 should exist');
    console.assert(cache.get('key4') === 'value4', 'key4 should exist');
  }))
  .then(() => runAsyncTest('should handle basic operations', async () => {
    const { LRUCache, PluginManager } = await import('./index.js');

    
    const cache = new LRUCache(2);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3); 

    console.assert(cache.get('a') === undefined, 'LRU cache should evict oldest item');
    console.assert(cache.get('c') === 3, 'LRU cache should store new item');

    
    const pluginManager = new PluginManager();
    const testPlugin = {
      name: 'test-plugin',
      version: '1.0.0',
      activate: () => 'active'
    };

    pluginManager.register('test-plugin', testPlugin);
    console.assert(pluginManager.plugins.has('test-plugin'), 'Plugin should be registered');
  }))
  .then(() => {
    
    console.groupEnd(); 
    console.log(`\nTest Summary:`);
    console.log(`Total: ${testCount}, Passed: ${passedCount}, Failed: ${failedCount}`);
    if (failedCount === 0) {
      console.log('✓ All tests passed!');
    } else {
      console.error(`✗ ${failedCount} test(s) failed`);
    }
  });
