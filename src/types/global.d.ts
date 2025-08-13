// types/index.d.ts

// --- Core Types & Helpers ---
export type Predicate<T> = (item: T) => boolean;
export type AsyncPredicate<T> = (item: T) => Promise<boolean>;
export type Transformer<T, U> = (item: T) => U;
export type AsyncTransformer<T, U> = (item: T) => Promise<U>;
export type Action = { type: string; payload?: any };

export function tryAsync<T>(fn: () => T | Promise<T>): Promise<T>;

export declare class Emitter {
  on(eventName: string, callback: (payload: any) => void): void;
  off(eventName: string, callback: (payload: any) => void): void;
  emit(eventName: string, payload: any): void;
}

export declare class EventBus {
  on(target: object, eventName: string, callback: (payload: any) => void): void;
  off(target: object, eventName: string, callback: (payload: any) => void): void;
  emit(target: object, eventName: string, payload: any): void;
}

// --- Core: Cache ---
export declare class LRUCache<K, V> {
  constructor(maxSize?: number, ttl?: number);
  get(key: K): V | undefined;
  set(key: K, value: V): void;
  has(key: K): boolean;
  clear(): void;
  memoize<T extends (...args: any[]) => any>(fn: T, keyGenerator?: (...args: Parameters<T>) => K): T;
}

// --- Core: PluginManager ---
export declare class PluginManager extends Emitter {
  register(name: string, plugin: object): void;
  addHook(hookName: string, handler: Function): void;
  executeHook(hookName: string, context: any): Promise<any>;
  getPlugin(name: string): object | undefined;
}

// --- Core: Feature Detection ---
export const Platform: {
  isBrowser: boolean;
  isNode: boolean;
  isWorkerContext: boolean;
  getEnvironment: () => 'browser' | 'node' | 'worker' | 'unknown';
};

export const features: {
  isWorkerSupported: () => boolean;
  isIndexedDBSupported: () => boolean;
  isCryptoSupported: () => boolean;
  isMutationObserverSupported: () => boolean;
  isRAFSupported: () => boolean;
  webStreams: () => boolean;
  broadcastChannel: () => boolean;
  sharedArrayBuffer: () => boolean;
  isTrustedTypesSupported: () => boolean;
  isWorkerThreadsSupported: () => Promise<boolean>;
};

export function checkSupport(featureName: keyof typeof features, throwIfUnsupported?: boolean): boolean;

// --- Core: IteratorTools ---
export declare namespace IteratorTools {
  function map<T, U>(iterable: Iterable<T>, transformFn: Transformer<T, U>): Generator<U, void, void>;
  function filter<T>(iterable: Iterable<T>, predicateFn: Predicate<T>): Generator<T, void, void>;
  function take<T>(iterable: Iterable<T>, count: number): Generator<T, void, void>;
  function flatten<T>(iterable: Iterable<Iterable<T>>): Generator<T, void, void>;
  function flatMap<T, U>(iterable: Iterable<T>, mapFn: Transformer<T, Iterable<U>>): Generator<U, void, void>;
  function infiniteSequence<T>(startValue: T, iterateFn: (current: T) => T): Generator<T, void, void>;
  function chunk<T>(iterable: Iterable<T>, size: number): Generator<T[], void, void>;
}

// --- Async: AsyncTools ---
export declare namespace AsyncTools {
  function mapAsync<T, U>(iterable: AsyncIterable<T>, transformFn: AsyncTransformer<T, U>): AsyncGenerator<U, void, void>;
  function filterAsync<T>(iterable: AsyncIterable<T>, predicateFn: AsyncPredicate<T>): AsyncGenerator<T, void, void>;
  function takeAsync<T>(iterable: AsyncIterable<T>, count: number): AsyncGenerator<T, void, void>;
  function flatMapAsync<T, U>(iterable: AsyncIterable<T>, mapFn: AsyncTransformer<T, AsyncIterable<U> | Iterable<U>>): AsyncGenerator<U, void, void>;
  function debounceAsync<T>(iterable: AsyncIterable<T>, ms: number): AsyncGenerator<T, void, void>;
  function throttleAsync<T>(iterable: AsyncIterable<T>, ms: number): AsyncGenerator<T, void, void>;
  function fetchPaginatedData<T>(initialUrl: string, options: RequestInit, getNextUrlFn: (response: Response, data: T) => string | null): AsyncGenerator<T, void, void>;
}

// --- Async: Concurrency ---
export function pool<T>(tasks: Iterable<() => Promise<T>>, limit: number): AsyncGenerator<T, void, void>;

