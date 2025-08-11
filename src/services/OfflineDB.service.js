// src/services/OfflineDBService.js
import { BrowserSupport, Emitter, tryAsync } from '../helpers.js';
import * as CryptoUtils from './crypto.utils.js';

const DB_VERSION = 1;
const PENDING_STORE = '_pending_changes';
const SYNC_STATUS_STORE = '_sync_status';

/**
 * Manages IndexedDB operations, offline synchronization, conflict resolution, and optional encryption.
 * Features Dependency Injection (v5) for API handling and conflict resolution.
 * Optimized for batch transactions (v5).
 */
export class OfflineDBService extends Emitter {
  /**
   * @param {string} dbName - Name of the database.
   * @param {Array<{name: string, keyPath: string}>} storeConfigs - Configuration for object stores.
   * @param {object} dependencies - Injected dependencies.
   * @param {object} dependencies.apiHandler - Object with methods { pushChanges, pullUpdates }.
   * @param {(localRecord: object, remoteRecord: object) => Promise<object>} dependencies.conflictResolver - Function to handle sync conflicts.
   * @param {CryptoKey} [encryptionKey] - Optional key for client-side encryption (v4/v5).
   */
  constructor(dbName, storeConfigs, dependencies, encryptionKey = null) {
    super();
    this.dbName = dbName;
    this.storeConfigs = storeConfigs;
    this.db = null;
    this.apiHandler = dependencies.apiHandler;
    this.conflictResolver = dependencies.conflictResolver || this.defaultConflictResolver;
    this.encryptionKey = encryptionKey;
    this.isOnline = typeof navigator !== 'undefined' && navigator.onLine;

    // Graceful Degradation (v5)
    if (!BrowserSupport.isIndexedDBSupported()) {
      console.error("IndexedDB is not supported. OfflineDBService will operate in degraded mode.");
      this.isSupported = false;
      return;
    }
    this.isSupported = true;

    this.setupListeners();
    this.init();
  }

  setupListeners() {
    if (typeof window === 'undefined') return;
    window.addEventListener('online', () => this.handleOnlineStatusChange(true));
    window.addEventListener('offline', () => this.handleOnlineStatusChange(false));
  }

