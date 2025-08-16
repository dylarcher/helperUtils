import { describe, expect, test, vi } from "vitest";
import { LRUCache } from "./cache.js";
import { features } from "./featureDetection.js";
import * as coreIndex from "./index.js";
import { filter, map, take } from "./iteratorTools.js";
import { PluginManager } from "./pluginManager.js";

describe("Core Functionality", () => {
  describe("LRUCache", () => {
    test("stores and retrieves values", () => {
      const cache = new LRUCache(3);

      cache.set("key1", "value1");
      cache.set("key2", "value2");

      expect(cache.get("key1")).toBe("value1");
      expect(cache.get("key2")).toBe("value2");
      expect(cache.get("nonexistent")).toBeUndefined();
    });

    test("evicts least recently used items when max size is reached", () => {
      const cache = new LRUCache(2);

      cache.set("key1", "value1");
      cache.set("key2", "value2");
      cache.set("key3", "value3"); // Should evict key1

      expect(cache.get("key1")).toBeUndefined();
      expect(cache.get("key2")).toBe("value2");
      expect(cache.get("key3")).toBe("value3");
    });

    test("updates item order when accessed", () => {
      const cache = new LRUCache(2);

      cache.set("key1", "value1");
      cache.set("key2", "value2");
      cache.get("key1"); // Make key1 most recently used
      cache.set("key3", "value3"); // Should evict key2, not key1

      expect(cache.get("key1")).toBe("value1");
      expect(cache.get("key2")).toBeUndefined();
      expect(cache.get("key3")).toBe("value3");
    });

    test("respects TTL when configured", () => {
      vi.useFakeTimers();
      const cache = new LRUCache(10, 1000); // 1 second TTL

      cache.set("key1", "value1");
      expect(cache.get("key1")).toBe("value1");

      vi.advanceTimersByTime(1500); // Advance past TTL
      expect(cache.get("key1")).toBeUndefined();

      vi.useRealTimers();
    });

    test("constructor validates maxSize parameter", () => {
      expect(() => new LRUCache(0)).toThrow("maxSize must be greater than 0");
      expect(() => new LRUCache(-1)).toThrow("maxSize must be greater than 0");
      expect(() => new LRUCache(-100)).toThrow("maxSize must be greater than 0");
    });

    test("constructor accepts valid parameters", () => {
      const cache1 = new LRUCache(5);
      expect(cache1.maxSize).toBe(5);
      expect(cache1.ttl).toBe(0);

      const cache2 = new LRUCache(10, 5000);
      expect(cache2.maxSize).toBe(10);
      expect(cache2.ttl).toBe(5000);
    });

    test("has method works correctly", () => {
      const cache = new LRUCache(3);
      
      expect(cache.has("nonexistent")).toBe(false);
      
      cache.set("key1", "value1");
      expect(cache.has("key1")).toBe(true);
      expect(cache.has("nonexistent")).toBe(false);
    });

    test("has method respects TTL", () => {
      vi.useFakeTimers();
      const cache = new LRUCache(10, 1000);
      
      cache.set("key1", "value1");
      expect(cache.has("key1")).toBe(true);
      
      vi.advanceTimersByTime(1500);
      expect(cache.has("key1")).toBe(false);
      
      vi.useRealTimers();
    });

    test("clear method removes all entries", () => {
      const cache = new LRUCache(5);
      
      cache.set("key1", "value1");
      cache.set("key2", "value2");
      cache.set("key3", "value3");
      
      expect(cache.get("key1")).toBe("value1");
      expect(cache.get("key2")).toBe("value2");
      
      cache.clear();
      
      expect(cache.get("key1")).toBeUndefined();
      expect(cache.get("key2")).toBeUndefined();
      expect(cache.get("key3")).toBeUndefined();
    });

    test("updating existing key moves it to front", () => {
      const cache = new LRUCache(2);
      
      cache.set("key1", "value1");
      cache.set("key2", "value2");
      cache.set("key1", "newValue1"); // Update existing key
      cache.set("key3", "value3"); // This should evict key2, not key1
      
      expect(cache.get("key1")).toBe("newValue1");
      expect(cache.get("key2")).toBeUndefined();
      expect(cache.get("key3")).toBe("value3");
    });

    test("memoize function works correctly", () => {
      const cache = new LRUCache(5);
      const expensiveFunction = vi.fn((x, y) => x + y);
      const memoized = cache.memoize(expensiveFunction);

      // First call should execute the function
      const result1 = memoized(2, 3);
      expect(result1).toBe(5);
      expect(expensiveFunction).toHaveBeenCalledTimes(1);

      // Second call with same arguments should return cached result
      const result2 = memoized(2, 3);
      expect(result2).toBe(5);
      expect(expensiveFunction).toHaveBeenCalledTimes(1); // Still 1

      // Different arguments should execute the function again
      const result3 = memoized(4, 5);
      expect(result3).toBe(9);
      expect(expensiveFunction).toHaveBeenCalledTimes(2);
    });

    test("memoize with custom key generator", () => {
      const cache = new LRUCache(5);
      const fn = vi.fn((obj) => obj.x + obj.y);
      const keyGen = (obj) => `${obj.x}-${obj.y}`;
      const memoized = cache.memoize(fn, keyGen);

      const result1 = memoized({ x: 1, y: 2 });
      expect(result1).toBe(3);
      expect(fn).toHaveBeenCalledTimes(1);

      const result2 = memoized({ x: 1, y: 2 });
      expect(result2).toBe(3);
      expect(fn).toHaveBeenCalledTimes(1); // Cached
    });

    test("memoize handles async functions correctly", async () => {
      const cache = new LRUCache(5);
      const asyncFn = vi.fn(async (x) => {
        await new Promise(resolve => setTimeout(resolve, 10));
        return x * 2;
      });
      const memoized = cache.memoize(asyncFn);

      // First call
      const promise1 = memoized(5);
      expect(promise1).toBeInstanceOf(Promise);
      const result1 = await promise1;
      expect(result1).toBe(10);
      expect(asyncFn).toHaveBeenCalledTimes(1);

      // Second call should return cached result
      const result2 = await memoized(5);
      expect(result2).toBe(10);
      expect(asyncFn).toHaveBeenCalledTimes(1); // Still 1
    });

    test("memoize handles async function errors", async () => {
      const cache = new LRUCache(5);
      const asyncFn = vi.fn(async () => {
        throw new Error("Async error");
      });
      const memoized = cache.memoize(asyncFn);

      await expect(memoized()).rejects.toThrow("Async error");
      
      // Error should not be cached, so second call should execute function again
      await expect(memoized()).rejects.toThrow("Async error");
      expect(asyncFn).toHaveBeenCalledTimes(2);
    });

    test("cache handles edge cases with undefined/null values", () => {
      const cache = new LRUCache(5); // Increase size to avoid eviction
      
      cache.set("null", null);
      cache.set("undefined", undefined);
      cache.set("zero", 0);
      cache.set("false", false);
      cache.set("empty", "");
      
      expect(cache.get("null")).toBe(null);
      expect(cache.get("undefined")).toBeUndefined();
      expect(cache.get("zero")).toBe(0);
      expect(cache.get("false")).toBe(false);
      expect(cache.get("empty")).toBe("");
    });

    test("TTL cleanup on get operations", () => {
      vi.useFakeTimers();
      const cache = new LRUCache(5, 1000);
      
      cache.set("key1", "value1");
      cache.set("key2", "value2");
      
      // Advance time partially
      vi.advanceTimersByTime(500);
      cache.set("key3", "value3"); // Fresh entry
      
      // Advance time to expire first two entries
      vi.advanceTimersByTime(600);
      
      expect(cache.get("key1")).toBeUndefined(); // Expired
      expect(cache.get("key2")).toBeUndefined(); // Expired
      expect(cache.get("key3")).toBe("value3"); // Still valid
      
      vi.useRealTimers();
    });

    test("efficient LRU operations with many items", () => {
      const cache = new LRUCache(100);
      
      // Fill cache to capacity
      for (let i = 0; i < 100; i++) {
        cache.set(`key${i}`, `value${i}`);
      }
      
      // Verify all items are present
      for (let i = 0; i < 100; i++) {
        expect(cache.get(`key${i}`)).toBe(`value${i}`);
      }
      
      // Add one more item to trigger eviction
      cache.set("overflow", "overflowValue");
      
      // First item should be evicted (key0)
      expect(cache.get("key0")).toBeUndefined();
      expect(cache.get("overflow")).toBe("overflowValue");
    });
  });

  describe("Feature Detection", () => {
    test("detects supported features", () => {
      expect(typeof features.isWorkerSupported()).toBe("boolean");
      expect(typeof features.isIndexedDBSupported()).toBe("boolean");
      expect(typeof features.isCryptoSupported()).toBe("boolean");
      expect(typeof features.isMutationObserverSupported()).toBe("boolean");
      expect(typeof features.isRAFSupported()).toBe("boolean");
    });
  });

  describe("Iterator Tools", () => {
    test("map transforms values", () => {
      const source = [1, 2, 3];
      const mapped = map(source, (x) => x * 2);
      const result = Array.from(mapped);

      expect(result).toEqual([2, 4, 6]);
    });

    test("filter filters values", () => {
      const source = [1, 2, 3, 4, 5];
      const filtered = filter(source, (x) => x % 2 === 0);
      const result = Array.from(filtered);

      expect(result).toEqual([2, 4]);
    });

    test("take takes specified number of items", () => {
      const source = [1, 2, 3, 4, 5];
      const taken = take(source, 3);
      const result = Array.from(taken);

      expect(result).toEqual([1, 2, 3]);
    });
  });

  describe("Plugin Manager", () => {
    test("registers plugins", () => {
      const manager = new PluginManager();
      const mockPlugin = { name: "test" };

      manager.register("test", mockPlugin);

      expect(manager.plugins.has("test")).toBe(true);
      expect(manager.plugins.get("test")).toBe(mockPlugin);
    });

    test("adds hooks from plugins", () => {
      const manager = new PluginManager();
      const hookHandler = vi.fn();
      const plugin = {
        hooks: {
          "test-hook": hookHandler,
        },
      };

      manager.register("test", plugin);
      manager.executeHook("test-hook", { data: "test" });

      expect(hookHandler).toHaveBeenCalledWith({ data: "test" });
    });
  });

  describe("Index exports", () => {
    test("exports all core modules", () => {
      expect(coreIndex).toBeDefined();
      expect(coreIndex.LRUCache).toBeDefined();
      expect(coreIndex.features).toBeDefined();
      expect(coreIndex.map).toBeDefined();
      expect(coreIndex.PluginManager).toBeDefined();
    });
  });
});
