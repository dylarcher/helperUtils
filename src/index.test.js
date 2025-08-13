/**
 * @file index.test.js - Unit Tests for GenX Library Entry Point
 * @description Node.js unit tests using node:test and node:assert
 */

import assert from 'node:assert';
import { describe, test } from 'node:test';

describe('GenX Library Entry Point', () => {
  test('should export all required modules', async () => {
    const genx = await import('./index.js');

    
    assert.ok(genx.LRUCache, 'Should export LRUCache');
    assert.ok(genx.checkSupport, 'Should export checkSupport');
    assert.ok(genx.features, 'Should export features');
    assert.ok(genx.Platform, 'Should export Platform');
    assert.ok(genx.PluginManager, 'Should export PluginManager');

    
    assert.ok(genx.AsyncTools, 'Should export AsyncTools');
    assert.ok(genx.IteratorTools, 'Should export IteratorTools');

    
    assert.ok(genx.createForm, 'Should export createForm');
    assert.ok(genx.FormManager, 'Should export FormManager');
    assert.ok(genx.StateManagement, 'Should export StateManagement');

    
    assert.ok(genx.DOMUtils, 'Should export DOMUtils');
    assert.ok(genx.I18nService, 'Should export I18nService');

    
    assert.ok(genx.CryptoUtils, 'Should export CryptoUtils');
    assert.ok(genx.GeneratorWorkerService, 'Should export GeneratorWorkerService');
    assert.ok(genx.OfflineDBService, 'Should export OfflineDBService');
  });

  test('should export functional constructor classes', async () => {
    const genx = await import('./index.js');

    
    const cache = new genx.LRUCache(10);
    assert.ok(cache, 'LRUCache should be instantiable');
    assert.strictEqual(typeof cache.get, 'function', 'LRUCache should have get method');
    assert.strictEqual(typeof cache.set, 'function', 'LRUCache should have set method');

    const pluginManager = new genx.PluginManager();
    assert.ok(pluginManager, 'PluginManager should be instantiable');
    assert.strictEqual(typeof pluginManager.register, 'function', 'PluginManager should have register method');

    
    const formManager = new genx.FormManager({
      initialValues: { test: 'value' },
      validate: () => ({}),
      onSubmit: async () => ({})
    });
    assert.ok(formManager, 'FormManager should be instantiable with config');
    assert.strictEqual(typeof formManager.reset, 'function', 'FormManager should have reset method');
  }); test('should export utility functions', async () => {
    const genx = await import('./index.js');

    
    assert.strictEqual(typeof genx.checkSupport, 'function', 'checkSupport should be a function');
    assert.strictEqual(typeof genx.createForm, 'function', 'createForm should be a function');
  });

  test('should export namespace objects with methods', async () => {
    const genx = await import('./index.js');

    
    assert.ok(genx.AsyncTools, 'AsyncTools should exist');
    assert.strictEqual(typeof genx.AsyncTools, 'object', 'AsyncTools should be an object');

    
    assert.ok(genx.IteratorTools, 'IteratorTools should exist');
    assert.strictEqual(typeof genx.IteratorTools, 'object', 'IteratorTools should be an object');

    
    assert.ok(genx.DOMUtils, 'DOMUtils should exist');
    assert.strictEqual(typeof genx.DOMUtils, 'object', 'DOMUtils should be an object');

    
    assert.ok(genx.CryptoUtils, 'CryptoUtils should exist');
    assert.strictEqual(typeof genx.CryptoUtils, 'object', 'CryptoUtils should be an object');

    
    assert.ok(genx.StateManagement, 'StateManagement should exist');
    assert.strictEqual(typeof genx.StateManagement, 'object', 'StateManagement should be an object');
  });

  test('should handle LRU cache basic operations', async () => {
    const { LRUCache } = await import('./index.js');

    const cache = new LRUCache(3);

    
    cache.set('key1', 'value1');
    assert.strictEqual(cache.get('key1'), 'value1', 'Should retrieve stored value');

    
    cache.set('key2', 'value2');
    cache.set('key3', 'value3');
    cache.set('key4', 'value4'); 

    assert.strictEqual(cache.get('key1'), undefined, 'Oldest key should be evicted');
    assert.strictEqual(cache.get('key4'), 'value4', 'New key should be accessible');
  });

  test('should provide platform detection capabilities', async () => {
    const { checkSupport, features, Platform } = await import('./index.js');

    
    assert.ok(Platform, 'Platform should exist');
    assert.strictEqual(typeof Platform, 'object', 'Platform should be an object');
    assert.strictEqual(typeof Platform.getEnvironment, 'function', 'Platform should have getEnvironment method');

    const environment = Platform.getEnvironment();
    assert.strictEqual(typeof environment, 'string', 'Environment should be a string');

    
    assert.strictEqual(typeof checkSupport, 'function', 'checkSupport should be a function');
    assert.ok(features, 'features object should exist');
    assert.strictEqual(typeof features, 'object', 'features should be an object');
  }); test('should provide async utilities', async () => {
    const { AsyncTools } = await import('./index.js');

    assert.ok(AsyncTools, 'AsyncTools should exist');
    assert.strictEqual(typeof AsyncTools, 'object', 'AsyncTools should be an object');

    
    const asyncMethods = Object.keys(AsyncTools).filter(key => typeof AsyncTools[key] === 'function');
    assert.ok(asyncMethods.length > 0, 'AsyncTools should have at least one method');

    
    if (AsyncTools.mapAsync) {
      assert.strictEqual(typeof AsyncTools.mapAsync, 'function', 'mapAsync should be a function');
    }
  });

  test('should provide iterator utilities', async () => {
    const { IteratorTools } = await import('./index.js');

    assert.ok(IteratorTools.map, 'IteratorTools should have map function');
    assert.ok(IteratorTools.filter, 'IteratorTools should have filter function');

    
    const numbers = [1, 2, 3, 4, 5];
    const doubled = Array.from(IteratorTools.map(numbers, x => x * 2));

    assert.deepStrictEqual(doubled, [2, 4, 6, 8, 10], 'Map should transform all elements');
  });

  test('should handle errors gracefully', async () => {
    const { LRUCache } = await import('./index.js');

    
    assert.throws(() => {
      new LRUCache(0);
    }, 'Should throw error for invalid cache size');

    assert.throws(() => {
      new LRUCache(-1);
    }, 'Should throw error for negative cache size');
  });

  test('should support plugin management', async () => {
    const { PluginManager } = await import('./index.js');

    const manager = new PluginManager();

    
    const testPlugin = {
      name: 'test-plugin',
      version: '1.0.0',
      activate: () => 'activated'
    };

    
    manager.register('test-plugin', testPlugin);
    assert.ok(manager.plugins.has('test-plugin'), 'Should register plugin successfully');

    const plugin = manager.getPlugin('test-plugin');
    assert.strictEqual(plugin.name, 'test-plugin', 'Should retrieve registered plugin');
  });
});
