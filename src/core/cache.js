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

    this.cache = new Map();
  }

  /**
   * Get a value from the cache
   * @param {any} key - The key to retrieve
   * @returns {any} The cached value or undefined if not found or expired
   */
  get(key) {
    if (!this.cache.has(key)) {
      return undefined;
    }

    const entry = this.cache.get(key);

    if (this.ttl > 0 && Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key);
      return undefined;
    }

    this.cache.delete(key);
    this.cache.set(key, entry);

    return entry.value;
  }

  /**
   * Set a value in the cache
   * @param {any} key - The key to set
   * @param {any} value - The value to cache
   */
  set(key, value) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      const lruKey = this.cache.keys().next().value;
      if (lruKey !== undefined) {
        this.cache.delete(lruKey);
      }
    }

    this.cache.set(key, { value, timestamp: Date.now() });
  }

  /**
   * Check if a key exists in the cache and is not expired
   * @param {any} key - The key to check
   * @returns {boolean} True if the key exists and is not expired
   */
  has(key) {
    if (!this.cache.has(key)) {
      return false;
    }

    const entry = this.cache.get(key);
    if (this.ttl > 0 && Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key);
      return false;
    }
    return true;
  }

  /**
   * Clear all items from the cache
   */
  clear() {
    this.cache.clear();
  }

  /**
   * Wraps a function with caching logic (Memoization).
   * @param {Function} fn - The function to memoize.
   * @param {Function} [keyGenerator] - Function to generate cache key from arguments.
   * @returns {Function} The memoized function.
   */
  memoize(
    fn,
    keyGenerator = (/** @type {any[]} */ ...args) => JSON.stringify(args),
  ) {
    /** @type {Function} */
    const memoizedFn = (/** @type {any[]} */ ...args) => {
      const key = keyGenerator.apply(null, args);
      const cachedResult = this.get(key);

      if (cachedResult !== undefined) {
        return cachedResult;
      }

      const result = fn(...args);

      if (result instanceof Promise) {
        this.set(key, result);

        return result
          .then((resolvedValue) => {
            this.set(key, resolvedValue);
            return resolvedValue;
          })
          .catch((error) => {
            this.cache.delete(key);
            throw error;
          });
      }

      this.set(key, result);
      return result;
    };

    return memoizedFn;
  }
}
