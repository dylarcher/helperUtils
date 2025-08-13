import { strict as assert } from 'assert';
import { describe, test } from 'node:test';
import { createChannel } from './csp.js';

describe('CSP Channel', () => {
  describe('put and iterate', () => {
    test('should put values and consume them via async iteration', async () => {
      const channel = createChannel();
      const values = [];

      // Put values into channel
      channel.put('value1');
      channel.put('value2');
      channel.put('value3');
      channel.close();

      // Consume via async iteration
      for await (const value of channel) {
        values.push(value);
      }

      assert.deepStrictEqual(values, ['value1', 'value2', 'value3']);
    });

    test('should handle producer-consumer pattern', async () => {
      const channel = createChannel();
      const results = [];

      // Start consumer
      const consumePromise = (async () => {
        for await (const value of channel) {
          results.push(value);
        }
      })();

      // Producer - add values with delays
      setTimeout(() => channel.put('delayed1'), 10);
      setTimeout(() => channel.put('delayed2'), 20);
      setTimeout(() => {
        channel.put('delayed3');
        channel.close();
      }, 30);

      await consumePromise;

      assert.deepStrictEqual(results, ['delayed1', 'delayed2', 'delayed3']);
    });

    test('should handle multiple concurrent consumers', async () => {
      const channel = createChannel();
      const results = [];

      // Start multiple consumers
      const promises = [1, 2, 3].map(async (id) => {
        for await (const value of channel) {
          results.push(`consumer${id}-${value}`);
          break; // Each consumer takes one value
        }
      });

      // Put values for consumers
      channel.put('value1');
      channel.put('value2');
      channel.put('value3');
      channel.close();

      await Promise.all(promises);

      assert.strictEqual(results.length, 3);
      assert.ok(results.includes('consumer1-value1') ||
        results.includes('consumer1-value2') ||
        results.includes('consumer1-value3'));
    });
  });

  describe('close', () => {
    test('should prevent putting values after close', () => {
      const channel = createChannel();
      channel.close();

      assert.throws(() => {
        channel.put('value');
      }, {
        message: 'Cannot put value into a closed channel.'
      });
    });

    test('should allow draining buffer after close', async () => {
      const channel = createChannel();

      channel.put('value1');
      channel.put('value2');
      channel.close();

      const values = [];
      for await (const value of channel) {
        values.push(value);
      }

      assert.deepStrictEqual(values, ['value1', 'value2']);
    });

    test('should resolve waiting consumers when closed with empty buffer', async () => {
      const channel = createChannel();

      const consumePromise = (async () => {
        const values = [];
        for await (const value of channel) {
          values.push(value);
        }
        return values;
      })();

      // Close immediately
      setTimeout(() => channel.close(), 10);

      const result = await consumePromise;
      assert.deepStrictEqual(result, []);
    });
  });

  describe('async iterator', () => {
    test('should work with Symbol.asyncIterator', async () => {
      const channel = createChannel();
      channel.put('test');
      channel.close();

      const iterator = channel[Symbol.asyncIterator]();
      const result1 = await iterator.next();
      const result2 = await iterator.next();

      assert.strictEqual(result1.value, 'test');
      assert.strictEqual(result1.done, false);
      assert.strictEqual(result2.done, true);
    });

    test('should handle empty channel iteration', async () => {
      const channel = createChannel();
      channel.close();

      const values = [];
      for await (const value of channel) {
        values.push(value);
      }

      assert.deepStrictEqual(values, []);
    });
  });

  describe('buffering behavior', () => {
    test('should buffer values when no consumers are waiting', async () => {
      const channel = createChannel();

      // Put multiple values before any consumers
      channel.put('buffered1');
      channel.put('buffered2');
      channel.put('buffered3');

      const values = [];
      const iterator = channel[Symbol.asyncIterator]();

      // Consume one by one
      const result1 = await iterator.next();
      values.push(result1.value);

      const result2 = await iterator.next();
      values.push(result2.value);

      const result3 = await iterator.next();
      values.push(result3.value);

      channel.close();

      assert.deepStrictEqual(values, ['buffered1', 'buffered2', 'buffered3']);
    });
  });
});
