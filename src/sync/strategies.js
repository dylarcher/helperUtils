/**
 * (V6 Feature) Defines synchronization strategies for OfflineDBService.
 */

/**
 * Base class/interface for synchronization strategies.
 */
export class SyncStrategy {
  constructor() {
    /** @type {any} */
    this.dbService = null;
  }

  /**
   * Initialize the strategy with a database service
   * @param {any} dbService - The database service instance
   */
  init(dbService) {
    this.dbService = dbService;
  }

  /**
   * Push changes to the remote server
   * @param {any} batch - The batch of changes to push
   * @returns {Promise<void>}
   */
  async pushChanges(batch) {
    throw new Error("Method 'pushChanges()' must be implemented.");
  }

  /**
   * Pull updates from the remote server
   * @param {any} storeName - The name of the store to sync
   * @param {any} lastSyncTime - The timestamp of the last sync
   * @returns {Promise<void>}
   */
  async pullUpdates(storeName, lastSyncTime) {
    throw new Error("Method 'pullUpdates()' must be implemented.");
  }

  /**
   * Connect to the remote service
   */
  connect() {}

  /**
   * Disconnect from the remote service
   */
  disconnect() {}
}

/**
 * Polling strategy using the Fetch API (Standard HTTP).
 */
export class PollingSyncStrategy extends SyncStrategy {
  /**
   * @param {object} options
   * @param {string} options.apiUrl - Base URL for the API endpoints.
   * @param {Record<string, string>} [options.headers] - Optional HTTP headers.
   */
  constructor(options) {
    super();
    /** @type {string} */
    this.apiUrl = options.apiUrl;
    /** @type {Record<string, string>} */
    this.headers = options.headers || {};
  }

  /**
   * Push changes to the remote server
   * @param {any} batch - The batch of changes to push
   * @returns {Promise<void>}
   */
  async pushChanges(batch) {
    const response = await fetch(`${this.apiUrl}/sync/push`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...this.headers,
      },
      body: JSON.stringify({ changes: batch }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      throw new Error(
        `Failed to push changes. Status: ${response.status}. Error: ${errorText}`,
      );
    }
  }

  /**
   * Pull updates from the remote server
   * @param {any} storeName - The name of the store to sync
   * @param {any} lastSyncTime - The timestamp of the last sync
   * @returns {Promise<void>}
   */
  async pullUpdates(storeName, lastSyncTime) {
    const response = await fetch(
      `${this.apiUrl}/sync/pull/${storeName}?since=${lastSyncTime}`,
      {
        method: "GET",
        headers: this.headers,
      },
    );

    if (!response.ok) {
      throw new Error(
        `Failed to pull updates for ${storeName}. Status: ${response.status}`,
      );
    }

    const data = await response.json();
    return data.updates || [];
  }
}

/**
 * WebSocket strategy for real-time synchronization.
 */
export class WebSocketSyncStrategy extends SyncStrategy {
  /**
   * @param {object} options
   * @param {string} options.wsUrl - WebSocket server URL.
   */
  constructor(options) {
    super();
    /** @type {string} */
    this.wsUrl = options.wsUrl;
    /** @type {WebSocket | null} */
    this.ws = null;
    /** @type {boolean} */
    this.isConnected = false;
  }

  /**
   * Initialize the strategy with a database service
   * @param {any} dbService - The database service instance
   */
  init(dbService) {
    super.init(dbService);
    this.connect();
  }

  /**
   * Connect to the WebSocket server
   */
  connect() {
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.ws = new WebSocket(this.wsUrl);

    this.ws.onopen = () => {
      this.isConnected = true;
      console.info("[WebSocketSync] Connected.");

      if (this.dbService) {
        this.dbService.sync();
      }
    };

    this.ws.onmessage = (/** @param {MessageEvent} event */ event) =>
      this.handleMessage(event);
    this.ws.onclose = () => {
      this.isConnected = false;
      console.info("[WebSocketSync] Disconnected.");
    };
    this.ws.onerror = (error) => console.error("[WebSocketSync] Error:", error);
  }

  /**
   * Handle incoming WebSocket messages
   * @param {any} event - The message event
   */
  handleMessage(event) {
    try {
      const message = JSON.parse(event.data);
      if (message.type === "remote_update" && message.payload) {
        const { storeName, data } = message.payload;

        if (this.dbService && storeName && data) {
          this.dbService.processRemoteUpdates(
            storeName,
            Array.isArray(data) ? data : [data],
          );
        }
      }
    } catch (error) {
      console.error("Error parsing WebSocket message:", error);
    }
  }

  /**
   * Push changes to the remote server
   * @param {any} batch - The batch of changes to push
   * @returns {Promise<void>}
   */
  async pushChanges(batch) {
    if (!this.isConnected) {
      throw new Error("WebSocket not connected. Changes remain queued.");
    }

    if (this.ws) {
      this.ws.send(JSON.stringify({ type: "push", payload: batch }));
    }
  }

  /**
   * Pull updates from the remote server (WebSocket doesn't typically pull, it receives pushes)
   * @param {any} storeName - The name of the store to sync
   * @param {any} lastSyncTime - The timestamp of the last sync
   * @returns {Promise<void>}
   */
  async pullUpdates(storeName, lastSyncTime) {
    console.info(
      "[WebSocketSync] Pull requested. Relying on server push or implementing request/response pattern.",
    );
    // WebSocket typically doesn't pull, it receives pushes
    // This is a no-op for WebSocket strategy
  }

  /**
   * Disconnect from the WebSocket server
   */
  disconnect() {
    if (this.ws) {
      this.ws.close();
    }
  }
}
