/**
 * @file circuitBreaker.test.js - Unit Tests for CircuitBreaker
 * @description Node.js unit tests using node:test and node:assert
 */

import assert from 'node:assert';
import { describe, test } from 'node:test';
import { CircuitBreaker } from './circuitBreaker.js';

describe('CircuitBreaker', () => {
  describe('constructor', () => {
    test('should create circuit breaker with default options', () => {
      const cb = new CircuitBreaker();

      assert.strictEqual(cb.failureThreshold, 5);
      assert.strictEqual(cb.resetTimeout, 30000);
      assert.strictEqual(cb.successThreshold, 2);
      assert.strictEqual(cb.state, 'CLOSED');
      assert.strictEqual(cb.failureCount, 0);
      assert.strictEqual(cb.successCount, 0);
    });

    test('should create circuit breaker with custom options', () => {
      const options = {
        failureThreshold: 3,
        resetTimeout: 10000,
        successThreshold: 1
      };

      const cb = new CircuitBreaker(options);

      assert.strictEqual(cb.failureThreshold, 3);
      assert.strictEqual(cb.resetTimeout, 10000);
      assert.strictEqual(cb.successThreshold, 1);
    });
  });

  describe('execute method', () => {
    test('should execute successful operation in CLOSED state', async () => {
      const cb = new CircuitBreaker();
      const operation = async () => 'success';

      const result = await cb.execute(operation);

      assert.strictEqual(result, 'success');
      assert.strictEqual(cb.state, 'CLOSED');
      assert.strictEqual(cb.failureCount, 0);
    });

    test('should handle failed operation in CLOSED state', async () => {
      const cb = new CircuitBreaker({ failureThreshold: 2 });
      const operation = async () => {
        throw new Error('Operation failed');
      };

      
      await assert.rejects(
        cb.execute(operation),
        /Operation failed/
      );

      assert.strictEqual(cb.state, 'CLOSED');
      assert.strictEqual(cb.failureCount, 1);
    });

    test('should open circuit after reaching failure threshold', async () => {
      const cb = new CircuitBreaker({ failureThreshold: 2 });
      const operation = async () => {
        throw new Error('Operation failed');
      };

      
      await assert.rejects(cb.execute(operation));
      assert.strictEqual(cb.state, 'CLOSED');

      
      await assert.rejects(cb.execute(operation));
      assert.strictEqual(cb.state, 'OPEN');
      assert.strictEqual(cb.failureCount, 2);
    });

    test('should fail fast when circuit is OPEN', async () => {
      const cb = new CircuitBreaker({ failureThreshold: 1, resetTimeout: 1000 });
      const operation = async () => {
        throw new Error('Operation failed');
      };

      
      await assert.rejects(cb.execute(operation));
      assert.strictEqual(cb.state, 'OPEN');

      
      await assert.rejects(
        cb.execute(() => Promise.resolve('should not execute')),
        /Circuit breaker is OPEN/
      );
    });

    test('should transition to HALF_OPEN after timeout', async () => {
      const cb = new CircuitBreaker({ failureThreshold: 1, resetTimeout: 50 });
      const failingOperation = async () => {
        throw new Error('Operation failed');
      };

      
      await assert.rejects(cb.execute(failingOperation));
      assert.strictEqual(cb.state, 'OPEN');

      
      await new Promise(resolve => setTimeout(resolve, 60));

      const successOperation = async () => 'success';
      const result = await cb.execute(successOperation);

      assert.strictEqual(result, 'success');
      assert.strictEqual(cb.state, 'HALF_OPEN');
    });

    test('should close circuit after successful operations in HALF_OPEN', async () => {
      const cb = new CircuitBreaker({
        failureThreshold: 1,
        resetTimeout: 50,
        successThreshold: 2
      });

      
      await assert.rejects(cb.execute(async () => { throw new Error('fail'); }));
      assert.strictEqual(cb.state, 'OPEN');

      
      await new Promise(resolve => setTimeout(resolve, 60));

      const successOperation = async () => 'success';

      
      await cb.execute(successOperation);
      assert.strictEqual(cb.state, 'HALF_OPEN');

      
      await cb.execute(successOperation);
      assert.strictEqual(cb.state, 'CLOSED');
      assert.strictEqual(cb.failureCount, 0);
      assert.strictEqual(cb.successCount, 0);
    });

    test('should reopen circuit on failure in HALF_OPEN state', async () => {
      const cb = new CircuitBreaker({ failureThreshold: 1, resetTimeout: 50 });

      
      await assert.rejects(cb.execute(async () => { throw new Error('fail'); }));
      assert.strictEqual(cb.state, 'OPEN');

      
      await new Promise(resolve => setTimeout(resolve, 60));

      
      await assert.rejects(cb.execute(async () => { throw new Error('fail again'); }));
      assert.strictEqual(cb.state, 'OPEN');
    });
  });

  describe('events', () => {
    test('should emit success event', async () => {
      const cb = new CircuitBreaker();
      let successEmitted = false;

      cb.on('success', (data) => {
        successEmitted = true;
        assert.strictEqual(data.state, 'CLOSED');
        assert.strictEqual(data.successCount, 0);
      });

      await cb.execute(async () => 'success');
      assert.strictEqual(successEmitted, true);
    });

    test('should emit failure event', async () => {
      const cb = new CircuitBreaker();
      let failureEmitted = false;

      cb.on('failure', (data) => {
        failureEmitted = true;
        assert.ok(data.error instanceof Error);
        assert.strictEqual(data.state, 'CLOSED');
        assert.strictEqual(data.failureCount, 1);
      });

      await assert.rejects(cb.execute(async () => { throw new Error('fail'); }));
      assert.strictEqual(failureEmitted, true);
    });

    test('should emit stateChange event', async () => {
      const cb = new CircuitBreaker({ failureThreshold: 1 });
      let stateChangeEmitted = false;

      cb.on('stateChange', (data) => {
        stateChangeEmitted = true;
        assert.strictEqual(data.from, 'CLOSED');
        assert.strictEqual(data.to, 'OPEN');
      });

      await assert.rejects(cb.execute(async () => { throw new Error('fail'); }));
      assert.strictEqual(stateChangeEmitted, true);
    });

    test('should emit rejected event when failing fast', async () => {
      const cb = new CircuitBreaker({ failureThreshold: 1 });
      let rejectedEmitted = false;

      
      await assert.rejects(cb.execute(async () => { throw new Error('fail'); }));

      cb.on('rejected', (data) => {
        rejectedEmitted = true;
        assert.ok(data.error instanceof Error);
        assert.strictEqual(data.state, 'OPEN');
      });

      await assert.rejects(cb.execute(async () => 'success'));
      assert.strictEqual(rejectedEmitted, true);
    });
  });

  describe('state transitions', () => {
    test('should not transition to same state', () => {
      const cb = new CircuitBreaker();
      let stateChanges = 0;

      cb.on('stateChange', () => stateChanges++);

      
      cb.transitionTo('CLOSED');

      assert.strictEqual(stateChanges, 0);
      assert.strictEqual(cb.state, 'CLOSED');
    });

    test('should reset counters when transitioning to CLOSED', () => {
      const cb = new CircuitBreaker();
      cb.failureCount = 3;
      cb.successCount = 1;
      cb.state = 'HALF_OPEN'; 

      cb.transitionTo('CLOSED');

      assert.strictEqual(cb.failureCount, 0);
      assert.strictEqual(cb.successCount, 0);
    }); test('should set nextAttempt when transitioning to OPEN', () => {
      const cb = new CircuitBreaker({ resetTimeout: 1000 });
      const before = Date.now();

      cb.transitionTo('OPEN');

      const after = Date.now();
      assert.ok(cb.nextAttempt >= before + 1000);
      assert.ok(cb.nextAttempt <= after + 1000);
      assert.strictEqual(cb.successCount, 0);
    });
  });
});
