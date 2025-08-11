// src/services/sync/strategies.js

/**
 * (V6 Feature) Defines synchronization strategies for OfflineDBService.
 */

/**
 * Base class/interface for synchronization strategies.
 */
class SyncStrategy {
    constructor() {
        this.dbService = null;
    }

    // Called by OfflineDBService during initialization.
    init(dbService) {
        this.dbService = dbService;
    }

    // Called by OfflineDBService when changes need to be pushed.
    async pushChanges(batch) {
        throw new Error("Method 'pushChanges()' must be implemented.");
    }

    // Called by OfflineDBService when updates need to be pulled.
    async pullUpdates(storeName, lastSyncTime) {
        throw new Error("Method 'pullUpdates()' must be implemented.");
    }

    // Optional: Method to establish connection or start background processes.
    connect() {}

    // Optional: Method to clean up resources.
    disconnect() {}
}

/**
 * Polling strategy using the Fetch API (Standard HTTP).
 */
export class PollingSyncStrategy extends SyncStrategy {
    /**
     * @param {object} options
     * @param {string} options.apiUrl - Base URL for the API endpoints.
     * @param {object} options.headers - Optional HTTP headers.
     */
    constructor(options) {
        super();
        this.apiUrl = options.apiUrl;
        this.headers = options.headers || {};
    }

    async pushChanges(batch) {
        const response = await fetch(`${this.apiUrl}/sync/push`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...this.headers,
            },
            body: JSON.stringify({ changes: batch }),
        });

        if (!response.ok) {
            const errorText = await response.text().catch(() => 'Unknown error');
            throw new Error(`Failed to push changes. Status: ${response.status}. Error: ${errorText}`);
        }
    }

    async pullUpdates(storeName, lastSyncTime) {
        const response = await fetch(`${this.apiUrl}/sync/pull/${storeName}?since=${lastSyncTime}`, {
            method: 'GET',
            headers: this.headers,
        });

        if (!response.ok) {
            throw new Error(`Failed to pull updates for ${storeName}. Status: ${response.status}`);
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
        this.wsUrl = options.wsUrl;
        this.ws = null;
        this.isConnected = false;
    }

    init(dbService) {
        super.init(dbService);
        this.connect();
    }

    connect() {
        if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
            return;
        }

        this.ws = new WebSocket(this.wsUrl);

        this.ws.onopen = () => {
            this.isConnected = true;
            console.log("[WebSocketSync] Connected.");
            // Trigger a sync upon connection to catch up on missed updates
            if (this.dbService) {
                this.dbService.sync();
            }
        };

        this.ws.onmessage = (event) => this.handleMessage(event);
        this.ws.onclose = () => {
            this.isConnected = false;
            console.log("[WebSocketSync] Disconnected.");
            // Implement reconnection logic here (e.g., exponential backoff)
        };
        this.ws.onerror = (error) => console.error("[WebSocketSync] Error:", error);
    }

    handleMessage(event) {
        try {
            const message = JSON.parse(event.data);
            if (message.type === 'remote_update' && message.payload) {
                const { storeName, data } = message.payload;
                // Use the OfflineDBService's processing logic for incoming data
                if (this.dbService && storeName && data) {
                    this.dbService.processRemoteUpdates(storeName, Array.isArray(data) ? data : [data]);
                }
            }
            // Handle other message types like 'ack' or 'error'
        } catch (error) {
            console.error("Error parsing WebSocket message:", error);
        }
    }

    async pushChanges(batch) {
        if (!this.isConnected) {
            throw new Error("WebSocket not connected. Changes remain queued.");
        }

        // Send the batch via WebSocket
        this.ws.send(JSON.stringify({ type: 'push', payload: batch }));
        // Note: True reliability requires server acknowledgment ('ack') messages.
    }

    async pullUpdates(storeName, lastSyncTime) {
        // In a robust WebSocket strategy, pulling might only happen on initial connection,
        // or be requested explicitly via a WebSocket message if the server supports it.
        // If the server proactively pushes updates (as handled in handleMessage), this method might be minimal.

        console.log("[WebSocketSync] Pull requested. Relying on server push or implementing request/response pattern.");
        // Implementation highly depends on the specific WebSocket protocol defined.
        return [];
    }

    disconnect() {
        if (this.ws) {
            this.ws.close();
        }
    }
}
