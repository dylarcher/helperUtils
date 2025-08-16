/**
 * @template T, R
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {function(T): Promise<R>|R} transformFn
 * @returns {AsyncGenerator<R, void, unknown>}
 */
declare function mapAsyncGenerator<T, R>(iterable: AsyncIterable<T> | Iterable<T>, transformFn: (arg0: T) => Promise<R> | R): AsyncGenerator<R, void, unknown>;
/**
 * Maps array items asynchronously and returns an array
 * @template T, R
 * @param {T[]} array
 * @param {function(T): Promise<R>|R} transformFn
 * @returns {Promise<R[]>}
 */
declare function mapAsync<T, R>(array: T[], transformFn: (arg0: T) => Promise<R> | R): Promise<R[]>;
/**
 * Lazily filters items in an async iterable based on an asynchronous predicate function.
 * @template T
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {function(T): Promise<boolean>|boolean} predicateFn
 * @returns {AsyncGenerator<T, void, unknown>}
 */
declare function filterAsyncGenerator<T>(iterable: AsyncIterable<T> | Iterable<T>, predicateFn: (arg0: T) => Promise<boolean> | boolean): AsyncGenerator<T, void, unknown>;
/**
 * Filters array items asynchronously and returns an array
 * @template T
 * @param {T[]} array
 * @param {function(T): Promise<boolean>|boolean} predicateFn
 * @returns {Promise<T[]>}
 */
declare function filterAsync<T>(array: T[], predicateFn: (arg0: T) => Promise<boolean> | boolean): Promise<T[]>;
/**
 * Lazily takes the first 'count' items from an async iterable.
 * @template T
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {number} count
 * @returns {AsyncGenerator<T, void, unknown>}
 */
declare function takeAsync<T>(iterable: AsyncIterable<T> | Iterable<T>, count: number): AsyncGenerator<T, void, unknown>;
/**
 * Combines mapAsync and flatten for async streams.
 * @template T, R
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {function(T): Promise<AsyncIterable<R>|Iterable<R>|R>|AsyncIterable<R>|Iterable<R>|R} mapFn
 * @returns {AsyncGenerator<R, void, unknown>}
 */
/**
 * @template T, R
 * @param {AsyncIterable<T> | Iterable<T>} iterable
 * @param {(item: T) => Promise<R> | R} mapFn
 * @returns {AsyncGenerator<R, void, unknown>}
 */
declare function flatMapAsync<T, R>(iterable: AsyncIterable<T> | Iterable<T>, mapFn: (item: T) => Promise<R> | R): AsyncGenerator<R, void, unknown>;
/**
 * Debounces an async iterable, yielding a value only after a specified time has passed without another value arriving.
 * @template T
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {number} ms
 * @returns {AsyncGenerator<T, void, unknown>}
 */
declare function debounceAsync$1<T>(iterable: AsyncIterable<T> | Iterable<T>, ms: number): AsyncGenerator<T, void, unknown>;
/**
 * Throttles an async iterable, yielding a value at most once every specified interval.
 * (Rate limiting).
 * @template T
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {number} ms
 * @returns {AsyncGenerator<T, void, unknown>}
 */
declare function throttleAsync$1<T>(iterable: AsyncIterable<T> | Iterable<T>, ms: number): AsyncGenerator<T, void, unknown>;
/**
 * Fetches paginated data from an API until all pages are retrieved.
 * @template T
 * @param {string} initialUrl
 * @param {function(Response, T): Promise<string|null>|string|null} getNextUrlFn
 * @param {RequestInit} [options={}]
 * @returns {AsyncGenerator<T, void, unknown>}
 */
declare function fetchPaginatedData<T>(initialUrl: string, getNextUrlFn: (arg0: Response, arg1: T) => Promise<string | null> | string | null, options?: RequestInit): AsyncGenerator<T, void, unknown>;
/**
 * Reduces array items asynchronously
 * @template T, R
 * @param {T[]} array
 * @param {function(R, T): Promise<R>|R} reducerFn
 * @param {R} [initialValue]
 * @returns {Promise<R>}
 */
declare function reduceAsync<T, R>(array: T[], reducerFn: (arg0: R, arg1: T) => Promise<R> | R, initialValue?: R): Promise<R>;
/**
 * Executes functions with a concurrency limit
 * @template T
 * @param {Array<() => Promise<T>>} tasks
 * @param {number} limit
 * @returns {Promise<T[]>}
 */
declare function parallelLimit<T>(tasks: Array<() => Promise<T>>, limit: number): Promise<T[]>;
/**
 * Retries a failed operation
 * @template T
 * @param {() => Promise<T>} operation
 * @param {number} maxRetries
 * @param {number} delayMs
 * @returns {Promise<T>}
 */
declare function retry<T>(operation: () => Promise<T>, maxRetries: number, delayMs?: number): Promise<T>;
/**
 * Helper function to create a delay.
 * @param {number} ms - The delay in milliseconds
 * @returns {Promise<void>}
 */
declare function delay$1(ms: number): Promise<void>;

/**
 * Executes asynchronous tasks concurrently with a specified limit.
 * @param {Iterable<() => Promise<any>>} tasks - An iterable of functions that return a Promise (the tasks).
 * @param {number} limit - The maximum number of concurrent tasks.
 * @yields {any} The result of a completed task (in completion order).
 */
declare function pool(tasks: Iterable<() => Promise<any>>, limit: number): AsyncGenerator<any, void, unknown>;
/**
 * A simple asynchronous queue (FIFO) for managing sequential task execution or buffering stream data.
 */
declare class AsyncQueue {
    /** @type {Promise<any>} */
    taskChain: Promise<any>;
    /** @type {any[]} */
    valueBuffer: any[];
    /** @type {Function[]} */
    pendingResolvers: Function[];
    /** @type {boolean} */
    isClosed: boolean;
    /**
     * Adds a task to the queue for sequential execution.
     * @param {() => Promise<any>} task - The task function.
     * @returns {Promise<any>} A promise that resolves with the task's result.
     */
    add(task: () => Promise<any>): Promise<any>;
    /**
     * Enqueues a value to be consumed by the async iterator.
     * @param {any} value - The value to enqueue
     */
    enqueueValue(value: any): void;
    /**
     * Closes the queue. Consumers can drain the buffer, but no new values can be added.
     */
    close(): void;
    /**
     * Creates an async iterator over the queue, allowing consumption of values added via `enqueueValue`.
     */
    [Symbol.asyncIterator](): AsyncGenerator<any, void, unknown>;
}

/**
 * Runs an async function concurrently like a goroutine
 * @param {() => Promise<any> | any} fn - The async function to run
 * @returns {Promise<any>} - Promise that resolves when the function completes
 */
declare function go(fn: () => Promise<any> | any): Promise<any>;
/**
 * Creates a buffered channel with a specific capacity
 * @param {number} capacity - The buffer capacity
 * @returns {Object} - The buffered channel object
 */
declare function createBufferedChannel(capacity: number): any;
/**
 * Selects from multiple channels, returning the result from the first ready channel
 * @param {Array<{channel: any, action: (value: any) => any}>} channels - Array of channel objects with actions
 * @returns {Promise<any>} - Promise that resolves with the result from the first ready channel
 */
declare function select(channels: Array<{
    channel: any;
    action: (value: any) => any;
}>): Promise<any>;
/**
 * Creates a Channel for Communicating Sequential Processes (CSP).
 * Allows decoupled communication between asynchronous producers and consumers.
 */
declare function createChannel(): {
    /**
     * Puts a value into the channel. If a consumer is waiting, it resolves immediately.
     * Otherwise, the value is buffered.
     */
    put(value: unknown): void;
    /**
     * Closes the channel. Consumers will be able to drain the buffer but no new values can be added.
     */
    close(): void;
    /**
     * Creates an async iterator to consume values from the channel.
     * Pauses execution until a value is available.
     */
    iterate(): AsyncGenerator<any, void, unknown>;
    [Symbol.asyncIterator](): AsyncGenerator<any, void, unknown>;
};

type index$c_AsyncQueue = AsyncQueue;
declare const index$c_AsyncQueue: typeof AsyncQueue;
declare const index$c_createBufferedChannel: typeof createBufferedChannel;
declare const index$c_createChannel: typeof createChannel;
declare const index$c_fetchPaginatedData: typeof fetchPaginatedData;
declare const index$c_filterAsync: typeof filterAsync;
declare const index$c_filterAsyncGenerator: typeof filterAsyncGenerator;
declare const index$c_flatMapAsync: typeof flatMapAsync;
declare const index$c_go: typeof go;
declare const index$c_mapAsync: typeof mapAsync;
declare const index$c_mapAsyncGenerator: typeof mapAsyncGenerator;
declare const index$c_parallelLimit: typeof parallelLimit;
declare const index$c_pool: typeof pool;
declare const index$c_reduceAsync: typeof reduceAsync;
declare const index$c_retry: typeof retry;
declare const index$c_select: typeof select;
declare const index$c_takeAsync: typeof takeAsync;
declare namespace index$c {
  export {
    index$c_AsyncQueue as AsyncQueue,
    index$c_createBufferedChannel as createBufferedChannel,
    index$c_createChannel as createChannel,
    debounceAsync$1 as debounceAsync,
    delay$1 as delay,
    index$c_fetchPaginatedData as fetchPaginatedData,
    index$c_filterAsync as filterAsync,
    index$c_filterAsyncGenerator as filterAsyncGenerator,
    index$c_flatMapAsync as flatMapAsync,
    index$c_go as go,
    index$c_mapAsync as mapAsync,
    index$c_mapAsyncGenerator as mapAsyncGenerator,
    index$c_parallelLimit as parallelLimit,
    index$c_pool as pool,
    index$c_reduceAsync as reduceAsync,
    index$c_retry as retry,
    index$c_select as select,
    index$c_takeAsync as takeAsync,
    throttleAsync$1 as throttleAsync,
  };
}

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
declare function map$1(iterable: Iterable<any>, transformFn: Function): Generator<any>;
/**
 * Lazily filters items in an iterable based on a predicate function.
 * @param {Iterable<any>} iterable - The iterable to filter
 * @param {Function} predicateFn - The predicate function
 * @returns {Generator<any>} Generator yielding filtered items
 */
