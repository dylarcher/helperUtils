import { E as Emitter } from './core.js';
import { A as AsyncQueue } from './async.js';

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
    syncStrategy: SyncStrategy;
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
type SyncStrategy = {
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
    syncStrategy: SyncStrategy;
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

type index_AdaptiveWorkerOptions = AdaptiveWorkerOptions;
type index_AdaptiveWorkerPool = AdaptiveWorkerPool;
declare const index_AdaptiveWorkerPool: typeof AdaptiveWorkerPool;
type index_DBConfig = DBConfig;
type index_Dependencies = Dependencies;
type index_GeneratorWorkerService = GeneratorWorkerService;
declare const index_GeneratorWorkerService: typeof GeneratorWorkerService;
type index_JobInfo = JobInfo;
type index_JobOptions = JobOptions;
type index_OfflineDBService = OfflineDBService;
declare const index_OfflineDBService: typeof OfflineDBService;
type index_SecureKeyManager = SecureKeyManager;
declare const index_SecureKeyManager: typeof SecureKeyManager;
type index_StoreConfig = StoreConfig;
type index_SyncStrategy = SyncStrategy;
declare const index_WorkerScript: typeof WorkerScript;
type index_WorkerServiceOptions = WorkerServiceOptions;
declare const index_base64ToBuffer: typeof base64ToBuffer;
declare const index_bufferToBase64: typeof bufferToBase64;
declare const index_decryptData: typeof decryptData;
declare const index_deriveKey: typeof deriveKey;
declare const index_encryptData: typeof encryptData;
declare const index_exportKey: typeof exportKey;
declare const index_generateSalt: typeof generateSalt;
declare const index_importKey: typeof importKey;
declare namespace index {
  export { index_AdaptiveWorkerPool as AdaptiveWorkerPool, index_GeneratorWorkerService as GeneratorWorkerService, index_OfflineDBService as OfflineDBService, index_SecureKeyManager as SecureKeyManager, index_WorkerScript as WorkerScript, index_base64ToBuffer as base64ToBuffer, index_bufferToBase64 as bufferToBase64, index_decryptData as decryptData, index_deriveKey as deriveKey, index_encryptData as encryptData, index_exportKey as exportKey, index_generateSalt as generateSalt, index_importKey as importKey };
  export type { index_AdaptiveWorkerOptions as AdaptiveWorkerOptions, index_DBConfig as DBConfig, index_Dependencies as Dependencies, index_JobInfo as JobInfo, index_JobOptions as JobOptions, index_StoreConfig as StoreConfig, index_SyncStrategy as SyncStrategy, index_WorkerServiceOptions as WorkerServiceOptions };
}

export { index as i };
