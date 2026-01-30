/**
 * @template T
 * @typedef {Object} Observer
 * @property {(value: T) => void} [next] - Called when the observable emits a value
 * @property {(error: any) => void} [error] - Called when the observable encounters an error
 * @property {() => void} [complete] - Called when the observable completes
 */

/**
 * @typedef {Object} Subscription
 * @property {() => void} unsubscribe - Function to unsubscribe from the observable
 */

/**
 * A lightweight implementation of the Observable pattern.
 * Allows for reactive programming and transformation of asynchronous data streams.
 * @template T
 */
export class Observable {
  /**
   * @param {(observer: Observer<T>) => (() => void) | void} subscribeFn
   *    The function that defines how the observable emits values. It receives an observer object.
   *    It should return a cleanup function (unsubscribe).
   */
  constructor(subscribeFn) {
    this._subscribe = subscribeFn;
  }

  /**
   * Subscribes to the observable stream.
   * @param {Observer<T> | ((value: T) => void)} observerOrNext - Observer object or next function
   * @param {(error: any) => void} [error] - Error handler function
   * @param {() => void} [complete] - Complete handler function
   * @returns {Subscription} Subscription object with unsubscribe method
   */
  subscribe(observerOrNext, error, complete) {
    const observer = this.normalizeObserver(observerOrNext, error, complete);
    let isUnsubscribed = false;
    /** @type {(() => void) | void} */
    let cleanup;

    const safeObserver = {
      /**
       * @param {T} value
       */
      next: (value) => {
        if (!isUnsubscribed && observer.next) {
          try {
            observer.next(value);
          } catch (/** @type {any} */ err) {
            console.error("Error in observable next handler:", err);
          }
        }
      },
      /**
       * @param {any} err
       */
      error: (err) => {
        if (!isUnsubscribed) {
          isUnsubscribed = true;
          if (observer.error) observer.error(err);
          else console.error("Uncaught error in observable:", err);
          if (cleanup) cleanup();
        }
      },
      complete: () => {
        if (!isUnsubscribed) {
          isUnsubscribed = true;
          if (observer.complete) observer.complete();
          if (cleanup) cleanup();
        }
      },
    };

    setTimeout(() => {
      if (!isUnsubscribed) {
        try {
          cleanup = this._subscribe(safeObserver);
        } catch (err) {
          safeObserver.error(err);
        }
      }
    }, 0);

    return {
      unsubscribe: () => {
        if (!isUnsubscribed) {
          isUnsubscribed = true;
          if (cleanup) cleanup();
        }
      },
    };
  }

  /**
   * Normalize observer parameters
   * @param {Observer<T> | ((value: T) => void)} observerOrNext - Observer object or next function
   * @param {(error: any) => void} [error] - Error handler function
   * @param {() => void} [complete] - Complete handler function
   * @returns {Observer<T>} Normalized observer object
   */
  normalizeObserver(observerOrNext, error, complete) {
    if (typeof observerOrNext === "object" && observerOrNext !== null) {
      return observerOrNext;
    }
    return {
      next: observerOrNext,
      error: error,
      complete: complete,
    };
  }

  /**
   * Applies operators to the observable stream (Functional style).
   * @param {...((source: any) => any)} operators - Observable operators
   * @returns {any} New observable with operators applied
   */
  pipe(...operators) {
    return /** @type {any} */ (
      operators.reduce((source, operator) => operator(source), this)
    );
  }

  /**
   * Maps values emitted by the observable.
   * @template U
   * @param {(value: T) => U} transformFn - Function to transform values
   * @returns {Observable<U>} New observable with transformed values
   */
  map(transformFn) {
    return map(transformFn)(this);
  }

  /**
   * Filters values emitted by the observable.
   * @param {(value: T) => boolean} predicateFn - Function to test values
   * @returns {Observable<T>} New observable with filtered values
   */
  filter(predicateFn) {
    return filter(predicateFn)(this);
  }

  /**
   * Takes only the first n values from the observable.
   * @param {number} count - Number of values to take
   * @returns {Observable<T>} New observable with limited values
   */
  take(count) {
    return take(count)(this);
  }

  /**
   * Creates an observable from an async iterator (e.g., GenX async generators) or sync iterator.
   * @template U
   * @param {AsyncIterable<U> | Iterable<U>} iterator - The iterator to convert
   * @returns {Observable<U>} Observable that emits values from the iterator
   */
  static fromIterator(iterator) {
    return new Observable((observer) => {
      let isCancelled = false;

      (async () => {
        try {
          for await (const value of iterator) {
            if (isCancelled) break;
            observer.next?.(value);
          }

          if (!isCancelled) {
            observer.complete?.();
          }
        } catch (error) {
          if (!isCancelled) {
            observer.error?.(error);
          }
        }
      })();

      return () => {
        isCancelled = true;

        if (
          iterator &&
          typeof (/** @type {any} */ (iterator).return) === "function"
        ) {
          /** @type {any} */ (iterator).return();
        }
      };
    });
  }