declare function filter$1(iterable: Iterable<any>, predicateFn: Function): Generator<any>;
/**
 * Lazily takes the first 'count' items from an iterable.
 * @param {Iterable<any>} iterable - The iterable to take from
 * @param {number} count - The number of items to take
 * @returns {Generator<any>} Generator yielding the first count items
 */
declare function take$1(iterable: Iterable<any>, count: number): Generator<any>;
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

type index$b_LRUCache = LRUCache;
declare const index$b_LRUCache: typeof LRUCache;
import index$b_Platform = Platform;
type index$b_PluginManager = PluginManager;
declare const index$b_PluginManager: typeof PluginManager;
declare const index$b_checkSupport: typeof checkSupport;
declare const index$b_chunk: typeof chunk;
import index$b_features = features;
declare const index$b_flatMap: typeof flatMap;
declare const index$b_flatten: typeof flatten;
declare const index$b_infiniteSequence: typeof infiniteSequence;
declare namespace index$b {
  export {
    index$b_LRUCache as LRUCache,
    index$b_Platform as Platform,
    index$b_PluginManager as PluginManager,
    index$b_checkSupport as checkSupport,
    index$b_chunk as chunk,
    index$b_features as features,
    filter$1 as filter,
    index$b_flatMap as flatMap,
    index$b_flatten as flatten,
    index$b_infiniteSequence as infiniteSequence,
    map$1 as map,
    take$1 as take,
  };
}

/**
 * Represents a single token with type, value, and position information.
 * @typedef {Object} Token
 * @property {string} type - The type of the token
 * @property {string} value - The actual text value of the token
 * @property {number} position - The starting position of the token in the input
 */
/**
 * Lazily tokenizes an input string based on a set of regular expression rules.
 * @param {string} input - The string to tokenize.
 * @param {Map<string, RegExp>} rules - A Map where keys are token types and values are the corresponding RegExp.
 *    The RegExp must have the 'y' (sticky) flag set to ensure contiguous matching.
 * @yields {{type: string, value: string, position: number}} The next token.
 */
declare function tokenize(input: string, rules: Map<string, RegExp>): Generator<{
    type: string;
    value: string;
    position: number;
}, void, unknown>;

/**
 * @typedef {Object} Token
 * @property {string} type - The type of the token
 * @property {any} value - The value of the token
 * @property {any} [id] - Optional token identifier
 * @property {number} [start] - Optional start position
 * @property {number} [end] - Optional end position
 */
/**
 * @typedef {Object} MappingContext
 * @property {MappedTokenNode[]} history - History of processed nodes
 * @property {Map<string, any>} [metadata] - Optional metadata storage
 */
/**
 * @typedef {(node: MappedTokenNode, context: MappingContext) => void} AssociationFunction
 * Function that processes a node and context to create associations
 */
/**
 * @typedef {Object} StreamingOptions
 * @property {number} [yieldInterval=1000] - Number of tokens to process before yielding control
 */
/**
 * Represents a node in the mapped token structure, providing access to relationships.
 * Designed for lazy evaluation of relationships.
 */
declare class MappedTokenNode {
    /**
     * @param {Token} token - The token this node represents
     * @param {MappedTokenNode|null} [parent=null] - The parent node
     */
    constructor(token: Token, parent?: MappedTokenNode | null);
    token: Token;
    /** @type {MappedTokenNode|null} */
    _parent: MappedTokenNode | null;
    /** @type {MappedTokenNode[]} */
    children: MappedTokenNode[];
    /** @type {Map<string, any[]>} */
    externalAssociations: Map<string, any[]>;
    /**
     * @returns {MappedTokenNode|null} The parent node
     */
    get parent(): MappedTokenNode | null;
    /**
     * Sets the parent and updates the parent's children list.
     * @param {MappedTokenNode|null} newParent - The new parent node
     */
    setParent(newParent: MappedTokenNode | null): void;
    /**
     * Lazily iterates over ancestors.
     */
    ancestors(): Generator<MappedTokenNode, void, unknown>;
    /**
     * Lazily iterates over descendants (depth-first traversal).
     * @returns {Generator<MappedTokenNode, void, unknown>}
     */
    descendants(): Generator<MappedTokenNode, void, unknown>;
    /**
     * Adds an association to an external data layer.
     * @param {string} layerName - Name of the external layer
     * @param {any} data - Data to associate with this layer
     */
    addExternalAssociation(layerName: string, data: any): void;
}
/**
 * Consumes a stream of tokens and builds an interconnected structure based on association rules.
 * Optimized for lazy processing and includes streaming support (v6).
 */
declare class TokenMapper {
    /**
     * Factory for creating an association function that builds hierarchy based on block markers.
     * @param {string} startMarkerType - Token type that starts a block
     * @param {string} endMarkerType - Token type that ends a block
     * @returns {AssociationFunction} Association function for building hierarchy
     */
    static createHierarchyBuilder(startMarkerType: string, endMarkerType: string): AssociationFunction;
    /**
     * Factory for linking tokens to an external metadata layer based on a lookup map.
     * @param {string} layerName - Name of the external layer
     * @param {Map<any, any>} metadataMap - Map containing metadata to link
     * @param {string} [lookupKeyProperty='value'] - Property to use as lookup key
     * @returns {AssociationFunction} Association function for external linking
     */
    static createExternalLinker(layerName: string, metadataMap: Map<any, any>, lookupKeyProperty?: string): AssociationFunction;
    /**
     * Processes a token stream lazily and applies association functions.
     * Handles both sync and async streams.
     * @param {Iterable<any> | AsyncIterable<any>} tokenStream - Stream of tokens to process
     * @param {AssociationFunction[]} associationFunctions - Functions to apply for association
     * @returns {AsyncGenerator<MappedTokenNode, void, unknown>} Mapped token nodes as they are processed
     */
    map(tokenStream: Iterable<any> | AsyncIterable<any>, associationFunctions: AssociationFunction[]): AsyncGenerator<MappedTokenNode, void, unknown>;
    /**
     * (V6 Optimization) Streaming Token Mapper for massive datasets.
     * Processes tokens and periodically yields control to the event loop to improve responsiveness
     * during heavy computations.
     *
     * @param {AsyncIterable<any> | Iterable<any>} tokenStream - Stream of tokens to process
     * @param {AssociationFunction[]} associationFunctions - Functions to apply for association
     * @param {StreamingOptions} [options={}] - Configuration options
     * @returns {AsyncGenerator<MappedTokenNode, void, unknown>} Mapped token nodes as they are processed
     */
    streamingMap(tokenStream: AsyncIterable<any> | Iterable<any>, associationFunctions: AssociationFunction[], options?: StreamingOptions): AsyncGenerator<MappedTokenNode, void, unknown>;
}
type Token = {
    /**
     * - The type of the token
     */
    type: string;
    /**
     * - The value of the token
     */
    value: any;
    /**
     * - Optional token identifier
     */
    id?: any;
    /**
     * - Optional start position
     */
    start?: number;
    /**
     * - Optional end position
     */
    end?: number;
};
type MappingContext = {
    /**
     * - History of processed nodes
     */
    history: MappedTokenNode[];
    /**
     * - Optional metadata storage
     */
    metadata?: Map<string, any>;
};
/**
 * Function that processes a node and context to create associations
 */
type AssociationFunction = (node: MappedTokenNode, context: MappingContext) => void;
type StreamingOptions = {
    /**
     * - Number of tokens to process before yielding control
     */
    yieldInterval?: number;
};

type index$a_MappedTokenNode = MappedTokenNode;
declare const index$a_MappedTokenNode: typeof MappedTokenNode;
type index$a_TokenMapper = TokenMapper;
declare const index$a_TokenMapper: typeof TokenMapper;
declare const index$a_tokenize: typeof tokenize;
declare namespace index$a {
  export {
    index$a_MappedTokenNode as MappedTokenNode,
    index$a_TokenMapper as TokenMapper,
    index$a_tokenize as tokenize,
  };
}

/**
 * Creates an asynchronous generator that yields DOM mutations observed on a target element.
 * Wraps the MutationObserver API.
 * @param {Element} targetElement - The DOM element to observe for mutations.
 * @param {MutationObserverInit} [options] - Configuration options for the MutationObserver.
 * @returns {AsyncGenerator<MutationRecord[], void, unknown>} An async generator yielding mutation records.
 */
