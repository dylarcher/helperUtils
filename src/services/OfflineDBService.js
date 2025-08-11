// src/services/OfflineDBService.js
import { features, Platform } from '../core/featureDetection.js';
import { Emitter, tryAsync } from '../core/helpers.js';
import { higherVersionWins } from '../sync/resolvers.js'; // Default resolver
import * as CryptoUtils from './cryptoUtils.js';

// Constants for internal stores
const PENDING_STORE = '_pending_changes';
const SYNC_STATUS_STORE = '_sync_status';

/**
 * Manages IndexedDB operations, synchronization, encryption, and schema migrations.
 */
export class OfflineDBService extends Emitter {
  /**
   * @param {string} dbName - Name of the database.
   * @param {object} config - Configuration object.
   * @param {number} config.dbVersion - The version of the database (for migrations).
   * @param {Array<{name: string, keyPath: string}>} config.storeConfigs - Configuration for object stores.
   * @param {Record<number, (db: IDBDatabase, transaction: IDBTransaction) => void>} config.migrations - Functions to run during version upgrades.
   * @param {object} dependencies - Injected dependencies.
   * @param {SyncStrategy} dependencies.syncStrategy - Strategy for pushing/pulling data.
   * @param {(localRecord: object, remoteRecord: object) => Promise<object>} dependencies.conflictResolver - Function to handle sync conflicts.
   * @param {CryptoKey} [encryptionKey] - Optional key for client-side encryption.
   */
  constructor(dbName, config, dependencies, encryptionKey = null) {
    super();
    this.dbName = dbName;
    this.dbVersion = config.dbVersion || 1;
    this.storeConfigs = config.storeConfigs || [];
    this.migrations = config.migrations || {};
    this.db = null;

    // Dependencies (V6: Strategy Pattern)
    this.syncStrategy = dependencies.syncStrategy;
    this.conflictResolver = dependencies.conflictResolver || higherVersionWins;
    this.encryptionKey = encryptionKey;

    this.isOnline = Platform.isBrowser && typeof navigator !== 'undefined' && navigator.onLine;

    // Graceful Degradation
    if (!features.isIndexedDBSupported()) {
      console.error("IndexedDB is not supported. OfflineDBService will operate in degraded mode.");
      this.isSupported = false;
      return;
    }
    this.isSupported = true;

    this.setupListeners();
    this.init();
  }

  setupListeners() {
    if (!Platform.isBrowser) return;
    window.addEventListener('online', () => this.handleOnlineStatusChange(true));
    window.addEventListener('offline', () => this.handleOnlineStatusChange(false));
  }

  async init() {
    if (!this.isSupported) return;
    try {
      this.db = await this.openDB();

      // Initialize the sync strategy (V6)
      if (this.syncStrategy && typeof this.syncStrategy.init === 'function') {
        this.syncStrategy.init(this);
      }

      if (this.isOnline && this.syncStrategy) {
        this.sync();
      }
    } catch (error) {
      console.error("Failed to initialize OfflineDBService:", error);
      this.emit('error', { type: 'init', error });
    }
  }

  handleOnlineStatusChange(online) {
    this.isOnline = online;
    this.emit('statusChange', { online });
    if (online && this.isSupported && this.syncStrategy) {
      // Notify strategy of online status change (e.g., reconnect WebSocket)
      if (typeof this.syncStrategy.connect === 'function') {
        this.syncStrategy.connect();
      }
      this.sync();
    }
  }

  /**
   * (V6 Update) Opens the IndexedDB connection and handles schema migrations.
   */
  openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        const transaction = event.target.transaction;
        const oldVersion = event.oldVersion;

        console.log(`[OfflineDB] Upgrade needed. Old: ${oldVersion}, New: ${this.dbVersion}`);

        // --- Initialize System Stores (if needed) ---
        this.initializeSystemStores(db);

