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
