/**
 * @file observable.test.js - Unit Tests for Observable
 * @description Node.js unit tests using node:test and node:assert
 */

import assert from 'node:assert';
import { describe, test } from 'node:test';
import { Observable } from './observable.js';

describe('Observable', () => {
  describe('constructor', () => {
    test('should create observable with subscribe function', () => {
      const subscribeFn = (observer) => {
        observer.next('test');
        return () => { };
      };

      const observable = new Observable(subscribeFn);
      assert.ok(observable instanceof Observable);
      assert.strictEqual(typeof observable._subscribe, 'function');
    });
  });

  describe('subscribe method', () => {
    test('should subscribe with observer object', (t, done) => {
      const observable = new Observable((observer) => {
        observer.next('hello');
        observer.complete();
        return () => { };
      });

      let receivedValue;
      let completed = false;

      const subscription = observable.subscribe({
        next: (value) => {
          receivedValue = value;
        },
        complete: () => {
          completed = true;
          
          setTimeout(() => {
            assert.strictEqual(receivedValue, 'hello');
            assert.strictEqual(completed, true);
            done();
          }, 10);
        }
      });

      assert.ok(subscription);
      assert.strictEqual(typeof subscription.unsubscribe, 'function');
    });

    test('should subscribe with next function only', (t, done) => {
      const observable = new Observable((observer) => {
        observer.next('world');
        return () => { };
      });

      let receivedValue;
      const subscription = observable.subscribe((value) => {
        receivedValue = value;
        setTimeout(() => {
          assert.strictEqual(receivedValue, 'world');
          done();
        }, 10);
      });

      assert.ok(subscription);
    });

    test('should handle errors in subscribe function', (t, done) => {
      const observable = new Observable((observer) => {
        throw new Error('Subscribe error');
      });

      let errorReceived;
      observable.subscribe({
        error: (err) => {
          errorReceived = err;
          setTimeout(() => {
            assert.ok(errorReceived instanceof Error);
            assert.strictEqual(errorReceived.message, 'Subscribe error');
            done();
          }, 10);
        }
      });
    });

    test('should handle errors in observer next', (t, done) => {
      const observable = new Observable((observer) => {
        observer.next('test');
        return () => { };
      });

      
      const originalError = console.error;
      let errorLogged = false;
      console.error = (...args) => {
        if (args[0].includes('Error in observable next handler')) {
          errorLogged = true;
        }
      };

      observable.subscribe({
        next: () => {
          throw new Error('Next handler error');
        }
      });

      setTimeout(() => {
        console.error = originalError;
        assert.ok(errorLogged);
        done();
      }, 20);
    });

    test('should unsubscribe properly', (t, done) => {
      let cleanupCalled = false;

      const observable = new Observable((observer) => {
        const timer = setTimeout(() => {
          observer.next('delayed');
        }, 30);

        return () => {
          cleanupCalled = true;
          clearTimeout(timer);
        };
      });

      let valueReceived = false;
      const subscription = observable.subscribe((value) => {
        valueReceived = true;
      });

      
      setTimeout(() => {
        subscription.unsubscribe();

        
        setTimeout(() => {
          assert.strictEqual(valueReceived, false);
          
          done();
        }, 60);
      }, 5);
    }); test('should handle complete', (t, done) => {
      const observable = new Observable((observer) => {
        observer.next('first');
        observer.complete();
        observer.next('second'); 
        return () => { };
      });

      let values = [];
      let completed = false;

      observable.subscribe({
        next: (value) => values.push(value),
        complete: () => {
          completed = true;
          setTimeout(() => {
            assert.deepStrictEqual(values, ['first']);
            assert.strictEqual(completed, true);
            done();
          }, 10);
        }
      });
    });
  });

  describe('static methods', () => {
    test('should create observable from array', (t, done) => {
      const values = [1, 2, 3];
      const observable = Observable.from(values);

      let receivedValues = [];
      let completed = false;

      observable.subscribe({
        next: (value) => receivedValues.push(value),
        complete: () => {
          completed = true;
          assert.deepStrictEqual(receivedValues, [1, 2, 3]);
          assert.strictEqual(completed, true);
          done();
        }
      });
    });

    test('should create observable from single value', (t, done) => {
      const observable = Observable.of('single');

      let receivedValue;
      let completed = false;

      observable.subscribe({
        next: (value) => receivedValue = value,
        complete: () => {
          completed = true;
          assert.strictEqual(receivedValue, 'single');
          assert.strictEqual(completed, true);
          done();
        }
      });
    });

    test('should create empty observable', (t, done) => {
      const observable = Observable.empty();

      let nextCalled = false;
      let completed = false;

      observable.subscribe({
        next: () => nextCalled = true,
        complete: () => {
          completed = true;
          assert.strictEqual(nextCalled, false);
          assert.strictEqual(completed, true);
          done();
        }
      });
    });

    test('should create never observable', (t, done) => {
      const observable = Observable.never();

      let nextCalled = false;
      let completed = false;
      let errorCalled = false;

      observable.subscribe({
        next: () => nextCalled = true,
        error: () => errorCalled = true,
        complete: () => completed = true
      });

      
      setTimeout(() => {
        assert.strictEqual(nextCalled, false);
        assert.strictEqual(completed, false);
        assert.strictEqual(errorCalled, false);
        done();
      }, 50);
    });
  });

  describe('transformation operators', () => {
    test('should map values', (t, done) => {
      const observable = Observable.from([1, 2, 3]);
      const mapped = observable.map(x => x * 2);

      let receivedValues = [];
      mapped.subscribe({
        next: (value) => receivedValues.push(value),
        complete: () => {
          assert.deepStrictEqual(receivedValues, [2, 4, 6]);
          done();
        }
      });
    });

    test('should filter values', (t, done) => {
      const observable = Observable.from([1, 2, 3, 4, 5]);
      const filtered = observable.filter(x => x % 2 === 0);

      let receivedValues = [];
      filtered.subscribe({
        next: (value) => receivedValues.push(value),
        complete: () => {
          assert.deepStrictEqual(receivedValues, [2, 4]);
          done();
        }
      });
    });

    test('should take limited values', (t, done) => {
      const observable = Observable.from([1, 2, 3, 4, 5]);
      const taken = observable.take(3);

      let receivedValues = [];
      let completed = false;

      taken.subscribe({
        next: (value) => receivedValues.push(value),
        complete: () => {
          completed = true;
          assert.deepStrictEqual(receivedValues, [1, 2, 3]);
          assert.strictEqual(completed, true);
          done();
        }
      });
    });
  });
});