declare function observeMutations(targetElement: Element, options?: MutationObserverInit): AsyncGenerator<MutationRecord[], void, unknown>;
/**
 * Creates an asynchronous generator that yields animation progress on each frame using requestAnimationFrame.
 * Allows for efficient, pausable animations by controlling the iteration.
 * @param {number} duration - The total duration of the animation in milliseconds.
 * @yields {number} The progress of the animation (0 to 1).
 */
declare function animate(duration: number): AsyncGenerator<number, void, unknown>;

declare const index$9_animate: typeof animate;
declare const index$9_observeMutations: typeof observeMutations;
declare namespace index$9 {
  export {
    index$9_animate as animate,
    index$9_observeMutations as observeMutations,
  };
}

/**
 * Helper function to create a FormManager instance.
 * @param {FormConfig} config - Form configuration
 * @returns {FormManager} A new FormManager instance
 */
declare function createForm(config: FormConfig): FormManager;
/**
 * @typedef {Object} FormConfig
 * @property {Record<string, any>} [initialValues] - The starting values of the form fields
 * @property {(values: Record<string, any>) => Promise<Record<string, string>> | Record<string, string>} [validate] - Validation function returning an errors object
 * @property {(values: Record<string, any>) => Promise<any>} [onSubmit] - Function called upon successful submission
 */
/**
 * @typedef {Object} FormState
 * @property {Record<string, any>} values - Current field values
 * @property {Record<string, string>} errors - Validation errors
 * @property {Record<string, boolean>} touched - Fields the user has interacted with
 * @property {boolean} isDirty - Has the form changed from initial values?
 * @property {boolean} isValid - Is the form currently valid?
 * @property {boolean} isSubmitting - Is a submission in progress?
 * @property {number} submitCount - Number of submission attempts
 */
/**
 * (V6 Feature) Manages complex form state, validation, and submission.
 * Built on top of createReactiveState for reactivity.
 */
declare class FormManager extends Emitter {
    /**
     * @param {FormConfig} config - Configuration object
     */
    constructor(config: FormConfig);
    config: FormConfig;
    initialValues: Record<string, any>;
    state: ProxyConstructor;
    updates: Generator<any, void, any>;
    subscribe: (listener: Function) => Function;
    /**
     * Updates a specific field value.
     * @param {string} name - Field name
     * @param {any} value - New field value
     */
    setField(name: string, value: any): void;
    /**
     * Marks a field as touched (e.g., on blur event).
     * @param {string} name - Field name
     */
    touchField(name: string): void;
    /**
     * Updates internal metadata like isDirty.
     */
    updateMetadata(): void;
    /**
     * Runs the validation function provided in the config.
     * @returns {Promise<boolean>} Whether the form is valid
     */
    validate(): Promise<boolean>;
    /**
     * Handles form submission.
     * @returns {Promise<void>}
     */
    submit(): Promise<void>;
    /**
     * Resets the form to its initial state.
     */
    reset(): void;
}
type FormConfig = {
    /**
     * - The starting values of the form fields
     */
    initialValues?: Record<string, any>;
    /**
     * - Validation function returning an errors object
     */
    validate?: (values: Record<string, any>) => Promise<Record<string, string>> | Record<string, string>;
    /**
     * - Function called upon successful submission
     */
    onSubmit?: (values: Record<string, any>) => Promise<any>;
};
type FormState = {
    /**
     * - Current field values
     */
    values: Record<string, any>;
    /**
     * - Validation errors
     */
    errors: Record<string, string>;
    /**
     * - Fields the user has interacted with
     */
    touched: Record<string, boolean>;
    /**
     * - Has the form changed from initial values?
     */
    isDirty: boolean;
    /**
     * - Is the form currently valid?
     */
    isValid: boolean;
    /**
     * - Is a submission in progress?
     */
    isSubmitting: boolean;
    /**
     * - Number of submission attempts
     */
    submitCount: number;
};

type index$8_FormConfig = FormConfig;
type index$8_FormManager = FormManager;
declare const index$8_FormManager: typeof FormManager;
type index$8_FormState = FormState;
declare const index$8_createForm: typeof createForm;
declare namespace index$8 {
  export { index$8_FormManager as FormManager, index$8_createForm as createForm };
  export type { index$8_FormConfig as FormConfig, index$8_FormState as FormState };
}

/**
 * (V6 Feature) Manages internationalization (i18n) and localization.
 * Supports lazy-loading language files and caching translations.
 */
declare class I18nService extends Emitter {
    /**
     * @param {{ defaultLanguage?: string, loader?: (lang: string) => Promise<object> }} [options] - Configuration options.
     */
    constructor(options?: {
        defaultLanguage?: string;
        loader?: (lang: string) => Promise<object>;
    });
    defaultLanguage: string;
    loader: (lang: string) => Promise<object>;
    currentLanguage: string;
    translations: Map<any, any>;
    cache: LRUCache;
    /**
     * Loads a language file asynchronously using the provided loader.
     * @param {string} lang - The language code to load.
     * @returns {Promise<void>}
     */
    loadLanguage(lang: string): Promise<void>;
    /**
     * Sets the current active language.
     * @param {string} lang - The language code to set as current.
     */
    setLanguage(lang: string): void;
    /**
     * Translates a key using the current language.
     * @param {string} key - The translation key (e.g., 'errors.notFound').
     * @param {object} interpolations - Values to substitute into the translation string.
     */
    translate(key: string, interpolations?: object): any;
    /**
     * Helper to look up nested keys in the translation object.
     * @param {string} lang - The language code.
     * @param {string} key - The translation key to lookup.
     * @returns {any} The translation value or undefined.
     */
    lookupKey(lang: string, key: string): any;
    /**
     * Helper for string interpolation (e.g., "Hello {name}").
     * @param {any} template - The template string to interpolate.
     * @param {Record<string, any>} values - The values to interpolate into the template.
     * @returns {any} The interpolated string or the original template if not a string.
     */
    interpolate(template: any, values: Record<string, any>): any;
}

type index$7_I18nService = I18nService;
declare const index$7_I18nService: typeof I18nService;
declare namespace index$7 {
  export {
    index$7_I18nService as I18nService,
  };
}

declare function createNodeWorker(scriptPath: string, options?: object): Promise<Worker | null>;

declare const index$6_createNodeWorker: typeof createNodeWorker;
declare namespace index$6 {
  export {
    index$6_createNodeWorker as createNodeWorker,
  };
}

/**
 * @template T
 * @typedef {Object} Observer
 * @property {(value: T) => void} [next] - Called when the observable emits a value
 * @property {(error: any) => void} [error] - Called when the observable encounters an error
 * @property {() => void} [complete] - Called when the observable completes
 */
/**
 * @typedef {Object} Subscription
 * @property {() => void} unsubscribe - Function to unsubscribe from the observable
 */
/**
 * A lightweight implementation of the Observable pattern.
 * Allows for reactive programming and transformation of asynchronous data streams.
 * @template T
 */
declare class Observable<T> {
    /**
     * Creates an observable from an async iterator (e.g., GenX async generators) or sync iterator.
     * @template U
     * @param {AsyncIterable<U> | Iterable<U>} iterator - The iterator to convert
     * @returns {Observable<U>} Observable that emits values from the iterator
     */
    static fromIterator<U>(iterator: AsyncIterable<U> | Iterable<U>): Observable<U>;
    /**
     * Creates an observable from DOM events.
     * @template U
     * @param {EventTarget} target - The event target
     * @param {string} eventName - Name of the event to listen for
     * @returns {Observable<U>} Observable that emits DOM events
     */
    static fromEvent<U>(target: EventTarget, eventName: string): Observable<U>;
    /**
     * Creates an observable from an array
     * @template U
     * @param {U[]} array - Array to convert to observable
     * @returns {Observable<U>} Observable that emits array values
     */
    static from<U>(array: U[]): Observable<U>;
    /**
     * Creates an observable that emits a single value
     * @template U
     * @param {U} value - Value to emit
     * @returns {Observable<U>} Observable that emits the value
     */
    static of<U>(value: U): Observable<U>;
    /**
     * Creates an observable that completes immediately without emitting values
     * @template U
     * @returns {Observable<U>} Empty observable
     */
    static empty<U>(): Observable<U>;
    /**
     * Creates an observable that never emits values or completes
     * @template U
     * @returns {Observable<U>} Never-ending observable
     */
    static never<U>(): Observable<U>;
    /**
     * @param {(observer: Observer<T>) => (() => void) | void} subscribeFn
     *    The function that defines how the observable emits values. It receives an observer object.
     *    It should return a cleanup function (unsubscribe).
     */
    constructor(subscribeFn: (observer: Observer<T>) => (() => void) | void);
    _subscribe: (observer: Observer<T>) => (() => void) | void;
    /**
     * Subscribes to the observable stream.
     * @param {Observer<T> | ((value: T) => void)} observerOrNext - Observer object or next function
     * @param {(error: any) => void} [error] - Error handler function
     * @param {() => void} [complete] - Complete handler function
     * @returns {Subscription} Subscription object with unsubscribe method
     */
    subscribe(observerOrNext: Observer<T> | ((value: T) => void), error?: (error: any) => void, complete?: () => void): Subscription;
    /**
     * Normalize observer parameters
     * @param {Observer<T> | ((value: T) => void)} observerOrNext - Observer object or next function
     * @param {(error: any) => void} [error] - Error handler function
     * @param {() => void} [complete] - Complete handler function
     * @returns {Observer<T>} Normalized observer object
     */
    normalizeObserver(observerOrNext: Observer<T> | ((value: T) => void), error?: (error: any) => void, complete?: () => void): Observer<T>;
    /**
     * Applies operators to the observable stream (Functional style).
     * @param {...((source: any) => any)} operators - Observable operators
     * @returns {any} New observable with operators applied
     */
    pipe(...operators: ((source: any) => any)[]): any;
    /**
     * Maps values emitted by the observable.
     * @template U
     * @param {(value: T) => U} transformFn - Function to transform values
     * @returns {Observable<U>} New observable with transformed values
     */
    map<U>(transformFn: (value: T) => U): Observable<U>;
    /**
     * Filters values emitted by the observable.
     * @param {(value: T) => boolean} predicateFn - Function to test values
     * @returns {Observable<T>} New observable with filtered values
     */
    filter(predicateFn: (value: T) => boolean): Observable<T>;
    /**
     * Takes only the first n values from the observable.
     * @param {number} count - Number of values to take
     * @returns {Observable<T>} New observable with limited values
     */
    take(count: number): Observable<T>;
}
declare function map<T, U>(transformFn: (value: T) => U): (source: Observable<T>) => Observable<U>;
declare function filter<T>(predicateFn: (value: T) => boolean): (source: Observable<T>) => Observable<T>;
declare function take<T>(count: number): (source: Observable<T>) => Observable<T>;
type Observer<T> = {
    /**
     * - Called when the observable emits a value
     */
    next?: (value: T) => void;
    /**
     * - Called when the observable encounters an error
     */
    error?: (error: any) => void;
    /**
     * - Called when the observable completes
     */
    complete?: () => void;
};
type Subscription = {
    /**
     * - Function to unsubscribe from the observable
     */
    unsubscribe: () => void;
};

