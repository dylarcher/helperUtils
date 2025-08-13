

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

  get(key) {
    if (!this.cache.has(key)) {
      return undefined;
    }

    const entry = this.cache.get(key);

    
    if (this.ttl > 0 && (Date.now() - entry.timestamp > this.ttl)) {
      this.cache.delete(key);
      return undefined;
    }

    
    this.cache.delete(key);
    this.cache.set(key, entry);

    return entry.value;
  }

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

  has(key) {
    if (!this.cache.has(key)) {
        return false;
    }
    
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

      
      if (result instanceof Promise) {
        
        this.set(key, result);

        return result.then(resolvedValue => {
            
            this.set(key, resolvedValue);
            return resolvedValue;
        }).catch(error => {
          
          this.cache.delete(key);
            throw error;
        });
      }

      this.set(key, result);
      return result;
    };
  }
}
