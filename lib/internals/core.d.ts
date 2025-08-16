/**
 * Implements a Least Recently Used (LRU) Cache with Time-To-Live (TTL) expiration.
 */
declare class LRUCache {
    /**
     * @param {number} maxSize - Maximum number of items the cache can hold.
     * @param {number} ttl - Time-To-Live in milliseconds (0 means no expiration).
     */
    constructor(maxSize?: number, ttl?: number);
    maxSize: number;
    ttl: number;
    cache: Map<any, any>;
    /**
     * Get a value from the cache
     * @param {any} key - The key to retrieve
     * @returns {any} The cached value or undefined if not found or expired
     */
    get(key: any): any;
    /**
     * Set a value in the cache
     * @param {any} key - The key to set
     * @param {any} value - The value to cache
     */
    set(key: any, value: any): void;
    /**
     * Check if a key exists in the cache and is not expired
     * @param {any} key - The key to check
     * @returns {boolean} True if the key exists and is not expired
     */
    has(key: any): boolean;
    /**
     * Clear all items from the cache
     */
    clear(): void;
    /**
     * Wraps a function with caching logic (Memoization).
     * @param {Function} fn - The function to memoize.
     * @param {Function} [keyGenerator] - Function to generate cache key from arguments.
     * @returns {Function} The memoized function.
     */
    memoize(fn: Function, keyGenerator?: Function): Function;
}

/**
 * Helper function to check support and optionally throw an error.
 * @param {keyof typeof features} featureName - The name of the feature.
 * @param {boolean} throwIfUnsupported - If true, throws an error when unsupported.
 * @returns {boolean | Promise<boolean>} True if supported.
 */
declare function checkSupport(featureName: keyof typeof features, throwIfUnsupported?: boolean): boolean | Promise<boolean>;
declare namespace Platform {
    export { isBrowser };
    export { isNode };
    export { isWorkerContext };
    export function getEnvironment(): "worker" | "browser" | "node" | "unknown";
}
declare namespace features {
    function isWorkerSupported(): boolean;
    function isIndexedDBSupported(): boolean;
    function isCryptoSupported(): boolean;
    function isMutationObserverSupported(): boolean;
    function isRAFSupported(): boolean;
    function webStreams(): boolean;
    function broadcastChannel(): boolean;
    function sharedArrayBuffer(): boolean;
    function isTrustedTypesSupported(): boolean;
    function isWorkerThreadsSupported(): Promise<boolean>;
}
/**
 * Centralized feature detection utility for progressive enhancement and graceful degradation.
 */
declare const isBrowser: boolean;
declare const isNode: boolean;
declare const isWorkerContext: boolean;

/**
 * Lazily applies a transformation function to each item in an iterable.
 * @param {Iterable<any>} iterable - The iterable to transform
 * @param {Function} transformFn - The transformation function
 * @returns {Generator<any>} Generator yielding transformed items
 */
declare function map(iterable: Iterable<any>, transformFn: Function): Generator<any>;
/**
 * Lazily filters items in an iterable based on a predicate function.
 * @param {Iterable<any>} iterable - The iterable to filter
 * @param {Function} predicateFn - The predicate function
 * @returns {Generator<any>} Generator yielding filtered items
 */
declare function filter(iterable: Iterable<any>, predicateFn: Function): Generator<any>;
/**
 * Lazily takes the first 'count' items from an iterable.
 * @param {Iterable<any>} iterable - The iterable to take from
 * @param {number} count - The number of items to take
 * @returns {Generator<any>} Generator yielding the first count items
 */
declare function take(iterable: Iterable<any>, count: number): Generator<any>;
/**
 * Lazily flattens a nested iterable structure by one level.
 * @param {Iterable<Iterable<any>>} iterable - The nested iterable to flatten
 * @returns {Generator<any>} Generator yielding flattened items
 */
declare function flatten(iterable: Iterable<Iterable<any>>): Generator<any>;
/**
 * Combines map and flatten. Useful for transforming items into iterables and consuming them sequentially.
 * @param {Iterable<any>} iterable - The iterable to transform
 * @param {Function} mapFn - The mapping function that returns an iterable
 * @returns {Generator<any>} Generator yielding flattened mapped items
 */
declare function flatMap(iterable: Iterable<any>, mapFn: Function): Generator<any>;
/**
 * Creates an infinite sequence based on a starting value and an iteration function.
 * @param {any} startValue - The initial value
 * @param {Function} iterateFn - The function to generate the next value
 * @returns {Generator<any>} Infinite generator sequence
 */
declare function infiniteSequence(startValue: any, iterateFn: Function): Generator<any>;
/**
 * Chunks an iterable into smaller arrays of a specified size.
 * @param {Iterable<any>} iterable - The iterable to chunk
 * @param {number} size - The size of each chunk
 * @returns {Generator<any[]>} Generator yielding chunks as arrays
 */