type index$5_Observable<T> = Observable<T>;
declare const index$5_Observable: typeof Observable;
type index$5_Observer<T> = Observer<T>;
type index$5_Subscription = Subscription;
declare const index$5_filter: typeof filter;
declare const index$5_map: typeof map;
declare const index$5_take: typeof take;
declare namespace index$5 {
  export { index$5_Observable as Observable, index$5_filter as filter, index$5_map as map, index$5_take as take };
  export type { index$5_Observer as Observer, index$5_Subscription as Subscription };
}

/**
 * Implements the Circuit Breaker pattern to prevent repeated failures.
 * Protects resources by temporarily blocking requests when a service is failing.
 */
declare class CircuitBreaker extends Emitter {
    /**
     * @param {{ failureThreshold?: number, resetTimeout?: number, successThreshold?: number }} [options]
     */
    constructor(options?: {
        failureThreshold?: number;
        resetTimeout?: number;
        successThreshold?: number;
    });
    failureThreshold: number;
    resetTimeout: number;
    successThreshold: number;
    state: string;
    failureCount: number;
    successCount: number;
    nextAttempt: number;
    /**
     * Executes an asynchronous operation protected by the circuit breaker.
     * @template T
     * @param {() => Promise<T>} operation - The function to execute.
     * @returns {Promise<T>} The result of the operation or rejects if the circuit is open.
     */
    execute<T>(operation: () => Promise<T>): Promise<T>;
    onSuccess(): void;
    /**
     * Handles a failure by updating failure count and potentially opening the circuit.
     * @param {any} error - The error that caused the failure.
     */
    onFailure(error: any): void;
    /**
     * Transitions the circuit breaker to a new state.
     * @param {string} newState - The new state to transition to.
     */
    transitionTo(newState: string): void;
}

type index$4_CircuitBreaker = CircuitBreaker;
declare const index$4_CircuitBreaker: typeof CircuitBreaker;
declare namespace index$4 {
  export {
    index$4_CircuitBreaker as CircuitBreaker,
  };
}

/**
 * Exports a cryptographic key.
 * @param {CryptoKey} key - The key to export.
 * @returns {Promise<ArrayBuffer>} The exported key data.
 */
declare function exportKey(key: CryptoKey): Promise<ArrayBuffer>;
/**
 * Imports a cryptographic key.
 * @param {ArrayBuffer} exportedKey - The exported key data.
 * @returns {Promise<CryptoKey>} The imported key.
 */
declare function importKey(exportedKey: ArrayBuffer): Promise<CryptoKey>;
declare function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey>;
declare function generateSalt(): Uint8Array;
declare function encryptData(key: CryptoKey, data: object | string): Promise<{
    iv: Uint8Array;
    ciphertext: ArrayBuffer;
}>;
declare function decryptData(key: CryptoKey, iv: Uint8Array, ciphertext: ArrayBuffer): Promise<object | string>;
declare function bufferToBase64(buffer: ArrayBuffer): string;
declare function base64ToBuffer(base64: string): ArrayBuffer;

/**
 * @typedef {Object} WorkerServiceOptions
 * @property {number} [poolSize] - Number of workers to initialize
 * @property {string} [cspPolicyName] - Name for the Trusted Types policy (Security)
 */
/**
 * @typedef {Object} JobOptions
 * @property {number} [priority=0] - Job priority (higher numbers = higher priority)
 * @property {number} [chunkSize=100] - Number of iterations before yielding
 * @property {AbortSignal} [signal] - Signal to abort the job
 * @property {(progress: any) => void} [onProgress] - Progress callback
 */
/**
 * @typedef {Object} JobInfo
 * @property {string} jobId - Unique job identifier
 * @property {string} taskName - Name of the task
 * @property {any} context - Task context/parameters
 * @property {number} priority - Job priority
 * @property {number} chunkSize - Chunk size
 * @property {AbortSignal} [signal] - Abort signal
 * @property {(progress: any) => void} [onProgress] - Progress callback
 * @property {(result: any) => void} resolve - Promise resolve function
 * @property {(error: Error) => void} reject - Promise reject function
 * @property {Worker} [worker] - Assigned worker
 */
/**
 * Manages a pool of Web Workers (or Node.js worker threads), dtsributing generator-based tasks.
 * Implements secure task registration and CSP awareness.
 */
declare class GeneratorWorkerService extends Emitter {
    /**
     * @param {string} workerScriptUrl - The URL (browser) or path (Node.js) of the worker script file
     * @param {WorkerServiceOptions} [options={}] - Configuration options
     */
    constructor(workerScriptUrl: string, options?: WorkerServiceOptions);
    baseWorkerScriptUrl: string;
    poolSize: number;
    cspPolicyName: string;
    /** @type {Worker[]} */
    workers: Worker[];
    idleWorkers: AsyncQueue;
    activeJobs: Map<any, any>;
    /** @type {JobInfo[]} */
    jobQueue: JobInfo[];
    registeredTasks: Set<any>;
    /** @type {any} */
    trustedTypesPolicy: any;
    isSupported: boolean;
    /**
     * (V6 Security) Initializes Content Security Policy (CSP) Trusted Types integration.
     */
    initCSP(): void;
    /**
     * (V6 Architecture) Creates a worker instance (Browser or Node.js), applying CSP policy if available.
     */
    createWorker(): Promise<Worker>;
    initWorkers(): Promise<void>;
    /**
     * Handle messages from workers
     * @param {any} worker - The worker that sent the message
     * @param {any} message - The message data
     */
    handleWorkerMessage(worker: any, message: any): void;
    /**
     * Clean up a completed or failed job
     * @param {string} jobId - The job ID
     * @param {any} worker - The worker that was running the job
     */
    cleanupJob(jobId: string, worker: any): void;
    /**
     * Handle worker errors
     * @param {any} worker - The worker that errored
     * @param {any} error - The error that occurred
     */
    handleWorkerError(worker: any, error: any): void;
    /**
     * Replace a failed worker with a new one
     * @param {any} worker - The worker to replace
     * @returns {Promise<void>}
     */
    replaceWorker(worker: any): Promise<void>;
    /**
     * Register a task that can be executed by workers
     * @param {string} taskName - Name of the task to register
     */
    registerTask(taskName: string): void;
    /**
     * Send task registration to a worker
     * @param {any} worker - The worker to send registration to
     * @param {string} taskName - Name of the task to register
     */
    sendRegistration(worker: any, taskName: string): void;
    /**
     * Submits a job to the service.
     * @param {string} taskName - Name of the task to execute
     * @param {any} context - Context/parameters for the task
     * @param {JobOptions} [options={}] - Job options
     * @returns {Promise<any>} Promise that resolves with the job result
     */
    submitJob(taskName: string, context: any, options?: JobOptions): Promise<any>;
    processQueue(): Promise<void>;
    /**
     * Abort a running or queued job
     * @param {string} jobId - The job ID to abort
     * @param {string} [reason='manual'] - Reason for aborting
     */
    abortJob(jobId: string, reason?: string): void;
}
/**
 * @typedef {Object} AdaptiveWorkerOptions
 * @property {number} [initialSize] - Initial number of workers
 * @property {number} [maxWorkers] - Maximum number of workers
 * @property {number} [minWorkers] - Minimum number of workers
 * @property {number} [scaleThreshold] - Threshold for scaling up workers
 * @property {number} [scaleDownThreshold] - Threshold for scaling down workers
 * @property {number} [scaleInterval] - Interval for auto-scaling checks
 */
