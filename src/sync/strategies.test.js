import { strict as assert } from 'assert';
import { describe, mock, test } from 'node:test';
import { PollingSyncStrategy, WebSocketSyncStrategy } from './strategies.js';

// Mock fetch for testing
global.fetch = mock.fn();

// Mock WebSocket for testing
global.WebSocket = class MockWebSocket {
  constructor(url) {
    this.url = url;
    this.readyState = WebSocket.CONNECTING;
    this.onopen = null;
    this.onmessage = null;
    this.onclose = null;
    this.onerror = null;

    // Simulate connection after a short delay
    setTimeout(() => {
      this.readyState = WebSocket.OPEN;
      if (this.onopen) this.onopen();
    }, 10);
  }

  send(data) {
    this.lastSentData = data;
  }

  close() {
    this.readyState = WebSocket.CLOSED;
    if (this.onclose) this.onclose();
  }

  // Helper method to simulate incoming messages
  simulateMessage(data) {
    if (this.onmessage) {
      this.onmessage({ data: JSON.stringify(data) });
    }
  }

  simulateError(error) {
    if (this.onerror) {
      this.onerror(error);
    }
  }
};

// WebSocket constants
global.WebSocket.CONNECTING = 0;
global.WebSocket.OPEN = 1;
global.WebSocket.CLOSING = 2;
global.WebSocket.CLOSED = 3;

describe('PollingSyncStrategy', () => {
  describe('constructor', () => {
    test('should create instance with required options', () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: 'https://api.example.com',
        headers: { 'Authorization': 'Bearer token' }
      });

      assert.strictEqual(strategy.apiUrl, 'https://api.example.com');
      assert.deepStrictEqual(strategy.headers, { 'Authorization': 'Bearer token' });
    });

    test('should create instance with default headers', () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: 'https://api.example.com'
      });

      assert.deepStrictEqual(strategy.headers, {});
    });
  });

  describe('pushChanges', () => {
    test('should push changes successfully', async () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: 'https://api.example.com',
        headers: { 'Authorization': 'Bearer token' }
      });

      // Mock successful response
      fetch.mock.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          status: 200
        })
      );

      const batch = [{ id: 1, data: 'test' }];
      await strategy.pushChanges(batch);

      // Verify fetch was called correctly
      assert.strictEqual(fetch.mock.callCount(), 1);
      const [url, options] = fetch.mock.calls[0].arguments;
      assert.strictEqual(url, 'https://api.example.com/sync/push');
      assert.strictEqual(options.method, 'POST');
      assert.deepStrictEqual(options.headers, {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer token'
      });
      assert.strictEqual(options.body, JSON.stringify({ changes: batch }));
    });

    test('should throw error on failed response', async () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: 'https://api.example.com'
      });

      // Mock failed response
      fetch.mock.mockImplementationOnce(() =>
        Promise.resolve({
          ok: false,
          status: 500,
          text: () => Promise.resolve('Internal Server Error')
        })
      );

      const batch = [{ id: 1, data: 'test' }];

      await assert.rejects(
        async () => await strategy.pushChanges(batch),
        {
          message: 'Failed to push changes. Status: 500. Error: Internal Server Error'
        }
      );
    });

    test('should handle text() error in failed response', async () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: 'https://api.example.com'
      });

      // Mock failed response with text() that throws
      fetch.mock.mockImplementationOnce(() =>
        Promise.resolve({
          ok: false,
          status: 500,
          text: () => Promise.reject(new Error('Cannot read response'))
        })
      );

      const batch = [{ id: 1, data: 'test' }];

      await assert.rejects(
        async () => await strategy.pushChanges(batch),
        {
          message: 'Failed to push changes. Status: 500. Error: Unknown error'
        }
      );
    });
  });

  describe('pullUpdates', () => {
    test('should pull updates successfully', async () => {
      // Reset mock for this test
      fetch.mock.resetCalls();

      const strategy = new PollingSyncStrategy({
        apiUrl: 'https://api.example.com'
      });

      const mockUpdates = [{ id: 1, data: 'update1' }, { id: 2, data: 'update2' }];

      // Mock successful response
      fetch.mock.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ updates: mockUpdates })
        })
      );

      const result = await strategy.pullUpdates('store1', 1234567890);

      assert.deepStrictEqual(result, mockUpdates);

      // Verify fetch was called correctly
      assert.strictEqual(fetch.mock.callCount(), 1);
      const [url, options] = fetch.mock.calls[0].arguments;
      assert.strictEqual(url, 'https://api.example.com/sync/pull/store1?since=1234567890');
      assert.strictEqual(options.method, 'GET');
    });

    test('should return empty array when no updates field', async () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: 'https://api.example.com'
      });

      // Mock response without updates field
      fetch.mock.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({})
        })
      );

      const result = await strategy.pullUpdates('store1', 1234567890);

      assert.deepStrictEqual(result, []);
    });

    test('should throw error on failed response', async () => {
      const strategy = new PollingSyncStrategy({
        apiUrl: 'https://api.example.com'
      });

      // Mock failed response
      fetch.mock.mockImplementationOnce(() =>
        Promise.resolve({
          ok: false,
          status: 404
        })
      );

      await assert.rejects(
        async () => await strategy.pullUpdates('store1', 1234567890),
        {
          message: 'Failed to pull updates for store1. Status: 404'
        }
      );
    });
  });
});

