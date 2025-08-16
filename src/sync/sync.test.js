import { describe, expect, test, vi, beforeEach } from "vitest";
import * as syncIndex from "./index.js";
import {
  higherVersionWins,
  manualResolver,
  simpleMergeRemoteWins,
  timestampLWW,
} from "./resolvers.js";
import { SyncStrategy, PollingSyncStrategy, WebSocketSyncStrategy } from "./strategies.js";

describe("Sync Tests", () => {
  describe("Base SyncStrategy", () => {
    test("init method sets dbService", () => {
      const strategy = new SyncStrategy();
      const mockDbService = { mock: "dbService" };
      
      strategy.init(mockDbService);
      expect(strategy.dbService).toBe(mockDbService);
    });

    test("base methods throw not implemented errors", async () => {
      const strategy = new SyncStrategy();
      
      await expect(strategy.pushChanges([])).rejects.toThrow("Method 'pushChanges()' must be implemented");
      await expect(strategy.pullUpdates("store", 0)).rejects.toThrow("Method 'pullUpdates()' must be implemented");
    });

    test("connect and disconnect methods exist", () => {
      const strategy = new SyncStrategy();
      
      expect(typeof strategy.connect).toBe("function");
      expect(typeof strategy.disconnect).toBe("function");
      
      // These should not throw by default
      strategy.connect();
      strategy.disconnect();
    });
  });

  describe("PollingSyncStrategy", () => {
    test("creates instance with apiUrl", () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: "https://api.example.com",
        headers: { Authorization: "Bearer token" },
      });

      expect(strategy.apiUrl).toBe("https://api.example.com");
      expect(strategy.headers).toEqual({ Authorization: "Bearer token" });
    });

    test("creates instance with default headers", () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: "https://api.example.com"
      });

      expect(strategy.headers).toEqual({});
    });

    test("pushChanges makes correct API call", async () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: "https://api.example.com",
        headers: { Authorization: "Bearer token" }
      });

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200
      });
      global.fetch = mockFetch;

      const batch = [{ id: 1, data: "test" }];
      await strategy.pushChanges(batch);

      expect(mockFetch).toHaveBeenCalledWith(
        "https://api.example.com/sync/push",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer token"
          },
          body: JSON.stringify({ changes: batch })
        }
      );
    });

    test("pushChanges handles non-ok response", async () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: "https://api.example.com"
      });

      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: vi.fn().mockResolvedValue("Internal Server Error")
      });
      global.fetch = mockFetch;

      await expect(strategy.pushChanges([])).rejects.toThrow(
        "Failed to push changes. Status: 500. Error: Internal Server Error"
      );
    });

    test("pushChanges handles response text error", async () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: "https://api.example.com"
      });

      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: vi.fn().mockRejectedValue(new Error("Text parsing failed"))
      });
      global.fetch = mockFetch;

      await expect(strategy.pushChanges([])).rejects.toThrow(
        "Failed to push changes. Status: 500. Error: Unknown error"
      );
    });

    test("pullUpdates makes correct API call", async () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: "https://api.example.com",
        headers: { Authorization: "Bearer token" }
      });

      const mockUpdates = [{ id: 1, data: "updated" }];
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ updates: mockUpdates })
      });
      global.fetch = mockFetch;

      const result = await strategy.pullUpdates("testStore", 1234567890);

      expect(mockFetch).toHaveBeenCalledWith(
        "https://api.example.com/sync/pull/testStore?since=1234567890",
        {
          method: "GET",
          headers: { Authorization: "Bearer token" }
        }
      );
      expect(result).toEqual(mockUpdates);
    });

    test("pullUpdates handles missing updates in response", async () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: "https://api.example.com"
      });

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({}) // No updates field
      });
      global.fetch = mockFetch;

      const result = await strategy.pullUpdates("testStore", 0);
      expect(result).toEqual([]);
    });

    test("pullUpdates handles non-ok response", async () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: "https://api.example.com"
      });

      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404
      });
      global.fetch = mockFetch;

      await expect(strategy.pullUpdates("testStore", 0)).rejects.toThrow(
        "Failed to pull updates for testStore. Status: 404"
      );
    });

    test("throws error for unimplemented pushChanges", async () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: "https://api.example.com",
      });

      // Mock the fetch to avoid actual network calls
      global.fetch = vi.fn().mockRejectedValue(new Error("Network error"));

      await expect(strategy.pushChanges([])).rejects.toThrow();
    });

    test("throws error for unimplemented pullUpdates", async () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: "https://api.example.com",
      });

      global.fetch = vi.fn().mockRejectedValue(new Error("Network error"));

      await expect(strategy.pullUpdates("store", Date.now())).rejects.toThrow();
    });
  });

  describe("WebSocketSyncStrategy", () => {
    let mockWebSocket;

    beforeEach(() => {
      // Mock WebSocket
      mockWebSocket = {
        readyState: 0, // CONNECTING
        send: vi.fn(),
        close: vi.fn(),
        onopen: null,
        onclose: null,
        onmessage: null,
        onerror: null
      };
      
      global.WebSocket = vi.fn().mockImplementation(() => mockWebSocket);
      global.WebSocket.OPEN = 1;
      global.WebSocket.CONNECTING = 0;
      global.WebSocket.CLOSED = 3;
    });

    test("creates instance with wsUrl", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080",
      });

      expect(strategy.wsUrl).toBe("ws://localhost:8080");
    });

    test("handles connection lifecycle", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080",
      });

      expect(strategy.isConnected).toBe(false);
      expect(typeof strategy.connect).toBe("function");
      expect(typeof strategy.disconnect).toBe("function");
    });

    test("init calls connect", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      const connectSpy = vi.spyOn(strategy, "connect").mockImplementation(() => {});
      const mockDbService = { sync: vi.fn() };

      strategy.init(mockDbService);

      expect(strategy.dbService).toBe(mockDbService);
      expect(connectSpy).toHaveBeenCalled();
    });

    test("connect creates WebSocket and sets up handlers", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      strategy.connect();

      expect(global.WebSocket).toHaveBeenCalledWith("ws://localhost:8080");
      expect(strategy.ws).toBe(mockWebSocket);
      expect(mockWebSocket.onopen).toBeTruthy();
      expect(mockWebSocket.onclose).toBeTruthy();
      expect(mockWebSocket.onmessage).toBeTruthy();
      expect(mockWebSocket.onerror).toBeTruthy();
    });

    test("connect does not create new WebSocket if already open", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      // First connection
      strategy.connect();
      const firstWs = strategy.ws;
      
      // Simulate WebSocket being open
      mockWebSocket.readyState = global.WebSocket.OPEN;
      
      // Second connection attempt
      strategy.connect();
      
      expect(strategy.ws).toBe(firstWs); // Should be the same instance
      expect(global.WebSocket).toHaveBeenCalledTimes(1);
    });

    test("connect does not create new WebSocket if connecting", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      // First connection
      strategy.connect();
      const firstWs = strategy.ws;
      
      // WebSocket is in CONNECTING state by default in our mock
      
      // Second connection attempt
      strategy.connect();
      
      expect(strategy.ws).toBe(firstWs);
      expect(global.WebSocket).toHaveBeenCalledTimes(1);
    });

    test("onopen handler sets connected state and syncs", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      const mockDbService = { sync: vi.fn() };
      strategy.dbService = mockDbService;

      const consoleSpy = vi.spyOn(console, "info").mockImplementation(() => {});

      strategy.connect();
      
      // Simulate WebSocket opening
      mockWebSocket.onopen();

      expect(strategy.isConnected).toBe(true);
      expect(mockDbService.sync).toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalledWith("[WebSocketSync] Connected.");

      consoleSpy.mockRestore();
    });

    test("onclose handler sets disconnected state", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      const consoleSpy = vi.spyOn(console, "info").mockImplementation(() => {});

      strategy.connect();
      strategy.isConnected = true; // Simulate being connected

      // Simulate WebSocket closing
      mockWebSocket.onclose();

      expect(strategy.isConnected).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith("[WebSocketSync] Disconnected.");

      consoleSpy.mockRestore();
    });

    test("onerror handler logs error", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const testError = new Error("WebSocket error");

      strategy.connect();

      // Simulate WebSocket error
      mockWebSocket.onerror(testError);

      expect(consoleSpy).toHaveBeenCalledWith("[WebSocketSync] Error:", testError);

      consoleSpy.mockRestore();
    });

    test("handleMessage processes remote_update messages", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      const mockDbService = {
        processRemoteUpdates: vi.fn()
      };
      strategy.dbService = mockDbService;

      const messageData = {
        type: "remote_update",
        payload: {
          storeName: "testStore",
          data: [{ id: 1, data: "updated" }]
        }
      };

      const event = {
        data: JSON.stringify(messageData)
      };

      strategy.handleMessage(event);

      expect(mockDbService.processRemoteUpdates).toHaveBeenCalledWith(
        "testStore",
        [{ id: 1, data: "updated" }]
      );
    });

    test("handleMessage processes remote_update with single data object", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      const mockDbService = {
        processRemoteUpdates: vi.fn()
      };
      strategy.dbService = mockDbService;

      const messageData = {
        type: "remote_update",
        payload: {
          storeName: "testStore",
          data: { id: 1, data: "updated" } // Single object, not array
        }
      };

      const event = {
        data: JSON.stringify(messageData)
      };

      strategy.handleMessage(event);

      expect(mockDbService.processRemoteUpdates).toHaveBeenCalledWith(
        "testStore",
        [{ id: 1, data: "updated" }] // Should be wrapped in array
      );
    });

    test("handleMessage ignores messages without required fields", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      const mockDbService = {
        processRemoteUpdates: vi.fn()
      };
      strategy.dbService = mockDbService;

      // Message without storeName
      const event1 = {
        data: JSON.stringify({
          type: "remote_update",
          payload: { data: [{ id: 1 }] }
        })
      };

      // Message without data
      const event2 = {
        data: JSON.stringify({
          type: "remote_update",
          payload: { storeName: "test" }
        })
      };

      strategy.handleMessage(event1);
      strategy.handleMessage(event2);

      expect(mockDbService.processRemoteUpdates).not.toHaveBeenCalled();
    });

    test("handleMessage handles invalid JSON gracefully", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const event = {
        data: "invalid json"
      };

      expect(() => strategy.handleMessage(event)).not.toThrow();
      expect(consoleSpy).toHaveBeenCalledWith(
        "Error parsing WebSocket message:",
        expect.any(Error)
      );

      consoleSpy.mockRestore();
    });

    test("pushChanges sends message when connected", async () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      strategy.ws = mockWebSocket;
      strategy.isConnected = true;

      const batch = [{ id: 1, data: "test" }];
      await strategy.pushChanges(batch);

      expect(mockWebSocket.send).toHaveBeenCalledWith(
        JSON.stringify({ type: "push", payload: batch })
      );
    });

    test("pushChanges throws error when not connected", async () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      strategy.isConnected = false;

      await expect(strategy.pushChanges([])).rejects.toThrow(
        "WebSocket not connected. Changes remain queued."
      );
    });

    test("pullUpdates logs info message", async () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      const consoleSpy = vi.spyOn(console, "info").mockImplementation(() => {});

      await strategy.pullUpdates("testStore", 123456);

      expect(consoleSpy).toHaveBeenCalledWith(
        "[WebSocketSync] Pull requested. Relying on server push or implementing request/response pattern."
      );

      consoleSpy.mockRestore();
    });

    test("disconnect closes WebSocket", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      strategy.ws = mockWebSocket;
      strategy.disconnect();

      expect(mockWebSocket.close).toHaveBeenCalled();
    });

    test("disconnect handles null WebSocket", () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: "ws://localhost:8080"
      });

      strategy.ws = null;
      
      expect(() => strategy.disconnect()).not.toThrow();
    });
  });

  describe("Conflict Resolvers", () => {
    test("timestampLWW resolver chooses latest timestamp", () => {
      const resolver = timestampLWW();
      const local = { id: 1, data: "local", timestamp: 1000 };
      const remote = { id: 1, data: "remote", timestamp: 2000 };

      const result = resolver(local, remote);
      expect(result).toEqual(remote);
    });

    test("timestampLWW resolver handles missing timestamps", () => {
      const resolver = timestampLWW();
      const local = { id: 1, data: "local" };
      const remote = { id: 1, data: "remote" };

      const result = resolver(local, remote);
      expect(result).toBeDefined();
    });

    test("higherVersionWins resolver chooses higher version", () => {
      const local = { id: 1, name: "local", version: 1 };
      const remote = { id: 1, name: "remote", version: 2 };

      const result = higherVersionWins(local, remote);
      expect(result).toEqual(remote);
    });

    test("simpleMergeRemoteWins merges data", () => {
      const local = { id: 1, name: "local", version: 1 };
      const remote = { id: 1, data: "remote", version: 2 };

      const result = simpleMergeRemoteWins(local, remote);
      expect(result).toEqual({
        id: 1,
        name: "local",
        data: "remote",
        version: 2,
      });
    });

    test("manualResolver defaults to local record", async () => {
      const local = { id: 1, data: "local" };
      const remote = { id: 1, data: "remote" };

      const result = await manualResolver(local, remote);
      expect(result).toEqual(local);
    });
  });

  test("index exports all sync modules", () => {
    expect(syncIndex).toBeDefined();
    expect(syncIndex.higherVersionWins).toBeDefined();
    expect(syncIndex.PollingSyncStrategy).toBeDefined();
    expect(syncIndex.WebSocketSyncStrategy).toBeDefined();
  });
});