        // --- Execute Migrations ---
        // Iterate from the version after the user's current version up to the new version.
        for (let v = oldVersion + 1; v <= this.dbVersion; v++) {
          console.log(`[OfflineDB] Running migration for version ${v}...`);

          // 1. Apply default structure creation based on storeConfigs
          this.applyStoreConfigs(db, transaction);

          // 2. Custom migration logic provided by the user
          if (this.migrations[v]) {
            try {
              this.migrations[v](db, transaction);
            } catch (error) {
              console.error(`[OfflineDB] Migration failed at version ${v}:`, error);
              transaction.abort(); // Abort the upgrade if a migration fails
              reject(new Error(`Database migration failed at version ${v}.`));
              return;
            }
          }
        }
      };

      request.onsuccess = (event) => resolve(event.target.result);
      request.onerror = (event) => reject(event.target.error);
      request.onblocked = () => reject(new Error("IndexedDB connection blocked."));
    });
  }

  initializeSystemStores(db) {
    if (!db.objectStoreNames.contains(PENDING_STORE)) {
      db.createObjectStore(PENDING_STORE, { autoIncrement: true });
    }
    if (!db.objectStoreNames.contains(SYNC_STATUS_STORE)) {
      db.createObjectStore(SYNC_STATUS_STORE); // Keyed by storeName
    }
  }

  /**
   * Ensures stores defined in storeConfigs exist.
   */
  applyStoreConfigs(db, transaction) {
    for (const config of this.storeConfigs) {
      if (!db.objectStoreNames.contains(config.name)) {
        db.createObjectStore(config.name, { keyPath: config.keyPath });
      }
      // Note: Index management during migration requires accessing the store via the transaction.
    }
  }


  // --- Encryption Helpers ---

  async encryptRecord(record, keyPath) {
    if (!this.encryptionKey) return record;
    try {
      const { iv, ciphertext } = await CryptoUtils.encryptData(this.encryptionKey, record);
      const encryptedRecord = {
        // Keep the primary key unencrypted for indexing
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

  async decryptRecord(storedRecord) {
    if (!this.encryptionKey || !storedRecord || !storedRecord.encrypted) return storedRecord;
    try {
      const decrypted = await CryptoUtils.decryptData(this.encryptionKey, storedRecord.iv, storedRecord.data);
      return decrypted;
    } catch (error) {
      // Handle decryption failure gracefully
      return { error: "Decryption failed", version: -1, id: storedRecord.id || 'unknown' };
    }
  }

  // --- Transaction Management ---

  async transaction(storeNames, mode, operation) {
    if (!this.isSupported) {
      throw new Error("IndexedDB not supported.");
    }

    // Auto-reconnect if connection was lost
    if (!this.db) {
      await this.init();
      if (!this.db) throw new Error("Failed to connect to IndexedDB.");
    }

    return new Promise((resolve, reject) => {
      // Ensure storeNames is an array
      const stores = Array.isArray(storeNames) ? storeNames : [storeNames];
      let tx;
      try {
        tx = this.db.transaction(stores, mode);
      } catch (error) {
        reject(error);
        return;
      }

      let result;

      tx.oncomplete = () => resolve(result);
      tx.onerror = (event) => reject(event.target.error);
      tx.onabort = (event) => reject(event.target.error || new Error("Transaction aborted."));

      // Execute the operation within the transaction scope
      tryAsync(() => operation(tx))
        .then(res => {
          result = res;
          // Transaction commits automatically if promises resolve.
        })
        .catch(error => {
          // If any operation fails, abort the transaction
          try {
            if (tx) tx.abort();
          } catch (e) {
            // Ignore abort errors if transaction already finished
          }
          reject(error);
        });
    });
  }

  // --- CRUD Operations (Generator-based updates) ---

  /**
   * Sets (adds or updates) a record.
   */
  async *set(storeName, record) {
    const config = this.storeConfigs.find(c => c.name === storeName);
    if (!config) throw new Error(`Store "${storeName}" not configured.`);

    if (record.version === undefined) {
      throw new Error("Record must have a 'version' field for synchronization.");
    }

    const encryptedRecord = await this.encryptRecord(record, config.keyPath);

    // Batch transaction for data and pending changes
    await this.transaction([storeName, PENDING_STORE], 'readwrite', async (tx) => {
      const dataStore = tx.objectStore(storeName);
      const pendingStore = tx.objectStore(PENDING_STORE);

      dataStore.put(encryptedRecord);
      // Add change to pending store for synchronization
      pendingStore.add({ storeName, recordId: record[config.keyPath], type: 'set', timestamp: Date.now() });
    });

    // Yield the change after successful commit
    yield { storeName, record, changeType: 'set' };

    // Trigger background sync
    if (this.isOnline && this.syncStrategy) {
      this.sync();
    }
  }

  async get(storeName, id) {
    const storedRecord = await this.transaction([storeName], 'readonly', (tx) => {
      return new Promise((resolve, reject) => {
        const request = tx.objectStore(storeName).get(id);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    });

    if (storedRecord) {
      return await this.decryptRecord(storedRecord);
    }
    return undefined;
  }

  async *clear(storeName, id) {
    const config = this.storeConfigs.find(c => c.name === storeName);
    if (!config) throw new Error(`Store "${storeName}" not configured.`);

    await this.transaction([storeName, PENDING_STORE], 'readwrite', async (tx) => {
      const dataStore = tx.objectStore(storeName);
      const pendingStore = tx.objectStore(PENDING_STORE);

        dataStore.delete(id);
        pendingStore.add({ storeName, recordId: id, type: 'delete', timestamp: Date.now() });
      });

    yield { storeName, recordId: id, changeType: 'delete' };

    if (this.isOnline && this.syncStrategy) {
      this.sync();
    }
  }


  // --- Synchronization Logic (Updated for SyncStrategy V6) ---

  async sync() {
    if (!this.isOnline || !this.syncStrategy || !this.db) return;

    // Prevent concurrent sync operations
    if (this.isSyncing) return;
    this.isSyncing = true;

    this.emit('syncStart');
    try {
      // 1. Push pending local changes
      await this.pushChanges();

      // 2. Pull remote updates
      // Check if the strategy supports pulling (e.g., WebSocket might rely on push notifications instead)
      if (typeof this.syncStrategy.pullUpdates === 'function') {
        await this.pullUpdates();
      }

      this.emit('syncComplete');
    } catch (error) {
      console.error("Synchronization failed:", error);
      this.emit('syncError', error);
    } finally {
      this.isSyncing = false;
    }
  }

  async pushChanges() {
    // Retrieve all pending changes
    const pendingChanges = await this.transaction([PENDING_STORE], 'readonly', (tx) => {
      const store = tx.objectStore(PENDING_STORE);
      return Promise.all([
        new Promise(r => { const req = store.getAll(); req.onsuccess = () => r(req.result); }),
        new Promise(r => { const req = store.getAllKeys(); req.onsuccess = () => r(req.result); })
      ]).then(([changes, keys]) => {
        return changes.map((change, index) => ({ ...change, key: keys[index] }));
      });
    });

    if (pendingChanges.length === 0) return;

    // Prepare batch payload (decrypting data)
    const batch = [];
    for (const change of pendingChanges) {
      if (change.type === 'set') {
        const record = await this.get(change.storeName, change.recordId);
        // Check if record exists and decryption was successful
        if (record && !record.error) {
          batch.push({ ...change, data: record });
        }
      } else if (change.type === 'delete') {
        batch.push(change);
      }
    }

    if (batch.length === 0) return;

    // Use injected Sync Strategy
    await this.syncStrategy.pushChanges(batch);

    // Clear pending changes after successful push (Transactional)
    await this.transaction([PENDING_STORE], 'readwrite', (tx) => {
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

      // Use injected Sync Strategy
      const remoteUpdates = await this.syncStrategy.pullUpdates(storeName, lastSyncTime);

      if (remoteUpdates && remoteUpdates.length > 0) {
        await this.processRemoteUpdates(storeName, remoteUpdates);
      }
    }
  }

  /**
   * (V6) Processes incoming remote updates, handling conflicts and encryption.
   * Can be called directly by real-time SyncStrategies (e.g., WebSocket).
   */
  async processRemoteUpdates(storeName, remoteUpdates) {
    const config = this.storeConfigs.find(c => c.name === storeName);
    if (!config) throw new Error(`Store "${storeName}" not configured.`);
    const keyPath = config.keyPath;

    let latestTimestamp = await this.getLastSyncTime(storeName);

    // Process updates using a batch transaction
    await this.transaction([storeName], 'readwrite', async (tx) => {
        const store = tx.objectStore(storeName);

        for (const remoteRecord of remoteUpdates) {
          // Track the latest timestamp (assuming records have a timestamp field)
          if (remoteRecord.timestamp && remoteRecord.timestamp > latestTimestamp) {
            latestTimestamp = remoteRecord.timestamp;
          }

          // Retrieve local record (encrypted format)
          const localRecordEncrypted = await new Promise(resolve => {
            const req = store.get(remoteRecord[keyPath]);
            req.onsuccess = () => resolve(req.result);
          });

          let resolvedRecord = remoteRecord;

          if (localRecordEncrypted) {
            // Record exists locally, check versions
            // Decrypt local record for comparison
            const localRecord = await this.decryptRecord(localRecordEncrypted);

            // Use the injected conflict resolver.
              resolvedRecord = await this.conflictResolver(localRecord, remoteRecord);
            if (resolvedRecord !== remoteRecord) {
              this.emit('conflictResolved', { storeName, localRecord, remoteRecord, resolvedRecord });
              }
          }

          // Encrypt the resolved record before storage
          const encryptedRecord = await this.encryptRecord(resolvedRecord, keyPath);
          store.put(encryptedRecord);
        }
    });

    // Update last sync time after successful batch processing
    if (latestTimestamp > (await this.getLastSyncTime(storeName))) {
      await this.updateLastSyncTime(storeName, latestTimestamp);
    }
  }


  // --- Sync Status Helpers ---

  async getLastSyncTime(storeName) {
    const status = await this.transaction([SYNC_STATUS_STORE], 'readonly', (tx) => {
      return new Promise(resolve => {
        const req = tx.objectStore(SYNC_STATUS_STORE).get(storeName);
        req.onsuccess = () => resolve(req.result);
      });
    });
    return status ? status.lastSyncTime : 0;
  }

  async updateLastSyncTime(storeName, timestamp) {
    await this.transaction([SYNC_STATUS_STORE], 'readwrite', (tx) => {
      tx.objectStore(SYNC_STATUS_STORE).put({ lastSyncTime: timestamp }, storeName);
    });
  }
}
