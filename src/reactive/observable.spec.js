/**
 * @file observable.spec.js - Console Assert Tests for Observable
 * @description Console assert tests using console.assert
 */

import { Observable } from './observable.js';

console.log('Running Observable console.assert tests...');


(() => {
  const subscribeFn = (observer) => {
    observer.next('test');
    return () => { };
  };

  const observable = new Observable(subscribeFn);
  console.assert(observable instanceof Observable, 'should create observable instance');
  console.assert(typeof observable._subscribe === 'function', 'should have subscribe function');
  console.log('✓ Constructor tests passed');
})();


setTimeout(() => {
  const observable = new Observable((observer) => {
    observer.next('hello');
    observer.complete();
    return () => { };
  });

  let receivedValue;
  let completed = false;

  observable.subscribe({
    next: (value) => {
      receivedValue = value;
    },
    complete: () => {
      completed = true;
      setTimeout(() => {
        console.assert(receivedValue === 'hello', 'should receive correct value');
        console.assert(completed === true, 'should complete');
        console.log('✓ Subscribe with observer tests passed');
      }, 5);
    }
  });
}, 10);


setTimeout(() => {
  const observable = new Observable((observer) => {
    observer.next('world');
    return () => { };
  });

  let receivedValue;
  observable.subscribe((value) => {
    receivedValue = value;
    setTimeout(() => {
      console.assert(receivedValue === 'world', 'should receive value with next function');
      console.log('✓ Subscribe with next function tests passed');
    }, 5);
  });
}, 20);


setTimeout(() => {
  const observable = new Observable((observer) => {
    throw new Error('Subscribe error');
  });

  let errorReceived;
  observable.subscribe({
    error: (err) => {
      errorReceived = err;
      setTimeout(() => {
        console.assert(errorReceived instanceof Error, 'should receive error');
        console.assert(errorReceived.message === 'Subscribe error', 'should have correct error message');
        console.log('✓ Error handling tests passed');
      }, 5);
    }
  });
}, 30);


setTimeout(() => {
  
  const observable = Observable.from([1, 2, 3]);
  let receivedValues = [];
  let completed = false;

  observable.subscribe({
    next: (value) => receivedValues.push(value),
    complete: () => {
      completed = true;
      console.assert(JSON.stringify(receivedValues) === JSON.stringify([1, 2, 3]), 'should emit array values');
      console.assert(completed === true, 'should complete from array');
      console.log('✓ Static from() tests passed');
    }
  });
}, 50);


setTimeout(() => {
  const observable = Observable.of('single');
  let receivedValue;
  let completed = false;

  observable.subscribe({
    next: (value) => receivedValue = value,
    complete: () => {
      completed = true;
      console.assert(receivedValue === 'single', 'should emit single value');
      console.assert(completed === true, 'should complete of');
      console.log('✓ Static of() tests passed');
    }
  });
}, 70);


setTimeout(() => {
  const observable = Observable.empty();
  let nextCalled = false;
  let completed = false;

  observable.subscribe({
    next: () => nextCalled = true,
    complete: () => {
      completed = true;
      console.assert(nextCalled === false, 'empty should not call next');
      console.assert(completed === true, 'empty should complete');
      console.log('✓ Static empty() tests passed');
    }
  });
}, 90);


setTimeout(() => {
  const observable = Observable.from([1, 2, 3]);
  const mapped = observable.map(x => x * 2);

  let receivedValues = [];
  mapped.subscribe({
    next: (value) => receivedValues.push(value),
    complete: () => {
      console.assert(JSON.stringify(receivedValues) === JSON.stringify([2, 4, 6]), 'should map values');
      console.log('✓ Map operator tests passed');
    }
  });
}, 110);

setTimeout(() => {
  const observable = Observable.from([1, 2, 3, 4, 5]);
  const filtered = observable.filter(x => x % 2 === 0);

  let receivedValues = [];
  filtered.subscribe({
    next: (value) => receivedValues.push(value),
    complete: () => {
      console.assert(JSON.stringify(receivedValues) === JSON.stringify([2, 4]), 'should filter values');
      console.log('✓ Filter operator tests passed');
    }
  });
}, 130);

setTimeout(() => {
  const observable = Observable.from([1, 2, 3, 4, 5]);
  const taken = observable.take(3);

  let receivedValues = [];
  let completed = false;

  taken.subscribe({
    next: (value) => receivedValues.push(value),
    complete: () => {
      completed = true;
      console.assert(JSON.stringify(receivedValues) === JSON.stringify([1, 2, 3]), 'should take limited values');
      console.assert(completed === true, 'should complete after taking');
      console.log('✓ Take operator tests passed');
    }
  });
}, 150);

setTimeout(() => {
  console.log('All Observable console.assert tests completed!');
}, 200);