  async init() {
    if (!this.isSupported) return;
    try {
      this.db = await this.openDB();
      if (this.isOnline && this.apiHandler) {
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
    if (online && this.isSupported && this.apiHandler) {
      this.sync();
    }
  }

  openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        // Initialize data stores
        for (const config of this.storeConfigs) {
          if (!db.objectStoreNames.contains(config.name)) {
            db.createObjectStore(config.name, { keyPath: config.keyPath });
          }
        }
        // Initialize sync utility stores
        if (!db.objectStoreNames.contains(PENDING_STORE)) {
          db.createObjectStore(PENDING_STORE, { autoIncrement: true });
        }
        if (!db.objectStoreNames.contains(SYNC_STATUS_STORE)) {
          db.createObjectStore(SYNC_STATUS_STORE); // Keyed by storeName
        }
      };

      request.onsuccess = (event) => resolve(event.target.result);
      request.onerror = (event) => reject(event.target.error);
      request.onblocked = () => reject(new Error("IndexedDB connection blocked."));
    });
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
        // Store IV and data (using raw buffers if supported, otherwise Base64)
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
    if (!this.encryptionKey || !storedRecord.encrypted) return storedRecord;
    try {
      const decrypted = await CryptoUtils.decryptData(this.encryptionKey, storedRecord.iv, storedRecord.data);
      return decrypted;
    } catch (error) {
      // Handle decryption failure
      return { error: "Decryption failed", version: -1, id: storedRecord.id };
    }
  }

  // --- Transaction Management (Optimized - v5) ---

  /**
   * Generic transaction helper for batch operations.
   */
  async transaction(storeNames, mode, operation) {
    if (!this.isSupported) {
      throw new Error("IndexedDB not supported.");
    }

    if (!this.db) {
      await this.init();
    }

    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeNames, mode);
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
            tx.abort();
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
   * @yields {object} Change details after commit.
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
    if (this.isOnline && this.apiHandler) {
      this.sync();
    }
  }

  /**
   * Gets a record.
   */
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

  /**
   * Deletes a record (Tombstoning might be preferred for complex sync scenarios, but direct delete is implemented here).
   */
  async *clear(storeName, id) {
    const config = this.storeConfigs.find(c => c.name === storeName);
    if (!config) throw new Error(`Store "${storeName}" not configured.`);

    // Batch transaction for delete and pending changes
    await this.transaction([storeName, PENDING_STORE], 'readwrite', async (tx) => {
      const dataStore = tx.objectStore(storeName);
      const pendingStore = tx.objectStore(PENDING_STORE);

      dataStore.delete(id);
      // Add change to pending store
      pendingStore.add({ storeName, recordId: id, type: 'delete', timestamp: Date.now() });
    });

    yield { storeName, recordId: id, changeType: 'delete' };

    // Trigger background sync
    if (this.isOnline && this.apiHandler) {
      this.sync();
    }
  }

  // --- Synchronization Logic ---

  async sync() {
    if (!this.isOnline || !this.apiHandler || !this.db) return;

    // Prevent concurrent sync operations
    if (this.isSyncing) return;
    this.isSyncing = true;

    this.emit('syncStart');
    try {
      // 1. Push pending local changes
      await this.pushChanges();

      // 2. Pull remote updates
      await this.pullUpdates();

      this.emit('syncComplete');
    } catch (error) {
      console.error("Synchronization failed:", error);
      this.emit('syncError', error);
    } finally {
      this.isSyncing = false;
    }
  }

  async pushChanges() {
    // Retrieve all pending changes and their keys in a single transaction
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

    // Prepare batch payload (requires fetching actual data, potentially decrypting)
    const batch = [];
    for (const change of pendingChanges) {
      if (change.type === 'set') {
        // Use this.get() to handle decryption automatically
        const record = await this.get(change.storeName, change.recordId);
        if (record) {
          batch.push({ ...change, data: record });
        }
      } else if (change.type === 'delete') {
        batch.push(change);
      }
    }

    if (batch.length === 0) return;

    // Use injected API handler
    await this.apiHandler.pushChanges(batch);

    // Clear pending changes after successful push (Batch transaction - v5)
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
      const keyPath = config.keyPath;
      const lastSyncTime = await this.getLastSyncTime(storeName);

      // Use injected API handler
      const remoteUpdates = await this.apiHandler.pullUpdates(storeName, lastSyncTime);

      if (remoteUpdates.length === 0) continue;

      let latestTimestamp = lastSyncTime;

      // Process updates using a batch transaction (v5)
      await this.transaction([storeName], 'readwrite', async (tx) => {
        const store = tx.objectStore(storeName);

        for (const remoteRecord of remoteUpdates) {
          if (remoteRecord.timestamp > latestTimestamp) {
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
            // Decrypt local record for comparison if necessary
            const localRecord = await this.decryptRecord(localRecordEncrypted);

            if (remoteRecord.version < localRecord.version) {
              // Conflict: Local is newer. Use injected conflict resolver.
              resolvedRecord = await this.conflictResolver(localRecord, remoteRecord);
            }
            // If versions are equal or remote is newer, remote wins (default assumption).
          }

          // Encrypt the resolved record before storage
          const encryptedRecord = await this.encryptRecord(resolvedRecord, keyPath);
          store.put(encryptedRecord);
        }
      });

      // Update last sync time after successful batch processing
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

  /**
   * Default conflict resolver: Local wins.
   */
  async defaultConflictResolver(localRecord, remoteRecord) {
    console.warn(`Conflict detected. Defaulting to local version.`);
    return localRecord;
  }
}
