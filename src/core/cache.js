// src/core/cache.js

/**
 * Implements a Least Recently Used (LRU) Cache with Time-To-Live (TTL) expiration.
 */
export class LRUCache {
  /**
   * @param {number} maxSize - Maximum number of items the cache can hold.
   * @param {number} ttl - Time-To-Live in milliseconds (0 means no expiration).
   */
  constructor(maxSize = 100, ttl = 0) {
    if (maxSize <= 0) {
        throw new RangeError("maxSize must be greater than 0.");
    }
    this.maxSize = maxSize;
    this.ttl = ttl;
    // Map stores keys and values { value, timestamp }. The order of insertion matters for LRU.
    this.cache = new Map();
  }

  get(key) {
    if (!this.cache.has(key)) {
      return undefined;
    }

    const entry = this.cache.get(key);

    // Check TTL expiration
    if (this.ttl > 0 && (Date.now() - entry.timestamp > this.ttl)) {
      this.cache.delete(key);
      return undefined;
    }

    // Update recency (delete and re-insert to move to the end of the Map)
    this.cache.delete(key);
    this.cache.set(key, entry);

    return entry.value;
  }

  set(key, value) {
    // Update existing entry or add new one
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      // Evict the least recently used item (the first key in the Map)
      const lruKey = this.cache.keys().next().value;
      if (lruKey !== undefined) {
        this.cache.delete(lruKey);
      }
    }

    this.cache.set(key, { value, timestamp: Date.now() });
  }

  has(key) {
    if (!this.cache.has(key)) {
        return false;
    }
    // Check TTL without updating recency
    const entry = this.cache.get(key);
    if (this.ttl > 0 && (Date.now() - entry.timestamp > this.ttl)) {
        this.cache.delete(key);
        return false;
    }
    return true;
  }

  clear() {
    this.cache.clear();
  }

  /**
   * Wraps a function with caching logic (Memoization).
   * @param {Function} fn - The function to memoize.
   * @param {(args: any[]) => string} keyGenerator - Function to generate cache key from arguments.
   * @returns {Function} The memoized function.
   */
  memoize(fn, keyGenerator = (...args) => JSON.stringify(args)) {
    return (...args) => {
      const key = keyGenerator(...args);
      const cachedResult = this.get(key);

      if (cachedResult !== undefined) {
        return cachedResult;
      }

      const result = fn(...args);

      // Handle promises/async functions correctly
      if (result instanceof Promise) {
        // Cache the promise immediately to handle concurrent calls (Thundering Herd problem)
        this.set(key, result);

        return result.then(resolvedValue => {
            // Update the cache with the resolved value
            this.set(key, resolvedValue);
            return resolvedValue;
        }).catch(error => {
            // Remove the failed promise from cache so future calls retry.
            if (this.cache.get(key) === result) {
                this.cache.delete(key);
            }
            throw error;
        });
      }

      this.set(key, result);
      return result;
    };
  }
}
