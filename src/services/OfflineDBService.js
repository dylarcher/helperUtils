import { features, Platform } from "../core/featureDetection.js";
import { higherVersionWins } from "../sync/resolvers.js";
import { logError } from "../utils/errors.js";
import { Emitter, tryAsync } from "../utils/events.js";
import * as CryptoUtils from "./cryptoUtils.js";

const PENDING_STORE = "_pending_changes";
const SYNC_STATUS_STORE = "_sync_status";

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
export class OfflineDBService extends Emitter {
  /**
   * @param {string} dbName - Name of the database.
   * @param {DBConfig} config - Configuration object.
   * @param {Dependencies} dependencies - Injected dependencies.
   * @param {CryptoKey|null} [encryptionKey=null] - Optional key for client-side encryption.
   */
  constructor(dbName, config, dependencies, encryptionKey = null) {
    super();
    this.dbName = dbName;
    this.dbVersion = config.dbVersion || 1;
    this.storeConfigs = config.storeConfigs || [];
    this.migrations = config.migrations || {};
    this.db = null;

    this.syncStrategy = dependencies.syncStrategy;
    this.conflictResolver = dependencies.conflictResolver || higherVersionWins;
    this.encryptionKey = encryptionKey;

    this.isOnline =
      Platform.isBrowser &&
      typeof navigator !== "undefined" &&
      navigator.onLine;

    if (!features.isIndexedDBSupported()) {
      console.error(
        "IndexedDB is not supported. OfflineDBService will operate in degraded mode.",
      );
      this.isSupported = false;
      return;
    }
    this.isSupported = true;

    this.setupListeners();
    this.init();
  }

  setupListeners() {
    if (!Platform.isBrowser) return;
    window.addEventListener("online", () =>
      this.handleOnlineStatusChange(true),
    );
    window.addEventListener("offline", () =>
      this.handleOnlineStatusChange(false),
    );
  }

  async init() {
    if (!this.isSupported) return;
    try {
      this.db = await this.openDB();

      if (this.syncStrategy && typeof this.syncStrategy.init === "function") {
        this.syncStrategy.init(this);
      }

      if (this.isOnline && this.syncStrategy) {
        this.sync();
      }
    } catch (error) {
      logError("OfflineDBService", "Failed to initialize OfflineDBService", {
        error,
      });
      this.emit("error", { type: "init", error });
    }
  }

  /**
   * Handle online/offline status changes
   * @param {boolean} online - Whether the device is online
   */
  handleOnlineStatusChange(online) {
    this.isOnline = online;
    this.emit("statusChange", { online });
    if (online && this.isSupported && this.syncStrategy) {
      if (typeof this.syncStrategy.connect === "function") {
        this.syncStrategy.connect();
      }
      this.sync();
    }
  }

  /**
   * (V6 Update) Opens the IndexedDB connection and handles schema migrations.
   * @returns {Promise<IDBDatabase>} The opened database
   */
  openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      /**
       * @param {IDBVersionChangeEvent} event
       */
      request.onupgradeneeded = (event) => {
        const db = /** @type {IDBDatabase} */ (
          /** @type {IDBOpenDBRequest} */ (event.target).result
        );
        const transaction = /** @type {IDBTransaction} */ (
          /** @type {IDBOpenDBRequest} */ (event.target).transaction
        );
        const oldVersion = event.oldVersion;

        console.info(
          `[OfflineDB] Upgrade needed. Old: ${oldVersion}, New: ${this.dbVersion}`,
        );

        this.initializeSystemStores(db);

        for (let v = oldVersion + 1; v <= this.dbVersion; v++) {
          console.info(`[OfflineDB] Running migration for version ${v}...`);

          this.applyStoreConfigs(db, transaction);

          if (this.migrations[v]) {
            try {
              this.migrations[v](db, transaction);
            } catch (error) {
              console.error(
                `[OfflineDB] Migration failed at version ${v}:`,
                error,
              );
              transaction.abort();
              reject(new Error(`Database migration failed at version ${v}.`));
              return;
            }
          }
        }
      };