  /**
   * Creates an observable from DOM events.
   * @template U
   * @param {EventTarget} target - The event target
   * @param {string} eventName - Name of the event to listen for
   * @returns {Observable<U>} Observable that emits DOM events
   */
  static fromEvent(target, eventName) {
    return new Observable((observer) => {
      /**
       * @param {any} event
       */
      const handler = (event) => observer.next?.(event);
      target.addEventListener(eventName, handler);

      return () => {
        target.removeEventListener(eventName, handler);
      };
    });
  }

  /**
   * Creates an observable from an array
   * @template U
   * @param {U[]} array - Array to convert to observable
   * @returns {Observable<U>} Observable that emits array values
   */
  static from(array) {
    return new Observable((observer) => {
      let isCancelled = false;

      setTimeout(() => {
        if (isCancelled) return;
        try {
          for (const value of array) {
            if (isCancelled) break;
            observer.next?.(value);
          }
          if (!isCancelled) {
            observer.complete?.();
          }
        } catch (error) {
          if (!isCancelled) {
            observer.error?.(error);
          }
        }
      }, 0);

      return () => {
        isCancelled = true;
      };
    });
  }

  /**
   * Creates an observable that emits a single value
   * @template U
   * @param {U} value - Value to emit
   * @returns {Observable<U>} Observable that emits the value
   */
  static of(value) {
    return new Observable((observer) => {
      let isCancelled = false;

      setTimeout(() => {
        if (!isCancelled) {
          observer.next?.(value);
          observer.complete?.();
        }
      }, 0);

      return () => {
        isCancelled = true;
      };
    });
  }

  /**
   * Creates an observable that completes immediately without emitting values
   * @template U
   * @returns {Observable<U>} Empty observable
   */
  static empty() {
    return new Observable((observer) => {
      setTimeout(() => {
        observer.complete?.();
      }, 0);

      return () => {};
    });
  }

  /**
   * Creates an observable that never emits values or completes
   * @template U
   * @returns {Observable<U>} Never-ending observable
   */
  static never() {
    return new Observable(() => {
      return () => {};
    });
  }
}

/**
 * Operator: Maps values emitted by the source observable.
 * @template T, U
 * @param {(value: T) => U} transformFn - Function to transform values
 * @returns {(source: Observable<T>) => Observable<U>} Operator function
 */
export const map = (transformFn) => (source) => {
  return new Observable((observer) => {
    const subscription = source.subscribe({
      /**
       * @param {any} value
       */
      next: (value) => {
        try {
          observer.next?.(transformFn(value));
        } catch (error) {
          observer.error?.(error);
        }
      },
      /**
       * @param {any} err
       */
      error: (err) => observer.error?.(err),
      complete: () => observer.complete?.(),
    });

    return subscription.unsubscribe;
  });
};

/**
 * Operator: Filters values emitted by the source observable.
 * @template T
 * @param {(value: T) => boolean} predicateFn - Function to test values
 * @returns {(source: Observable<T>) => Observable<T>} Operator function
 */
export const filter = (predicateFn) => (source) => {
  return new Observable((observer) => {
    const subscription = source.subscribe({
      /**
       * @param {any} value
       */
      next: (value) => {
        try {
          if (predicateFn(value)) {
            observer.next?.(value);
          }
        } catch (error) {
          observer.error?.(error);
        }
      },
      /**
       * @param {any} err
       */
      error: (err) => observer.error?.(err),
      complete: () => observer.complete?.(),
    });

    return subscription.unsubscribe;
  });
};

/**
 * Operator: Takes only the first n values from the source observable.
 * @template T
 * @param {number} count - Number of values to take
 * @returns {(source: Observable<T>) => Observable<T>} Operator function
 */
export const take = (count) => (source) => {
  return new Observable((observer) => {
    let taken = 0;
    let isCompleted = false;

    const subscription = source.subscribe({
      /**
       * @param {any} value
       */
      next: (value) => {
        if (taken < count && !isCompleted) {
          observer.next?.(value);
          taken++;

          if (taken >= count) {
            isCompleted = true;
            observer.complete?.();
            subscription.unsubscribe();
          }
        }
      },
      /**
       * @param {any} err
       */
      error: (err) => {
        if (!isCompleted) {
          observer.error?.(err);
        }
      },
      complete: () => {
        if (!isCompleted) {
          observer.complete?.();
        }
      },
    });

    return subscription.unsubscribe;
  });
};
