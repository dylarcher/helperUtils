export { i as async } from './async.js';
import { E as Emitter, a as EventBus, t as tryAsync } from './core.js';
export { i as core } from './core.js';
export { i as dom, a as forms, b as i18n } from './ui.js';
export { i as services } from './services.js';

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

type index$6_MappedTokenNode = MappedTokenNode;
declare const index$6_MappedTokenNode: typeof MappedTokenNode;
type index$6_TokenMapper = TokenMapper;
declare const index$6_TokenMapper: typeof TokenMapper;
declare const index$6_tokenize: typeof tokenize;
declare namespace index$6 {
  export {
    index$6_MappedTokenNode as MappedTokenNode,
    index$6_TokenMapper as TokenMapper,
    index$6_tokenize as tokenize,
  };
}

declare function createNodeWorker(scriptPath: string, options?: object): Promise<Worker | null>;

declare const index$5_createNodeWorker: typeof createNodeWorker;
declare namespace index$5 {
  export {
    index$5_createNodeWorker as createNodeWorker,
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

type index$4_Observable<T> = Observable<T>;
declare const index$4_Observable: typeof Observable;
type index$4_Observer<T> = Observer<T>;
type index$4_Subscription = Subscription;
declare const index$4_filter: typeof filter;
declare const index$4_map: typeof map;
declare const index$4_take: typeof take;
declare namespace index$4 {
  export { index$4_Observable as Observable, index$4_filter as filter, index$4_map as map, index$4_take as take };
  export type { index$4_Observer as Observer, index$4_Subscription as Subscription };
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

type index$3_CircuitBreaker = CircuitBreaker;
declare const index$3_CircuitBreaker: typeof CircuitBreaker;
declare namespace index$3 {
  export {
    index$3_CircuitBreaker as CircuitBreaker,
  };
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
declare const index_Emitter: typeof Emitter;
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

export { index$6 as data, index$5 as platform, index$4 as reactive, index$3 as resilience, index$2 as state, index$1 as sync, index as utils };
