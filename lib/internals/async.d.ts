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
declare function debounceAsync<T>(iterable: AsyncIterable<T> | Iterable<T>, ms: number): AsyncGenerator<T, void, unknown>;
/**
 * Throttles an async iterable, yielding a value at most once every specified interval.
 * (Rate limiting).
 * @template T
 * @param {AsyncIterable<T>|Iterable<T>} iterable
 * @param {number} ms
 * @returns {AsyncGenerator<T, void, unknown>}
 */
declare function throttleAsync<T>(iterable: AsyncIterable<T> | Iterable<T>, ms: number): AsyncGenerator<T, void, unknown>;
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
declare function delay(ms: number): Promise<void>;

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

type index_AsyncQueue = AsyncQueue;
declare const index_AsyncQueue: typeof AsyncQueue;
declare const index_createBufferedChannel: typeof createBufferedChannel;
declare const index_createChannel: typeof createChannel;
declare const index_debounceAsync: typeof debounceAsync;
declare const index_delay: typeof delay;
declare const index_fetchPaginatedData: typeof fetchPaginatedData;
declare const index_filterAsync: typeof filterAsync;
declare const index_filterAsyncGenerator: typeof filterAsyncGenerator;
declare const index_flatMapAsync: typeof flatMapAsync;
declare const index_go: typeof go;
declare const index_mapAsync: typeof mapAsync;
declare const index_mapAsyncGenerator: typeof mapAsyncGenerator;
declare const index_parallelLimit: typeof parallelLimit;
declare const index_pool: typeof pool;
declare const index_reduceAsync: typeof reduceAsync;
declare const index_retry: typeof retry;
declare const index_select: typeof select;
declare const index_takeAsync: typeof takeAsync;
declare const index_throttleAsync: typeof throttleAsync;
declare namespace index {
  export {
    index_AsyncQueue as AsyncQueue,
    index_createBufferedChannel as createBufferedChannel,
    index_createChannel as createChannel,
    index_debounceAsync as debounceAsync,
    index_delay as delay,
    index_fetchPaginatedData as fetchPaginatedData,
    index_filterAsync as filterAsync,
    index_filterAsyncGenerator as filterAsyncGenerator,
    index_flatMapAsync as flatMapAsync,
    index_go as go,
    index_mapAsync as mapAsync,
    index_mapAsyncGenerator as mapAsyncGenerator,
    index_parallelLimit as parallelLimit,
    index_pool as pool,
    index_reduceAsync as reduceAsync,
    index_retry as retry,
    index_select as select,
    index_takeAsync as takeAsync,
    index_throttleAsync as throttleAsync,
  };
}

export { AsyncQueue as A, index as i };
