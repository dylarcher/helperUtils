/**
 * @file circuitBreaker.spec.js - Console Assert Tests for CircuitBreaker
 * @description Console assert tests using console.assert
 */

import { CircuitBreaker } from './circuitBreaker.js';

console.log('Running CircuitBreaker console.assert tests...');


(() => {
  const cb = new CircuitBreaker();
  console.assert(cb.failureThreshold === 5, 'should have default failure threshold');
  console.assert(cb.resetTimeout === 30000, 'should have default reset timeout');
  console.assert(cb.successThreshold === 2, 'should have default success threshold');
  console.assert(cb.state === 'CLOSED', 'should start in CLOSED state');
  console.log('✓ Constructor tests passed');
})();


(() => {
  const options = { failureThreshold: 3, resetTimeout: 10000, successThreshold: 1 };
  const cb = new CircuitBreaker(options);
  console.assert(cb.failureThreshold === 3, 'should use custom failure threshold');
  console.assert(cb.resetTimeout === 10000, 'should use custom reset timeout');
  console.assert(cb.successThreshold === 1, 'should use custom success threshold');
  console.log('✓ Constructor with options tests passed');
})();


setTimeout(async () => {
  const cb = new CircuitBreaker();
  const operation = async () => 'success';

  try {
    const result = await cb.execute(operation);
    console.assert(result === 'success', 'should return operation result');
    console.assert(cb.state === 'CLOSED', 'should stay in CLOSED state');
    console.assert(cb.failureCount === 0, 'should not increment failure count');
    console.log('✓ Successful execution tests passed');
  } catch (error) {
    console.error('Unexpected error in successful execution test:', error);
  }
}, 10);


setTimeout(async () => {
  const cb = new CircuitBreaker({ failureThreshold: 2 });
  const operation = async () => { throw new Error('Operation failed'); };

  try {
    await cb.execute(operation);
    console.assert(false, 'should have thrown error');
  } catch (error) {
    console.assert(error.message === 'Operation failed', 'should propagate operation error');
    console.assert(cb.state === 'CLOSED', 'should stay in CLOSED state after first failure');
    console.assert(cb.failureCount === 1, 'should increment failure count');
    console.log('✓ Failure handling tests passed');
  }
}, 50);


setTimeout(async () => {
  const cb = new CircuitBreaker({ failureThreshold: 2 });
  const operation = async () => { throw new Error('Operation failed'); };

  try {
    
    await cb.execute(operation);
  } catch (error) {
    
  }

  try {
    
    await cb.execute(operation);
  } catch (error) {
    console.assert(cb.state === 'OPEN', 'should transition to OPEN state');
    console.assert(cb.failureCount === 2, 'should have correct failure count');
    console.log('✓ Circuit opening tests passed');
  }
}, 100);


setTimeout(async () => {
  const cb = new CircuitBreaker({ failureThreshold: 1, resetTimeout: 1000 });

  
  try {
    await cb.execute(async () => { throw new Error('fail'); });
  } catch (error) {
    
  }

  console.assert(cb.state === 'OPEN', 'circuit should be open');

  
  try {
    await cb.execute(() => Promise.resolve('should not execute'));
    console.assert(false, 'should have failed fast');
  } catch (error) {
    console.assert(error.message.includes('Circuit breaker is OPEN'), 'should fail fast with correct message');
    console.log('✓ Fail fast tests passed');
  }
}, 150);


setTimeout(() => {
  const cb = new CircuitBreaker();
  let successEmitted = false;
  let failureEmitted = false;
  let stateChangeEmitted = false;

  cb.on('success', (data) => {
    successEmitted = true;
    console.assert(data.state === 'CLOSED', 'success event should have correct state');
  });

  cb.on('failure', (data) => {
    failureEmitted = true;
    console.assert(data.error instanceof Error, 'failure event should have error');
    console.assert(data.failureCount === 1, 'failure event should have correct count');
  });

  cb.on('stateChange', (data) => {
    stateChangeEmitted = true;
    console.assert(data.from === 'CLOSED', 'stateChange should have from state');
    console.assert(data.to === 'OPEN', 'stateChange should have to state');
  });

  
  cb.execute(async () => 'success').then(() => {
    console.assert(successEmitted, 'should emit success event');

    
    cb.execute(async () => { throw new Error('fail'); }).catch(() => {
      console.assert(failureEmitted, 'should emit failure event');
      console.assert(stateChangeEmitted, 'should emit stateChange event');
      console.log('✓ Events tests passed');
    });
  });
}, 200);


setTimeout(() => {
  const cb = new CircuitBreaker();
  let stateChanges = 0;

  cb.on('stateChange', () => stateChanges++);

  
  cb.transitionTo('CLOSED');
  console.assert(stateChanges === 0, 'should not emit event for same state transition');

  
  cb.failureCount = 3;
  cb.successCount = 1;
  cb.state = 'HALF_OPEN';
  cb.transitionTo('CLOSED');

  console.assert(cb.failureCount === 0, 'should reset failure count on CLOSED transition');
  console.assert(cb.successCount === 0, 'should reset success count on CLOSED transition');

  
  const before = Date.now();
  cb.transitionTo('OPEN');
  const after = Date.now();

  console.assert(cb.nextAttempt >= before + cb.resetTimeout, 'should set nextAttempt on OPEN transition');
  console.assert(cb.nextAttempt <= after + cb.resetTimeout, 'nextAttempt should be reasonable');

  console.log('✓ State transition tests passed');
}, 300);

setTimeout(() => {
  console.log('All CircuitBreaker console.assert tests completed!');
}, 500);