/**
 * (V6 Optimization) An extension of GeneratorWorkerService that dynamically scales the worker pool based on load.
 */
declare class AdaptiveWorkerPool extends GeneratorWorkerService {
    /**
     * @param {string} workerScriptUrl - The worker script URL
     * @param {AdaptiveWorkerOptions} [options={}] - Configuration options
     */
    constructor(workerScriptUrl: string, options?: AdaptiveWorkerOptions);
    maxWorkers: number;
    minWorkers: number;
    scaleUpThreshold: number;
    scaleDownThreshold: number;
    scaleIntervalMs: number;
    autoScaleInterval: NodeJS.Timeout;
    autoScale(): void;
    addWorker(): Promise<void>;
    removeIdleWorker(): Promise<void>;
    shutdown(): void;
}
/**
 * The corresponding worker script logic (Conceptual).
 * This content should be placed in the file specified by workerScriptUrl (e.g., worker.js).
 */
declare const WorkerScript: "\n\n\n\n\n\n\n\nconst TaskRegistry = {};\n\nconst MessageType = {\n  REGISTER_TASK: 'REGISTER_TASK',\n  START_JOB: 'START_JOB',\n  JOB_RESULT: 'JOB_RESULT',\n  JOB_PROGRESS: 'JOB_PROGRESS',\n  JOB_ERROR: 'JOB_ERROR',\n  ABORT_JOB: 'ABORT_JOB',\n  WORKER_READY: 'WORKER_READY',\n};\n\n\nconst ActiveJobs = new Map();\n\n\nconst environment = {\n    postMessage: (msg) => {\n        if (typeof self !== 'undefined' && typeof self.postMessage === 'function') {\n            self.postMessage(msg);\n        } else {\n\n            try {\n                const { parentPort } = require('worker_threads');\n                if (parentPort) parentPort.postMessage(msg);\n            } catch (e) {}\n        }\n    },\n    onMessage: (handler) => {\n        if (typeof self !== 'undefined' && typeof self.onmessage !== 'undefined') {\n            self.onmessage = (event) => handler(event.data);\n        } else {\n\n             try {\n                const { parentPort } = require('worker_threads');\n                if (parentPort) parentPort.on('message', handler);\n            } catch (e) {}\n        }\n    }\n};\n\n\nenvironment.onMessage((message) => {\n  const { type, payload, jobId } = message;\n\n  const handlers = {\n      [MessageType.REGISTER_TASK]: () => {\n\n        if (!TaskRegistry[payload.taskName]) {\n\n\n        }\n      },\n      [MessageType.START_JOB]: () => startJob(jobId, payload.taskName, payload.context, payload.chunkSize),\n      [MessageType.ABORT_JOB]: () => {\n        const job = ActiveJobs.get(jobId);\n        if (job) {\n            job.aborted = true;\n        }\n      }\n  };\n\n  if (handlers[type]) {\n      handlers[type]();\n  }\n});\n/**\n\n * Start Job function\n\n * @param {*} jobId - Parameter jobId\n\n * @param {*} taskName - Parameter taskName\n\n * @param {*} context - Parameter context\n\n * @param {*} chunkSize - Parameter chunkSize\n\n * @returns {Promise} Promise that resolves when operation completes\n\n */\n\n\nasync function startJob(jobId, taskName, context, chunkSize) {\n  try {\n    const taskGeneratorFn = TaskRegistry[taskName];\n    if (!taskGeneratorFn) {\n        throw new Error(`Task \"${taskName}\" not found or not registered in worker.`);\n    }\n\n    const generator = taskGeneratorFn(context);\n    const jobState = { generator, aborted: false };\n    ActiveJobs.set(jobId, jobState);\n\n    let result = { done: false };\n    let iterations = 0;\n\n\n    while (!result.done) {\n\n        if (jobState.aborted) {\n            throw new Error('Job aborted by request.');\n        }\n\n        result = generator.next();\n\n        if (!result.done) {\n\n            environment.postMessage({\n                type: MessageType.JOB_PROGRESS,\n                jobId,\n                payload: result.value,\n            });\n        }\n\n        iterations++;\n\n\n        if (iterations % chunkSize === 0) {\n            await new Promise(resolve => setTimeout(resolve, 0));\n        }\n    }\n\n\n    environment.postMessage({\n      type: MessageType.JOB_RESULT,\n      jobId,\n      payload: result.value,\n    });\n\n  } catch (error) {\n\n    environment.postMessage({\n      type: MessageType.JOB_ERROR,\n      jobId,\n      payload: { error: error.message },\n    });\n  } finally {\n      ActiveJobs.delete(jobId);\n  }\n}\n\n\nenvironment.postMessage({ type: MessageType.WORKER_READY });\n";
type WorkerServiceOptions = {
    /**
     * - Number of workers to initialize
     */
    poolSize?: number;
    /**
     * - Name for the Trusted Types policy (Security)
     */
    cspPolicyName?: string;
};
type JobOptions = {
    /**
     * - Job priority (higher numbers = higher priority)
     */
    priority?: number;
    /**
     * - Number of iterations before yielding
     */
    chunkSize?: number;
    /**
     * - Signal to abort the job
     */
    signal?: AbortSignal;
    /**
     * - Progress callback
     */
    onProgress?: (progress: any) => void;
};
type JobInfo = {
    /**
     * - Unique job identifier
     */
    jobId: string;
    /**
     * - Name of the task
     */
    taskName: string;
    /**
     * - Task context/parameters
     */
    context: any;
    /**
     * - Job priority
     */
    priority: number;
    /**
     * - Chunk size
     */
    chunkSize: number;
    /**
     * - Abort signal
     */
    signal?: AbortSignal;
    /**
     * - Progress callback
     */
    onProgress?: (progress: any) => void;
    /**
     * - Promise resolve function
     */
    resolve: (result: any) => void;
    /**
     * - Promise reject function
     */
    reject: (error: Error) => void;
    /**
     * - Assigned worker
     */
    worker?: Worker;
};
type AdaptiveWorkerOptions = {
    /**
     * - Initial number of workers
     */
    initialSize?: number;
    /**
     * - Maximum number of workers
     */
    maxWorkers?: number;
    /**
     * - Minimum number of workers
     */
    minWorkers?: number;
    /**
     * - Threshold for scaling up workers
     */
    scaleThreshold?: number;
    /**
     * - Threshold for scaling down workers
     */
    scaleDownThreshold?: number;
    /**
     * - Interval for auto-scaling checks
     */
    scaleInterval?: number;
};

/**
 * @typedef {Object} StoreConfig
 * @property {string} name - Name of the object store
 * @property {string} keyPath - Key path for the store
 */
/**
 * @typedef {Object} DBConfig
 * @property {number} [dbVersion] - The version of the database (for migrations)
 * @property {Array<StoreConfig>} [storeConfigs] - Configuration for object stores
 * @property {Record<number, (db: IDBDatabase, transaction: IDBTransaction) => void>} [migrations] - Functions to run during version upgrades
 */
/**
 * @typedef {Object} SyncStrategy
 * @property {(dbService: OfflineDBService) => void} [init] - Initialize the sync strategy
 * @property {(batch: Array<any>) => Promise<void>} pushChanges - Push local changes to remote
 * @property {(storeName: string, lastSyncTime: number) => Promise<Array<any>>} [pullUpdates] - Pull remote updates
 * @property {() => void} [connect] - Connect to remote service
 */
/**
 * @typedef {Object} Dependencies
 * @property {SyncStrategy} syncStrategy - Strategy for pushing/pulling data
 * @property {(localRecord: any, remoteRecord: any) => Promise<any>} [conflictResolver] - Function to handle sync conflicts
 */
/**
 * Manages IndexedDB operations, synchronization, encryption, and schema migrations.
 */