      /**
       * @param {Event} event
       */
      request.onsuccess = (event) =>
        resolve(
          /** @type {IDBDatabase} */ (
            /** @type {IDBOpenDBRequest} */ (event.target).result
          ),
        );
      /**
       * @param {Event} event
       */
      request.onerror = (event) =>
        reject(/** @type {IDBOpenDBRequest} */ (event.target).error);
      request.onblocked = () =>
        reject(new Error("IndexedDB connection blocked."));
    });
  }

  /**
   * Initialize system stores for pending changes and sync status
   * @param {IDBDatabase} db - The database instance
   */
  initializeSystemStores(db) {
    if (!db.objectStoreNames.contains(PENDING_STORE)) {
      db.createObjectStore(PENDING_STORE, { autoIncrement: true });
    }
    if (!db.objectStoreNames.contains(SYNC_STATUS_STORE)) {
      db.createObjectStore(SYNC_STATUS_STORE);
    }
  }

  /**
   * Ensures stores defined in storeConfigs exist.
   * @param {IDBDatabase} db - The database instance
   * @param {IDBTransaction} transaction - The transaction instance
   */
  applyStoreConfigs(db, transaction) {
    for (const config of this.storeConfigs) {
      if (!db.objectStoreNames.contains(config.name)) {
        db.createObjectStore(config.name, { keyPath: config.keyPath });
      }
    }
  }

  /**
   * Encrypt a record if encryption key is available
   * @param {any} record - The record to encrypt
   * @param {string} keyPath - The key path for the primary key
   * @returns {Promise<any>} The encrypted record
   */
  async encryptRecord(record, keyPath) {
    if (!this.encryptionKey) return record;
    try {
      const { iv, ciphertext } = await CryptoUtils.encryptData(
        this.encryptionKey,
        record,
      );
      const encryptedRecord = {
        [keyPath]: record[keyPath],
        encrypted: true,
        iv: iv,
        data: ciphertext,
      };
      return encryptedRecord;
    } catch (error) {
      console.error(`Encryption failed for record:`, error);
      throw error;
    }
  }

  /**
   * Decrypt a stored record if it's encrypted
   * @param {any} storedRecord - The stored record to decrypt
   * @returns {Promise<any>} The decrypted record
   */
  async decryptRecord(storedRecord) {
    if (!this.encryptionKey || !storedRecord || !storedRecord.encrypted)
      return storedRecord;
    try {
      const decrypted = await CryptoUtils.decryptData(
        this.encryptionKey,
        storedRecord.iv,
        storedRecord.data,
      );
      return decrypted;
    } catch (error) {
      return {
        error: "Decryption failed",
        version: -1,
        id: storedRecord.id || "unknown",
      };
    }
  }

  /**
   * Execute operations within an IndexedDB transaction
   * @template T
   * @param {string | string[]} storeNames - Store names to include in transaction
   * @param {IDBTransactionMode} mode - Transaction mode ('readonly' | 'readwrite' | 'versionchange')
   * @param {(tx: IDBTransaction) => Promise<T> | T} operation - Operation to execute
   * @returns {Promise<T>} The result of the operation
   */
  async transaction(storeNames, mode, operation) {
    if (!this.isSupported) {
      throw new Error("IndexedDB not supported.");
    }

    if (!this.db) {
      await this.init();
      if (!this.db) throw new Error("Failed to connect to IndexedDB.");
    }

    return new Promise((resolve, reject) => {
      const stores = Array.isArray(storeNames) ? storeNames : [storeNames];
      /** @type {IDBTransaction} */
      let tx;
      try {
        tx = /** @type {IDBDatabase} */ (this.db).transaction(stores, mode);
      } catch (error) {
        reject(error);
        return;
      }

      /** @type {any} */
      let result;

      tx.oncomplete = () => resolve(result);
      /**
       * @param {Event} event
       */
      tx.onerror = (event) =>
        reject(/** @type {IDBRequest} */ (event.target)?.error);
      /**
       * @param {Event} event
       */
      tx.onabort = (event) =>
        reject(
          /** @type {IDBRequest} */ (event.target)?.error ||
            new Error("Transaction aborted."),
        );

      tryAsync(() => operation(tx))
        .then((res) => {
          result = res;
        })
        .catch((error) => {
          try {
            if (tx) tx.abort();
          } catch (e) {}
          reject(error);
        });
    });
  }

  /**
   * Sets (adds or updates) a record.
   * @param {string} storeName - Name of the store
   * @param {any} record - The record to store (must have a version field)
   * @returns {AsyncGenerator<{storeName: string, record: any, changeType: string}, void, unknown>}
   */
  async *set(storeName, record) {
    const config = this.storeConfigs.find((c) => c.name === storeName);
    if (!config) throw new Error(`Store "${storeName}" not configured.`);

    if (record.version === undefined) {
      throw new Error(
        "Record must have a 'version' field for synchronization.",
      );
    }

    const encryptedRecord = await this.encryptRecord(record, config.keyPath);

    await this.transaction(
      [storeName, PENDING_STORE],
      "readwrite",
      async (tx) => {
        const dataStore = tx.objectStore(storeName);
        const pendingStore = tx.objectStore(PENDING_STORE);

        dataStore.put(encryptedRecord);

        pendingStore.add({
          storeName,
          recordId: record[config.keyPath],
          type: "set",
          timestamp: Date.now(),
        });
      },
    );

    yield { storeName, record, changeType: "set" };

    if (this.isOnline && this.syncStrategy) {
      this.sync();
    }
  }

  /**
   * Get a record by its ID
   * @param {string} storeName - Name of the store
   * @param {any} id - The record ID
   * @returns {Promise<any | undefined>} The decrypted record or undefined if not found
   */
  async get(storeName, id) {
    const storedRecord = await this.transaction(
      [storeName],
      "readonly",
      (tx) => {
        return new Promise((resolve, reject) => {
          const request = tx.objectStore(storeName).get(id);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      },
    );

    if (storedRecord) {
      return await this.decryptRecord(storedRecord);
    }
    return undefined;
  }

  /**
   * Delete a record by ID
   * @param {string} storeName - Name of the store
   * @param {any} id - The record ID to delete
   * @returns {AsyncGenerator<{storeName: string, recordId: any, changeType: string}, void, unknown>}
   */
  async *clear(storeName, id) {
    const config = this.storeConfigs.find((c) => c.name === storeName);
    if (!config) throw new Error(`Store "${storeName}" not configured.`);

    await this.transaction(
      [storeName, PENDING_STORE],
      "readwrite",
      async (tx) => {
        const dataStore = tx.objectStore(storeName);
        const pendingStore = tx.objectStore(PENDING_STORE);

        dataStore.delete(id);
        pendingStore.add({
          storeName,
          recordId: id,
          type: "delete",
          timestamp: Date.now(),
        });
      },
    );

    yield { storeName, recordId: id, changeType: "delete" };

    if (this.isOnline && this.syncStrategy) {
      this.sync();
    }
  }

  async sync() {
    if (!this.isOnline || !this.syncStrategy || !this.db) return;

    if (this.isSyncing) return;
    this.isSyncing = true;

    this.emit("syncStart");
    try {
      await this.pushChanges();

      if (typeof this.syncStrategy.pullUpdates === "function") {
        await this.pullUpdates();
      }

      this.emit("syncComplete");
    } catch (error) {
      console.error("Synchronization failed:", error);
      this.emit("syncError", error);
    } finally {
      this.isSyncing = false;
    }
  }

  async pushChanges() {
    const pendingChanges = await this.transaction(
      [PENDING_STORE],
      "readonly",
      (tx) => {
        const store = tx.objectStore(PENDING_STORE);
        return Promise.all([
          new Promise((r) => {
            const req = store.getAll();
            req.onsuccess = () => r(req.result);
          }),
          new Promise((r) => {
            const req = store.getAllKeys();
            req.onsuccess = () => r(req.result);
          }),
        ]).then(([changes, keys]) => {
          return changes.map(
            (/** @type {any} */ change, /** @type {number} */ index) => ({
              ...change,
              key: keys[index],
            }),
          );
        });
      },
    );

    if (pendingChanges.length === 0) return;

    const batch = [];
    for (const change of pendingChanges) {
      if (change.type === "set") {
        const record = await this.get(change.storeName, change.recordId);

        if (record && !record.error) {
          batch.push({ ...change, data: record });
        }
      } else if (change.type === "delete") {
        batch.push(change);
      }
    }

    if (batch.length === 0) return;

    await this.syncStrategy.pushChanges(batch);

    await this.transaction([PENDING_STORE], "readwrite", (tx) => {
      const store = tx.objectStore(PENDING_STORE);
      for (const change of pendingChanges) {
        store.delete(change.key);
      }
    });
  }

  async pullUpdates() {
    for (const config of this.storeConfigs) {
      const storeName = config.name;
      const lastSyncTime = await this.getLastSyncTime(storeName);

      const remoteUpdates = await this.syncStrategy?.pullUpdates?.(
        storeName,
        lastSyncTime,
      );

      if (remoteUpdates && remoteUpdates.length > 0) {
        await this.processRemoteUpdates(storeName, remoteUpdates);
      }
    }
  }

  /**
   * (V6) Processes incoming remote updates, handling conflicts and encryption.
   * Can be called directly by real-time SyncStrategies (e.g., WebSocket).
   * @param {string} storeName - Name of the store
   * @param {any[]} remoteUpdates - Array of remote updates to process
   * @returns {Promise<void>}
   */
  async processRemoteUpdates(storeName, remoteUpdates) {
    const config = this.storeConfigs.find((c) => c.name === storeName);
    if (!config) throw new Error(`Store "${storeName}" not configured.`);
    const keyPath = config.keyPath;

    let latestTimestamp = await this.getLastSyncTime(storeName);

    await this.transaction([storeName], "readwrite", async (tx) => {
      const store = tx.objectStore(storeName);

      for (const remoteRecord of remoteUpdates) {
        if (
          remoteRecord.timestamp &&
          remoteRecord.timestamp > latestTimestamp
        ) {
          latestTimestamp = remoteRecord.timestamp;
        }

        const localRecordEncrypted = await new Promise((resolve) => {
          const req = store.get(remoteRecord[keyPath]);
          req.onsuccess = () => resolve(req.result);
        });

        let resolvedRecord = remoteRecord;

        if (localRecordEncrypted) {
          const localRecord = await this.decryptRecord(localRecordEncrypted);

          resolvedRecord = await this.conflictResolver(
            localRecord,
            remoteRecord,
          );
          if (resolvedRecord !== remoteRecord) {
            this.emit("conflictResolved", {
              storeName,
              localRecord,
              remoteRecord,
              resolvedRecord,
            });
          }
        }

        const encryptedRecord = await this.encryptRecord(
          resolvedRecord,
          keyPath,
        );
        store.put(encryptedRecord);
      }
    });

    if (latestTimestamp > (await this.getLastSyncTime(storeName))) {
      await this.updateLastSyncTime(storeName, latestTimestamp);
    }
  }

  /**
   * Get the last sync timestamp for a store
   * @param {string} storeName - Name of the store
   * @returns {Promise<number>} The last sync timestamp (0 if never synced)
   */
  async getLastSyncTime(storeName) {
    const status = await this.transaction(
      [SYNC_STATUS_STORE],
      "readonly",
      (tx) => {
        return new Promise((resolve) => {
          const req = tx.objectStore(SYNC_STATUS_STORE).get(storeName);
          req.onsuccess = () => resolve(req.result);
        });
      },
    );
    return status ? status.lastSyncTime : 0;
  }

  /**
   * Update the last sync timestamp for a store
   * @param {string} storeName - Name of the store
   * @param {number} timestamp - The timestamp to set
   * @returns {Promise<void>}
   */
  async updateLastSyncTime(storeName, timestamp) {
    await this.transaction([SYNC_STATUS_STORE], "readwrite", (tx) => {
      tx.objectStore(SYNC_STATUS_STORE).put(
        { lastSyncTime: timestamp },
        storeName,
      );
    });
  }
}