export declare class AsyncQueue<T> {
  add<U>(task: () => Promise<U>): Promise<U>;
  enqueueValue(value: T): void;
  close(): void;
  [Symbol.asyncIterator](): AsyncIterator<T>;
}

// --- Async: CSP ---
export interface Channel<T> {
  put(value: T): void;
  close(): void;
  iterate(): AsyncGenerator<T, void, void>;
  [Symbol.asyncIterator](): AsyncIterator<T>;
}

export function createChannel<T>(): Channel<T>;

// --- State Management ---
export declare namespace StateManagement {
  function stateMachine(transitions: Record<string, Record<string, string>>, initialState: string): Generator<string, void, Action>;

  interface ReactiveState<T extends object> {
    state: T;
    updates: Generator<T, void, T>;
    subscribe: (listener: (state: T) => void) => () => void;
  }

  function createReactiveState<T extends object>(initialState: T): ReactiveState<T>;
}

// --- Forms ---
export interface FormConfig<T> {
  initialValues: T;
  validate?: (values: T) => Record<string, string> | Promise<Record<string, string>>;
  onSubmit?: (values: T) => Promise<any>;
}

export declare class FormManager<T extends object> extends Emitter {
  state: {
    values: T;
    errors: Record<string, string>;
    touched: Record<string, boolean>;
    isDirty: boolean;
    isValid: boolean;
    isSubmitting: boolean;
    submitCount: number;
  };
  subscribe: (listener: (state: any) => void) => () => void;
  constructor(config: FormConfig<T>);
  setField(name: keyof T, value: any): void;
  touchField(name: keyof T): void;
  validate(): Promise<boolean>;
  submit(): Promise<void>;
  reset(): void;
}

export function createForm<T extends object>(config: FormConfig<T>): FormManager<T>;

// --- Data Processing ---
export interface Token {
  type: string;
  value: string;
  position: number;
}

export function tokenize(input: string, rules: Map<string, RegExp>): Generator<Token, void, void>;

export declare class MappedTokenNode<T = Token> {
  token: T;
  parent: MappedTokenNode<T> | null;
  children: MappedTokenNode<T>[];
  externalAssociations: Map<string, any[]>;
  setParent(newParent: MappedTokenNode<T> | null): void;
  ancestors(): IterableIterator<MappedTokenNode<T>>;
  descendants(): IterableIterator<MappedTokenNode<T>>;
  addExternalAssociation(layerName: string, data: any): void;
}

export declare class TokenMapper {
  map<T>(tokenStream: Iterable<T> | AsyncIterable<T>, associationFunctions: Array<(node: MappedTokenNode<T>, context: object) => void>): AsyncGenerator<MappedTokenNode<T>, void, void>;
  streamingMap<T>(tokenStream: Iterable<T> | AsyncIterable<T>, associationFunctions: Array<(node: MappedTokenNode<T>, context: object) => void>, options?: { yieldInterval?: number }): AsyncGenerator<MappedTokenNode<T>, void, void>;
  static createHierarchyBuilder(startMarkerType: string, endMarkerType: string): (node: MappedTokenNode, context: object) => void;
  static createExternalLinker(layerName: string, metadataMap: Map<string, any>, lookupKeyProperty?: string): (node: MappedTokenNode, context: object) => void;
}

// --- DOM Utils ---
export declare namespace DOMUtils {
  function observeMutations(targetElement: Element, options?: MutationObserverInit): AsyncGenerator<MutationRecord[], void, void>;
  function animate(duration: number): AsyncGenerator<number, void, void>;
}

// --- I18n ---
export interface I18nOptions {
  defaultLanguage?: string;
  loader: (lang: string) => Promise<object>;
}

export declare class I18nService extends Emitter {
  constructor(options: I18nOptions);
  loadLanguage(lang: string): Promise<void>;
  setLanguage(lang: string): void;
  translate(key: string, interpolations?: Record<string, any>): string;
}

// --- Reactive: Observable ---
export interface Observer<T> {
  next(value: T): void;
  error(error: any): void;
  complete(): void;
}

export interface Subscription {
  unsubscribe(): void;
}

export declare class Observable<T> {
  constructor(subscribeFn: (observer: Observer<T>) => (() => void) | void);
  subscribe(observerOrNext: Partial<Observer<T>> | ((value: T) => void), error?: (error: any) => void, complete?: () => void): Subscription;
  pipe<U>(...operators: Array<(source: Observable<T>) => Observable<U>>): Observable<U>;
  static fromIterator<T>(iterator: Iterable<T> | AsyncIterable<T>): Observable<T>;
  static fromEvent(target: EventTarget, eventName: string): Observable<Event>;
}