declare function chunk(iterable: Iterable<any>, size: number): Generator<any[]>;

/**
 * Executes a function within a Promise chain, capturing both synchronous and asynchronous errors.
 * Emulates the behavior of the proposed Promise.try.
 * @template T
 * @param {function(): T|Promise<T>} fn - The function to execute.
 * @returns {Promise<T>} A promise resolving to the function's result or rejecting if an error occurs.
 */
declare function tryAsync<T>(fn: () => T | Promise<T>): Promise<T>;
/**
 * A simple string-based EventEmitter for decoupled communication.
 * Uses Map and Set for efficient listener management.
 */
declare class Emitter {
    /** @type {Map<string, Set<Function>>} */
    listeners: Map<string, Set<Function>>;
    /**
     * Subscribes a callback to an event.
     * @param {string} eventName
     * @param {Function} callback
     * @returns {void}
     */
    on(eventName: string, callback: Function): void;
    /**
     * Unsubscribes a callback from an event.
     * @param {string} eventName
     * @param {Function} callback
     * @returns {void}
     */
    off(eventName: string, callback: Function): void;
    /**
     * Emits an event, calling all subscribed callbacks.
     * @param {string} eventName
     * @param {any} [payload]
     * @returns {void}
     */
    emit(eventName: string, payload?: any): void;
}
/**
 * An object-based EventBus using WeakMap for automatic garbage collection of listeners.
 * Ideal for managing events tied to the lifecycle of DOM elements or components.
 */
declare class EventBus {
    /** @type {WeakMap<object, Map<string, Set<Function>>>} */
    listeners: WeakMap<object, Map<string, Set<Function>>>;
    /**
     * Subscribes a callback to an event on a specific target object.
     * @param {object} target
     * @param {string} eventName
     * @param {Function} callback
     * @returns {void}
     */
    on(target: object, eventName: string, callback: Function): void;
    /**
     * Unsubscribes a callback from an event on a specific target object.
     * @param {object} target
     * @param {string} eventName
     * @param {Function} callback
     * @returns {void}
     */
    off(target: object, eventName: string, callback: Function): void;
    /**
     * Emits an event for a specific target object.
     * @param {object} target
     * @param {string} eventName
     * @param {any} payload
     * @returns {void}
     */
    emit(target: object, eventName: string, payload: any): void;
}

/**
 * Manages plugins and hooks for extending library functionality.
 */
declare class PluginManager extends Emitter {
    plugins: Map<any, any>;
    hooks: Map<any, any>;
    /**
     * Registers a plugin.
     * @param {string} name - Unique name for the plugin.
     * @param {object & { hooks?: Record<string, Function>, initialize?: Function }} plugin - The plugin object, which may contain a 'hooks' property.
     */
    register(name: string, plugin: object & {
        hooks?: Record<string, Function>;
        initialize?: Function;
    }): void;
    /**
     * Adds a handler function to a specific hook.
     * @param {string} hookName - The name of the hook.
     * @param {Function} handler - The handler function.
     */
    addHook(hookName: string, handler: Function): void;
    /**
     * Executes a hook asynchronously (Waterfall pattern).
     * Each handler receives the result of the previous handler and can modify it.
     * Supports async handlers.
     * @param {string} hookName - The name of the hook.
     * @param {any} context - The initial context/data passed to the first handler.
     * @returns {Promise<any>} The final context after all handlers have run.
     */
    executeHook(hookName: string, context: any): Promise<any>;
    /**
     * Gets a registered plugin instance.
     * @param {string} name - The name of the plugin.
     * @returns {object | undefined} The plugin instance if found.
     */
    getPlugin(name: string): object | undefined;
}

type index_LRUCache = LRUCache;
declare const index_LRUCache: typeof LRUCache;
import index_Platform = Platform;
type index_PluginManager = PluginManager;
declare const index_PluginManager: typeof PluginManager;
declare const index_checkSupport: typeof checkSupport;
declare const index_chunk: typeof chunk;
import index_features = features;
declare const index_filter: typeof filter;
declare const index_flatMap: typeof flatMap;
declare const index_flatten: typeof flatten;
declare const index_infiniteSequence: typeof infiniteSequence;
declare const index_map: typeof map;
declare const index_take: typeof take;
declare namespace index {
  export {
    index_LRUCache as LRUCache,
    index_Platform as Platform,
    index_PluginManager as PluginManager,
    index_checkSupport as checkSupport,
    index_chunk as chunk,
    index_features as features,
    index_filter as filter,
    index_flatMap as flatMap,
    index_flatten as flatten,
    index_infiniteSequence as infiniteSequence,
    index_map as map,
    index_take as take,
  };
}

export { Emitter as E, LRUCache as L, EventBus as a, index as i, tryAsync as t };