declare class OfflineDBService extends Emitter {
    /**
     * @param {string} dbName - Name of the database.
     * @param {DBConfig} config - Configuration object.
     * @param {Dependencies} dependencies - Injected dependencies.
     * @param {CryptoKey|null} [encryptionKey=null] - Optional key for client-side encryption.
     */
    constructor(dbName: string, config: DBConfig, dependencies: Dependencies, encryptionKey?: CryptoKey | null);
    dbName: string;
    dbVersion: number;
    storeConfigs: StoreConfig[];
    migrations: Record<number, (db: IDBDatabase, transaction: IDBTransaction) => void>;
    db: IDBDatabase;
    syncStrategy: SyncStrategy$1;
    conflictResolver: (localRecord: any, remoteRecord: any) => any;
    encryptionKey: CryptoKey;
    isOnline: boolean;
    isSupported: boolean;
    setupListeners(): void;
    init(): Promise<void>;
    /**
     * Handle online/offline status changes
     * @param {boolean} online - Whether the device is online
     */
    handleOnlineStatusChange(online: boolean): void;
    /**
     * (V6 Update) Opens the IndexedDB connection and handles schema migrations.
     * @returns {Promise<IDBDatabase>} The opened database
     */
    openDB(): Promise<IDBDatabase>;
    /**
     * Initialize system stores for pending changes and sync status
     * @param {IDBDatabase} db - The database instance
     */
    initializeSystemStores(db: IDBDatabase): void;
    /**
     * Ensures stores defined in storeConfigs exist.
     * @param {IDBDatabase} db - The database instance
     * @param {IDBTransaction} transaction - The transaction instance
     */
    applyStoreConfigs(db: IDBDatabase, transaction: IDBTransaction): void;
    /**
     * Encrypt a record if encryption key is available
     * @param {any} record - The record to encrypt
     * @param {string} keyPath - The key path for the primary key
     * @returns {Promise<any>} The encrypted record
     */
    encryptRecord(record: any, keyPath: string): Promise<any>;
    /**
     * Decrypt a stored record if it's encrypted
     * @param {any} storedRecord - The stored record to decrypt
     * @returns {Promise<any>} The decrypted record
     */
    decryptRecord(storedRecord: any): Promise<any>;
    /**
     * Execute operations within an IndexedDB transaction
     * @template T
     * @param {string | string[]} storeNames - Store names to include in transaction
     * @param {IDBTransactionMode} mode - Transaction mode ('readonly' | 'readwrite' | 'versionchange')
     * @param {(tx: IDBTransaction) => Promise<T> | T} operation - Operation to execute
     * @returns {Promise<T>} The result of the operation
     */
    transaction<T>(storeNames: string | string[], mode: IDBTransactionMode, operation: (tx: IDBTransaction) => Promise<T> | T): Promise<T>;
    /**
     * Sets (adds or updates) a record.
     * @param {string} storeName - Name of the store
     * @param {any} record - The record to store (must have a version field)
     * @returns {AsyncGenerator<{storeName: string, record: any, changeType: string}, void, unknown>}
     */
    set(storeName: string, record: any): AsyncGenerator<{
        storeName: string;
        record: any;
        changeType: string;
    }, void, unknown>;
    /**
     * Get a record by its ID
     * @param {string} storeName - Name of the store
     * @param {any} id - The record ID
     * @returns {Promise<any | undefined>} The decrypted record or undefined if not found
     */
    get(storeName: string, id: any): Promise<any | undefined>;
    /**
     * Delete a record by ID
     * @param {string} storeName - Name of the store
     * @param {any} id - The record ID to delete
     * @returns {AsyncGenerator<{storeName: string, recordId: any, changeType: string}, void, unknown>}
     */
    clear(storeName: string, id: any): AsyncGenerator<{
        storeName: string;
        recordId: any;
        changeType: string;
    }, void, unknown>;
    sync(): Promise<void>;
    isSyncing: boolean;
    pushChanges(): Promise<void>;
    pullUpdates(): Promise<void>;
    /**
     * (V6) Processes incoming remote updates, handling conflicts and encryption.
     * Can be called directly by real-time SyncStrategies (e.g., WebSocket).
     * @param {string} storeName - Name of the store
     * @param {any[]} remoteUpdates - Array of remote updates to process
     * @returns {Promise<void>}
     */
    processRemoteUpdates(storeName: string, remoteUpdates: any[]): Promise<void>;
    /**
     * Get the last sync timestamp for a store
     * @param {string} storeName - Name of the store
     * @returns {Promise<number>} The last sync timestamp (0 if never synced)
     */
    getLastSyncTime(storeName: string): Promise<number>;
    /**
     * Update the last sync timestamp for a store
     * @param {string} storeName - Name of the store
     * @param {number} timestamp - The timestamp to set
     * @returns {Promise<void>}
     */
    updateLastSyncTime(storeName: string, timestamp: number): Promise<void>;
}
type StoreConfig = {
    /**
     * - Name of the object store
     */
    name: string;
    /**
     * - Key path for the store
     */
    keyPath: string;
};
type DBConfig = {
    /**
     * - The version of the database (for migrations)
     */
    dbVersion?: number;
    /**
     * - Configuration for object stores
     */
    storeConfigs?: Array<StoreConfig>;
    /**
     * - Functions to run during version upgrades
     */
    migrations?: Record<number, (db: IDBDatabase, transaction: IDBTransaction) => void>;
};
type SyncStrategy$1 = {
    /**
     * - Initialize the sync strategy
     */
    init?: (dbService: OfflineDBService) => void;
    /**
     * - Push local changes to remote
     */
    pushChanges: (batch: Array<any>) => Promise<void>;
    /**
     * - Pull remote updates
     */
    pullUpdates?: (storeName: string, lastSyncTime: number) => Promise<Array<any>>;
    /**
     * - Connect to remote service
     */
    connect?: () => void;
};
type Dependencies = {
    /**
     * - Strategy for pushing/pulling data
     */
    syncStrategy: SyncStrategy$1;
    /**
     * - Function to handle sync conflicts
     */
    conflictResolver?: (localRecord: any, remoteRecord: any) => Promise<any>;
};

/**
 * (V6 Feature) Manages the lifecycle of cryptographic keys, focusing on key rotation.
 * This class helps coordinate the process of changing keys and re-encrypting data.
 */
declare class SecureKeyManager {
    /**
     * Generates a new key and salt from a user password.
     * @param {string} password - The password to derive the key from.
     * @returns {Promise<{key: CryptoKey, salt: Uint8Array}>} The derived key and salt.
     */
    generateKeyFromPassword(password: string): Promise<{
        key: CryptoKey;
        salt: Uint8Array;
    }>;
    /**
     * Coordinates key rotation. Derives a new key and executes a handler to re-encrypt existing data.
     * @param {CryptoKey} oldKey - The current encryption key.
     * @param {string} newPassword - The new password to derive the new key from.
     * @param {(oldKey: CryptoKey, newKey: CryptoKey) => Promise<void>} reencryptionHandler
     *    A function provided by the data service (e.g., OfflineDBService) that handles the data transformation.
     * @returns {Promise<{key: CryptoKey, salt: Uint8Array}>} The new key and salt.
     */
    rotateKey(oldKey: CryptoKey, newPassword: string, reencryptionHandler: (oldKey: CryptoKey, newKey: CryptoKey) => Promise<void>): Promise<{
        key: CryptoKey;
        salt: Uint8Array;
    }>;
}

type index$3_AdaptiveWorkerOptions = AdaptiveWorkerOptions;
type index$3_AdaptiveWorkerPool = AdaptiveWorkerPool;
declare const index$3_AdaptiveWorkerPool: typeof AdaptiveWorkerPool;
type index$3_DBConfig = DBConfig;
type index$3_Dependencies = Dependencies;
type index$3_GeneratorWorkerService = GeneratorWorkerService;
declare const index$3_GeneratorWorkerService: typeof GeneratorWorkerService;
type index$3_JobInfo = JobInfo;
type index$3_JobOptions = JobOptions;
type index$3_OfflineDBService = OfflineDBService;
declare const index$3_OfflineDBService: typeof OfflineDBService;
type index$3_SecureKeyManager = SecureKeyManager;
declare const index$3_SecureKeyManager: typeof SecureKeyManager;
type index$3_StoreConfig = StoreConfig;
declare const index$3_WorkerScript: typeof WorkerScript;
type index$3_WorkerServiceOptions = WorkerServiceOptions;
declare const index$3_base64ToBuffer: typeof base64ToBuffer;
declare const index$3_bufferToBase64: typeof bufferToBase64;
declare const index$3_decryptData: typeof decryptData;
declare const index$3_deriveKey: typeof deriveKey;
declare const index$3_encryptData: typeof encryptData;
declare const index$3_exportKey: typeof exportKey;
declare const index$3_generateSalt: typeof generateSalt;
declare const index$3_importKey: typeof importKey;
declare namespace index$3 {
  export { index$3_AdaptiveWorkerPool as AdaptiveWorkerPool, index$3_GeneratorWorkerService as GeneratorWorkerService, index$3_OfflineDBService as OfflineDBService, index$3_SecureKeyManager as SecureKeyManager, index$3_WorkerScript as WorkerScript, index$3_base64ToBuffer as base64ToBuffer, index$3_bufferToBase64 as bufferToBase64, index$3_decryptData as decryptData, index$3_deriveKey as deriveKey, index$3_encryptData as encryptData, index$3_exportKey as exportKey, index$3_generateSalt as generateSalt, index$3_importKey as importKey };
  export type { index$3_AdaptiveWorkerOptions as AdaptiveWorkerOptions, index$3_DBConfig as DBConfig, index$3_Dependencies as Dependencies, index$3_JobInfo as JobInfo, index$3_JobOptions as JobOptions, index$3_StoreConfig as StoreConfig, SyncStrategy$1 as SyncStrategy, index$3_WorkerServiceOptions as WorkerServiceOptions };
}

/**
 * Creates a finite state machine using a generator.
 * @param {Record<string, Record<string, string>>} transitions - An object defining the state transitions.
 *    Keys are state names, values are objects where keys are action types and values are the next state.
 * @param {string} initialState - The starting state.
 * @yields {string} The current state.
 * @returns {Generator<string, never, {type: string}>}
 */