export function map<T, U>(transformFn: Transformer<T, U>): (source: Observable<T>) => Observable<U>;
export function filter<T>(predicateFn: Predicate<T>): (source: Observable<T>) => Observable<T>;

// --- Resilience: CircuitBreaker ---
export declare class CircuitBreaker extends Emitter {
  constructor(options?: { failureThreshold?: number, resetTimeout?: number, successThreshold?: number });
  execute<T>(operation: () => Promise<T>): Promise<T>;
}

// --- Utils: PerformanceMonitor ---
export declare class PerformanceMonitor extends Emitter {
  time(label: string): { end: (status?: string) => number };
  measure<T>(label: string, operation: () => Promise<T>): Promise<T>;
  recordMetric(label: string, duration: number, status?: string): void;
  report(): Record<string, object>;
  clear(): void;
}

export const globalPerformanceMonitor: PerformanceMonitor;

// --- Platform: NodeAdapter ---
export function createNodeWorker(scriptPath: string, options?: object): Promise<any | null>;

// --- Services: CryptoUtils ---
export declare namespace CryptoUtils {
  function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey>;
  function generateSalt(): Uint8Array;
  function encryptData(key: CryptoKey, data: any): Promise<{ iv: Uint8Array, ciphertext: ArrayBuffer }>;
  function decryptData(key: CryptoKey, iv: Uint8Array, ciphertext: ArrayBuffer): Promise<any>;
  function bufferToBase64(buffer: ArrayBuffer): string;
  function base64ToBuffer(base64: string): ArrayBuffer;
}

// --- Services: SecureKeyManager ---
export declare class SecureKeyManager {
  generateKeyFromPassword(password: string): Promise<{ key: CryptoKey, salt: Uint8Array }>;
  rotateKey(oldKey: CryptoKey, newPassword: string, reencryptionHandler: (oldKey: CryptoKey, newKey: CryptoKey) => Promise<void>): Promise<{ key: CryptoKey, salt: Uint8Array }>;
}

// --- Services: GeneratorWorkerService ---
export declare class GeneratorWorkerService extends Emitter {
  constructor(workerScriptUrl: string, options?: { poolSize?: number, cspPolicyName?: string });
  registerTask(taskName: string): void;
  submitJob(taskName: string, context: any, options?: { priority?: number, chunkSize?: number, signal?: AbortSignal, onProgress?: (progress: any) => void }): Promise<any>;
  abortJob(jobId: string, reason?: string): void;
}

export declare class AdaptiveWorkerPool extends GeneratorWorkerService {
  constructor(workerScriptUrl: string, options?: object);
  autoScale(): void;
  shutdown(): void;
}

export const WorkerScript: string;

// --- Services: OfflineDBService & Sync ---
export interface SyncStrategy {
  init(dbService: OfflineDBService): void;
  pushChanges(batch: any[]): Promise<void>;
  pullUpdates?(storeName: string, lastSyncTime: number): Promise<any[]>;
  connect?(): void;
  disconnect?(): void;
}

export declare class PollingSyncStrategy implements SyncStrategy {
  constructor(options: { apiUrl: string, headers?: object });
  init(dbService: OfflineDBService): void;
  pushChanges(batch: any[]): Promise<void>;
  pullUpdates(storeName: string, lastSyncTime: number): Promise<any[]>;
}

export declare class WebSocketSyncStrategy implements SyncStrategy {
  constructor(options: { wsUrl: string });
  init(dbService: OfflineDBService): void;
  connect(): void;
  pushChanges(batch: any[]): Promise<void>;
  pullUpdates(storeName: string, lastSyncTime: number): Promise<any[]>;
  disconnect(): void;
}

export declare namespace ConflictResolvers {
  function timestampLWW(timestampField?: string): (localRecord: any, remoteRecord: any) => any;
  function higherVersionWins(localRecord: any, remoteRecord: any): any;
  function simpleMergeRemoteWins(localRecord: any, remoteRecord: any): any;
  function manualResolver(localRecord: any, remoteRecord: any): Promise<any>;
}

export declare class OfflineDBService extends Emitter {
  constructor(dbName: string, config: { dbVersion: number, storeConfigs: any[], migrations?: Record<number, Function> }, dependencies: { syncStrategy?: SyncStrategy, conflictResolver?: Function }, encryptionKey?: CryptoKey);
  set(storeName: string, record: any): AsyncGenerator<any, void, void>;
  get(storeName: string, id: any): Promise<any>;
  clear(storeName: string, id: any): AsyncGenerator<any, void, void>;
  sync(): Promise<void>;
  processRemoteUpdates(storeName: string, remoteUpdates: any[]): Promise<void>;
}
