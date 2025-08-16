import { describe, expect, test, vi } from "vitest";
import * as syncIndex from "./index.js";
import {
  higherVersionWins,
  manualResolver,
  simpleMergeRemoteWins,
  timestampLWW,
} from "./resolvers.js";
import { PollingSyncStrategy, WebSocketSyncStrategy } from "./strategies.js";

describe("Sync Tests", () => {
  describe("PollingSyncStrategy", () => {
    test("creates instance with apiUrl", () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: "https://api.example.com",
        headers: { Authorization: "Bearer token" },
      });

      expect(strategy.apiUrl).toBe("https://api.example.com");
      expect(strategy.headers).toEqual({ Authorization: "Bearer token" });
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