declare function stateMachine(transitions: Record<string, Record<string, string>>, initialState: string): Generator<string, never, {
    type: string;
}>;
/**
 * Creates a reactive state management system using a Proxy and a generator.
 * (V6 Update: Enhanced to properly support multiple subscribers).
 * @param {object} initialState - The initial state object.
 * @returns {{state: Proxy, updates: Generator<object, void, object>, subscribe: (listener: Function) => Function}}
 */
declare function createReactiveState(initialState: object): {
    state: ProxyConstructor;
    updates: Generator<object, void, object>;
    subscribe: (listener: Function) => Function;
};

declare const index$2_createReactiveState: typeof createReactiveState;
declare const index$2_stateMachine: typeof stateMachine;
declare namespace index$2 {
  export {
    index$2_createReactiveState as createReactiveState,
    index$2_stateMachine as stateMachine,
  };
}

declare function timestampLWW(timestampField?: string): (localRecord: any, remoteRecord: any) => any;
declare function higherVersionWins(localRecord: any, remoteRecord: any): any;
declare function simpleMergeRemoteWins(localRecord: any, remoteRecord: any): any;
declare function manualResolver(localRecord: any, remoteRecord: any): Promise<any>;

/**
 * Polling strategy using the Fetch API (Standard HTTP).
 */
declare class PollingSyncStrategy extends SyncStrategy {
    /**
     * @param {object} options
     * @param {string} options.apiUrl - Base URL for the API endpoints.
     * @param {Record<string, string>} [options.headers] - Optional HTTP headers.
     */
    constructor(options: {
        apiUrl: string;
        headers?: Record<string, string>;
    });
    /** @type {string} */
    apiUrl: string;
    /** @type {Record<string, string>} */
    headers: Record<string, string>;
}
/**
 * WebSocket strategy for real-time synchronization.
 */
declare class WebSocketSyncStrategy extends SyncStrategy {
    /**
     * @param {object} options
     * @param {string} options.wsUrl - WebSocket server URL.
     */
    constructor(options: {
        wsUrl: string;
    });
    /** @type {string} */
    wsUrl: string;
    /** @type {WebSocket | null} */
    ws: WebSocket | null;
    /** @type {boolean} */
    isConnected: boolean;
    /**
     * Handle incoming WebSocket messages
     * @param {any} event - The message event
     */
    handleMessage(event: any): void;
}
/**
 * (V6 Feature) Defines synchronization strategies for OfflineDBService.
 */
/**
 * Base class/interface for synchronization strategies.
 */
declare class SyncStrategy {
    /** @type {any} */
    dbService: any;
    /**
     * Initialize the strategy with a database service
     * @param {any} dbService - The database service instance
     */
    init(dbService: any): void;
    /**
     * Push changes to the remote server
     * @param {any} batch - The batch of changes to push
     * @returns {Promise<void>}
     */
    pushChanges(batch: any): Promise<void>;
    /**
     * Pull updates from the remote server
     * @param {any} storeName - The name of the store to sync
     * @param {any} lastSyncTime - The timestamp of the last sync
     * @returns {Promise<void>}
     */
    pullUpdates(storeName: any, lastSyncTime: any): Promise<void>;
    /**
     * Connect to the remote service
     */
    connect(): void;
    /**
     * Disconnect from the remote service
     */
    disconnect(): void;
}

type index$1_PollingSyncStrategy = PollingSyncStrategy;
declare const index$1_PollingSyncStrategy: typeof PollingSyncStrategy;
type index$1_WebSocketSyncStrategy = WebSocketSyncStrategy;
declare const index$1_WebSocketSyncStrategy: typeof WebSocketSyncStrategy;
declare const index$1_higherVersionWins: typeof higherVersionWins;
declare const index$1_manualResolver: typeof manualResolver;
declare const index$1_simpleMergeRemoteWins: typeof simpleMergeRemoteWins;
declare const index$1_timestampLWW: typeof timestampLWW;
declare namespace index$1 {
  export {
    index$1_PollingSyncStrategy as PollingSyncStrategy,
    index$1_WebSocketSyncStrategy as WebSocketSyncStrategy,
    index$1_higherVersionWins as higherVersionWins,
    index$1_manualResolver as manualResolver,
    index$1_simpleMergeRemoteWins as simpleMergeRemoteWins,
    index$1_timestampLWW as timestampLWW,
  };
}

/**
 * Common async utilities for consistent promise handling and timing operations
 */
/**
 * Creates a Promise that resolves after a specified delay
 * @param {number} ms - Delay in milliseconds
 * @returns {Promise<void>} Promise that resolves after the delay
 */
declare function delay(ms: number): Promise<void>;
/**
 * Creates a Promise that yields control back to the event loop
 * @returns {Promise<void>} Promise that resolves on next tick
 */
declare function nextTick(): Promise<void>;
/**
 * Wraps a Promise with a timeout, rejecting if it takes too long
 * @param {Promise<any>} promise - The promise to wrap
 * @param {number} timeoutMs - Timeout in milliseconds
 * @param {string} [timeoutMessage] - Custom timeout error message
 * @returns {Promise<any>} Promise that resolves/rejects based on the original promise or timeout
 */
declare function withTimeout(promise: Promise<any>, timeoutMs: number, timeoutMessage?: string): Promise<any>;
/**
 * Executes promises with a timeout and provides information about which completed
 * @param {Promise<any>[]} promises - Array of promises to race
 * @param {number} [timeoutMs] - Optional timeout in milliseconds
 * @returns {Promise<{result?: any, error?: any, index: number, isTimeout: boolean}>} Information about the winning promise
 */
declare function raceWithInfo(promises: Promise<any>[], timeoutMs?: number): Promise<{
    result?: any;
    error?: any;
    index: number;
    isTimeout: boolean;
}>;
/**
 * Executes an array of async functions with controlled concurrency
 * @param {Function[]} asyncFunctions - Array of async functions to execute
 * @param {number} [concurrency=3] - Maximum number of concurrent executions
 * @returns {Promise<any[]>} Array of results in the same order as input functions
 */
declare function executeWithConcurrency(asyncFunctions: Function[], concurrency?: number): Promise<any[]>;
/**
 * Wraps a generator function to automatically yield control periodically
 * @param {GeneratorFunction} generatorFn - The generator function to wrap
 * @param {number} [yieldInterval=1000] - How often to yield control (in iterations)
 * @returns {AsyncGenerator<any, any, unknown>} Async generator that yields control periodically
 */
declare function withPeriodicYield(generatorFn: GeneratorFunction, yieldInterval?: number): AsyncGenerator<any, any, unknown>;
/**
 * Converts a callback-style function to return a Promise
 * @param {Function} callbackFn - Function that takes a callback as its last parameter
 * @returns {Function} Function that returns a Promise instead of using callbacks
 */
declare function promisify(callbackFn: Function): Function;
/**
 * Creates a debounced version of an async function
 * @param {Function} asyncFn - The async function to debounce
 * @param {number} delayMs - Debounce delay in milliseconds
 * @returns {Function} Debounced function
 */
declare function debounceAsync(asyncFn: Function, delayMs: number): Function;
/**
 * Creates a throttled version of an async function
 * @param {Function} asyncFn - The async function to throttle
 * @param {number} intervalMs - Throttle interval in milliseconds
 * @returns {Function} Throttled function
 */
declare function throttleAsync(asyncFn: Function, intervalMs: number): Function;

/**
 * Error handling utilities for consistent error management across the library
 */
/**
 * Creates a standardized error with additional context
 * @param {string} message - The error message
 * @param {Record<string, any>} [context] - Additional context for debugging
 * @param {ErrorConstructor} [ErrorType] - The error constructor to use (default: Error)
 * @returns {Error} The created error
 */
declare function createError(message: string, context?: Record<string, any>, ErrorType?: ErrorConstructor): Error;
/**
 * Logs an error with consistent formatting and context
 * @param {string} component - The component/module where the error occurred
 * @param {Error|string} error - The error to log
 * @param {object} context - Additional context for debugging
 */
declare function logError(component: string, error: Error | string, context?: object): void;
/**
 * Wraps an async function to provide consistent error handling
 * @param {Function} fn - The async function to wrap
 * @param {string} component - The component name for logging
 * @param {object} options - Error handling options
 * @param {Function} [options.onError] - Custom error handler
 * @param {boolean} [options.rethrow=true] - Whether to rethrow the error after handling
 * @returns {Function} The wrapped function
 */
declare function withErrorHandling(fn: Function, component: string, options?: {
    onError?: Function;
    rethrow?: boolean;
}): Function;
/**
 * Safely extracts an error message from various error types
 * @param {any} error - The error to extract message from
 * @returns {string} The error message
 */
declare function getErrorMessage(error: any): string;
/**
 * Checks if an error is of a specific type or has specific properties
 * @param {any} error - The error to check
 * @param {object} criteria - The criteria to match
 * @param {Function} [criteria.type] - The error constructor to check against
 * @param {string} [criteria.name] - The error name to check
 * @param {string} [criteria.message] - Partial message to search for
 * @returns {boolean} Whether the error matches the criteria
 */