describe('WebSocketSyncStrategy', () => {
  describe('constructor', () => {
    test('should create instance with WebSocket URL', () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: 'ws://localhost:8080'
      });

      assert.strictEqual(strategy.wsUrl, 'ws://localhost:8080');
      assert.strictEqual(strategy.ws, null);
      assert.strictEqual(strategy.isConnected, false);
    });
  });

  describe('init and connect', () => {
    test('should initialize and connect WebSocket', async () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: 'ws://localhost:8080'
      });

      const mockDbService = {
        sync: mock.fn()
      };

      strategy.init(mockDbService);

      // Wait for connection
      await new Promise(resolve => setTimeout(resolve, 20));

      assert.ok(strategy.ws instanceof WebSocket);
      assert.strictEqual(strategy.ws.url, 'ws://localhost:8080');
      assert.strictEqual(strategy.isConnected, true);
      assert.strictEqual(mockDbService.sync.mock.callCount(), 1);
    });

    test('should not create new connection if already connecting/open', () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: 'ws://localhost:8080'
      });

      strategy.connect(); // First connection
      const firstWs = strategy.ws;

      strategy.connect(); // Second connection attempt

      assert.strictEqual(strategy.ws, firstWs); // Should be the same instance
    });
  });

  describe('handleMessage', () => {
    test('should handle remote update messages', async () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: 'ws://localhost:8080'
      });

      const mockDbService = {
        sync: mock.fn(),
        processRemoteUpdates: mock.fn()
      };

      strategy.init(mockDbService);
      await new Promise(resolve => setTimeout(resolve, 20));

      // Simulate incoming message
      const message = {
        type: 'remote_update',
        payload: {
          storeName: 'store1',
          data: [{ id: 1, data: 'update' }]
        }
      };

      strategy.ws.simulateMessage(message);

      assert.strictEqual(mockDbService.processRemoteUpdates.mock.callCount(), 1);
      const [storeName, data] = mockDbService.processRemoteUpdates.mock.calls[0].arguments;
      assert.strictEqual(storeName, 'store1');
      assert.deepStrictEqual(data, [{ id: 1, data: 'update' }]);
    });

    test('should handle single data item in remote update', async () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: 'ws://localhost:8080'
      });

      const mockDbService = {
        sync: mock.fn(),
        processRemoteUpdates: mock.fn()
      };

      strategy.init(mockDbService);
      await new Promise(resolve => setTimeout(resolve, 20));

      // Simulate incoming message with single data item
      const message = {
        type: 'remote_update',
        payload: {
          storeName: 'store1',
          data: { id: 1, data: 'single update' }
        }
      };

      strategy.ws.simulateMessage(message);

      assert.strictEqual(mockDbService.processRemoteUpdates.mock.callCount(), 1);
      const [storeName, data] = mockDbService.processRemoteUpdates.mock.calls[0].arguments;
      assert.strictEqual(storeName, 'store1');
      assert.deepStrictEqual(data, [{ id: 1, data: 'single update' }]);
    });

    test('should ignore messages without required fields', async () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: 'ws://localhost:8080'
      });

      const mockDbService = {
        sync: mock.fn(),
        processRemoteUpdates: mock.fn()
      };

      strategy.init(mockDbService);
      await new Promise(resolve => setTimeout(resolve, 20));

      // Message missing payload
      strategy.ws.simulateMessage({ type: 'remote_update' });

      // Message missing storeName
      strategy.ws.simulateMessage({
        type: 'remote_update',
        payload: { data: [{ id: 1 }] }
      });

      assert.strictEqual(mockDbService.processRemoteUpdates.mock.callCount(), 0);
    });

    test('should handle invalid JSON messages', async () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: 'ws://localhost:8080'
      });

      const mockDbService = {
        sync: mock.fn(),
        processRemoteUpdates: mock.fn()
      };

      strategy.init(mockDbService);
      await new Promise(resolve => setTimeout(resolve, 20));

      // Simulate invalid JSON message
      if (strategy.ws.onmessage) {
        strategy.ws.onmessage({ data: 'invalid json' });
      }

      assert.strictEqual(mockDbService.processRemoteUpdates.mock.callCount(), 0);
    });
  });

  describe('pushChanges', () => {
    test('should push changes when connected', async () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: 'ws://localhost:8080'
      });

      strategy.init();
      await new Promise(resolve => setTimeout(resolve, 20));

      const batch = [{ id: 1, data: 'test' }];
      await strategy.pushChanges(batch);

      const sentData = JSON.parse(strategy.ws.lastSentData);
      assert.deepStrictEqual(sentData, {
        type: 'push',
        payload: batch
      });
    });

    test('should throw error when not connected', async () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: 'ws://localhost:8080'
      });

      // Don't connect
      const batch = [{ id: 1, data: 'test' }];

      await assert.rejects(
        async () => await strategy.pushChanges(batch),
        {
          message: 'WebSocket not connected. Changes remain queued.'
        }
      );
    });
  });

  describe('pullUpdates', () => {
    test('should return empty array (WebSocket relies on push)', async () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: 'ws://localhost:8080'
      });

      const result = await strategy.pullUpdates('store1', 1234567890);

      assert.deepStrictEqual(result, []);
    });
  });

  describe('disconnect', () => {
    test('should close WebSocket connection', async () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: 'ws://localhost:8080'
      });

      strategy.connect();
      await new Promise(resolve => setTimeout(resolve, 20));

      assert.strictEqual(strategy.isConnected, true);

      strategy.disconnect();

      assert.strictEqual(strategy.ws.readyState, WebSocket.CLOSED);
    });

    test('should handle disconnect when no WebSocket exists', () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: 'ws://localhost:8080'
      });

      // Should not throw
      strategy.disconnect();
    });
  });

  describe('WebSocket event handlers', () => {
    test('should handle connection close', async () => {
      const strategy = new WebSocketSyncStrategy({
        wsUrl: 'ws://localhost:8080'
      });

      strategy.connect();
      await new Promise(resolve => setTimeout(resolve, 20));

      assert.strictEqual(strategy.isConnected, true);

      // Simulate close event
      strategy.ws.onclose();

      assert.strictEqual(strategy.isConnected, false);
    });
  });
});