declare function isErrorType(error: any, criteria: {
    type?: Function;
    name?: string;
    message?: string;
}): boolean;
/**
 * Retries an async operation with exponential backoff
 * @param {Function} operation - The async operation to retry
 * @param {object} options - Retry options
 * @param {number} [options.maxRetries=3] - Maximum number of retries
 * @param {number} [options.baseDelay=1000] - Base delay in ms
 * @param {number} [options.maxDelay=10000] - Maximum delay in ms
 * @param {Function} [options.shouldRetry] - Function to determine if error should trigger retry
 * @returns {Promise<any>} The result of the operation
 */
declare function retryWithBackoff(operation: Function, options?: {
    maxRetries?: number;
    baseDelay?: number;
    maxDelay?: number;
    shouldRetry?: Function;
}): Promise<any>;
/**
 * Common error types used throughout the library
 */
declare class ValidationError extends Error {
    /**
     * @param {string} message - The error message.
     * @param {string | null} [field] - The field that failed validation.
     */
    constructor(message: string, field?: string | null);
    field: string;
}
/**
 * Configuration Error function class
 */
declare class ConfigurationError extends Error {
    /**
     * @param {string} message - The error message.
     * @param {any} [config] - The configuration that caused the error.
     */
    constructor(message: string, config?: any);
    config: any;
}
/**
 * Network Error function class
 */
declare class NetworkError extends Error {
    /**
     * @param {string} message - The error message.
     * @param {number | null} [status] - The HTTP status code.
     * @param {string | null} [url] - The URL that caused the error.
     */
    constructor(message: string, status?: number | null, url?: string | null);
    status: number;
    url: string;
}
/**
 * Timeout Error function class
 */
declare class TimeoutError extends Error {
    /**
     * @param {string} message - The error message.
     * @param {number | null} [timeout] - The timeout value that was exceeded.
     */
    constructor(message: string, timeout?: number | null);
    timeout: number;
}

/**
 * Provides tools for measuring and recording performance metrics.
 */
declare class PerformanceMonitor extends Emitter {
    metrics: Map<any, any>;
    timer: Performance | DateConstructor;
    /**
     * Starts a timer for a specific label.
     * @param {string} label - The metric label.
     * @returns {{ end: (status?: string) => number }} An object with an `end` function to stop the timer.
     */
    time(label: string): {
        end: (status?: string) => number;
    };
    /**
     * Measures the execution time of an asynchronous operation.
     * @template T
     * @param {string} label - The metric label.
     * @param {() => Promise<T>} operation - The operation to measure.
     * @returns {Promise<T>} The result of the operation.
     */
    measure<T>(label: string, operation: () => Promise<T>): Promise<T>;
    /**
     * Records a metric data point.
     * @param {string} label - The metric label.
     * @param {number} duration - The duration in milliseconds.
     * @param {string} [status] - The status of the operation.
     */
    recordMetric(label: string, duration: number, status?: string): void;
    /**
     * Generates a summary report of all recorded metrics.
     * @returns {Record<string, any>} The performance report.
     */
    report(): Record<string, any>;
    /**
     * Clears all recorded metrics.
     */
    clear(): void;
}
declare const globalPerformanceMonitor: PerformanceMonitor;

/**
 * Validation utilities for common parameter checking patterns
 */
/**
 * Validates that a value is an object and not null
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {object} The validated object
 * @throws {TypeError} If the value is not a valid object
 */
declare function validateObject(value: any, paramName?: string): object;
/**
 * Validates that a value is a string
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {string} The validated string
 * @throws {TypeError} If the value is not a string
 */
declare function validateString(value: any, paramName?: string): string;
/**
 * Validates that a value is a function
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {Function} The validated function
 * @throws {TypeError} If the value is not a function
 */
declare function validateFunction(value: any, paramName?: string): Function;
/**
 * Validates that a value is a number and optionally within a range
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @param {object} options - Validation options
 * @param {number} [options.min] - Minimum allowed value
 * @param {number} [options.max] - Maximum allowed value
 * @param {boolean} [options.integer=false] - Whether the number must be an integer
 * @returns {number} The validated number
 * @throws {TypeError|RangeError} If validation fails
 */
declare function validateNumber(value: any, paramName?: string, options?: {
    min?: number;
    max?: number;
    integer?: boolean;
}): number;
/**
 * Validates that a value is not null or undefined
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {any} The validated value
 * @throws {TypeError} If the value is null or undefined
 */
declare function validateRequired(value: any, paramName?: string): any;
/**
 * Validates that a value is an instance of a specific class/constructor
 * @param {any} value - The value to validate
 * @param {Function} expectedType - The expected constructor/class
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {any} The validated value
 * @throws {TypeError} If the value is not an instance of the expected type
 */
declare function validateInstanceOf(value: any, expectedType: Function, paramName?: string): any;
/**
 * Validates that a number is greater than zero
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {number} The validated number
 * @throws {TypeError|RangeError} If validation fails
 */
declare function validatePositiveNumber(value: any, paramName?: string): number;
/**
 * Validates that a string is not empty
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {string} The validated string
 * @throws {TypeError|RangeError} If validation fails
 */
declare function validateNonEmptyString(value: any, paramName?: string): string;
/**
 * Validates that a value is an array and optionally validates its elements
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @param {object} options - Validation options
 * @param {number} [options.minLength] - Minimum array length
 * @param {number} [options.maxLength] - Maximum array length
 * @param {Function} [options.elementValidator] - Function to validate each element
 * @returns {any[]} The validated array
 * @throws {TypeError|RangeError} If validation fails
 */
declare function validateArray(value: any, paramName?: string, options?: {
    minLength?: number;
    maxLength?: number;
    elementValidator?: Function;
}): any[];

type index_ConfigurationError = ConfigurationError;
declare const index_ConfigurationError: typeof ConfigurationError;
type index_Emitter = Emitter;
declare const index_Emitter: typeof Emitter;
type index_EventBus = EventBus;
declare const index_EventBus: typeof EventBus;
type index_NetworkError = NetworkError;
declare const index_NetworkError: typeof NetworkError;
type index_PerformanceMonitor = PerformanceMonitor;
declare const index_PerformanceMonitor: typeof PerformanceMonitor;
type index_TimeoutError = TimeoutError;
declare const index_TimeoutError: typeof TimeoutError;
type index_ValidationError = ValidationError;
declare const index_ValidationError: typeof ValidationError;
declare const index_createError: typeof createError;
declare const index_debounceAsync: typeof debounceAsync;
declare const index_delay: typeof delay;
declare const index_executeWithConcurrency: typeof executeWithConcurrency;
declare const index_getErrorMessage: typeof getErrorMessage;
declare const index_globalPerformanceMonitor: typeof globalPerformanceMonitor;
declare const index_isErrorType: typeof isErrorType;
declare const index_logError: typeof logError;
declare const index_nextTick: typeof nextTick;
declare const index_promisify: typeof promisify;
declare const index_raceWithInfo: typeof raceWithInfo;
declare const index_retryWithBackoff: typeof retryWithBackoff;
declare const index_throttleAsync: typeof throttleAsync;
declare const index_tryAsync: typeof tryAsync;
declare const index_validateArray: typeof validateArray;
declare const index_validateFunction: typeof validateFunction;
declare const index_validateInstanceOf: typeof validateInstanceOf;
declare const index_validateNonEmptyString: typeof validateNonEmptyString;
declare const index_validateNumber: typeof validateNumber;
declare const index_validateObject: typeof validateObject;
declare const index_validatePositiveNumber: typeof validatePositiveNumber;
declare const index_validateRequired: typeof validateRequired;
declare const index_validateString: typeof validateString;
declare const index_withErrorHandling: typeof withErrorHandling;
declare const index_withPeriodicYield: typeof withPeriodicYield;
declare const index_withTimeout: typeof withTimeout;
declare namespace index {
  export {
    index_ConfigurationError as ConfigurationError,
    index_Emitter as Emitter,
    index_EventBus as EventBus,
    index_NetworkError as NetworkError,
    index_PerformanceMonitor as PerformanceMonitor,
    index_TimeoutError as TimeoutError,
    index_ValidationError as ValidationError,
    index_createError as createError,
    index_debounceAsync as debounceAsync,
    index_delay as delay,
    index_executeWithConcurrency as executeWithConcurrency,
    index_getErrorMessage as getErrorMessage,
    index_globalPerformanceMonitor as globalPerformanceMonitor,
    index_isErrorType as isErrorType,
    index_logError as logError,
    index_nextTick as nextTick,
    index_promisify as promisify,
    index_raceWithInfo as raceWithInfo,
    index_retryWithBackoff as retryWithBackoff,
    index_throttleAsync as throttleAsync,
    index_tryAsync as tryAsync,
    index_validateArray as validateArray,
    index_validateFunction as validateFunction,
    index_validateInstanceOf as validateInstanceOf,
    index_validateNonEmptyString as validateNonEmptyString,
    index_validateNumber as validateNumber,
    index_validateObject as validateObject,
    index_validatePositiveNumber as validatePositiveNumber,
    index_validateRequired as validateRequired,
    index_validateString as validateString,
    index_withErrorHandling as withErrorHandling,
    index_withPeriodicYield as withPeriodicYield,
    index_withTimeout as withTimeout,
  };
}

export { index$c as async, index$b as core, index$a as data, index$9 as dom, index$8 as forms, index$7 as i18n, index$6 as platform, index$5 as reactive, index$4 as resilience, index$3 as services, index$2 as state, index$1 as sync, index as utils };
