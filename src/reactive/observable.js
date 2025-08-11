// src/reactive/observable.js

/**
 * A lightweight implementation of the Observable pattern.
 * Allows for reactive programming and transformation of asynchronous data streams.
 */
export class Observable {
  /**
   * @param {(observer: {next: Function, error: Function, complete: Function}) => Function | void} subscribeFn
   *    The function that defines how the observable emits values. It receives an observer object.
   *    It should return a cleanup function (unsubscribe).
   */
  constructor(subscribeFn) {
    this._subscribe = subscribeFn;
  }

  /**
   * Subscribes to the observable stream.
   */
  subscribe(observerOrNext, error, complete) {
    const observer = this.normalizeObserver(observerOrNext, error, complete);
    let isUnsubscribed = false;
    let cleanup;

    const safeObserver = {
      next: (value) => {
        if (!isUnsubscribed && observer.next) {
          try {
            observer.next(value);
          } catch (err) {
            console.error("Error in observable next handler:", err);
          }
        }
      },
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

    // Execute the subscription function
    // Use a timeout to ensure subscription happens asynchronously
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

  normalizeObserver(observerOrNext, error, complete) {
    if (typeof observerOrNext === 'object' && observerOrNext !== null) {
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
   */
  pipe(...operators) {
    return operators.reduce((source, operator) => operator(source), this);
  }

  // --- Static Creation Methods ---

  /**
   * Creates an observable from an async iterator (e.g., GenX async generators) or sync iterator.
   */
  static fromIterator(iterator) {
    return new Observable(observer => {
      let isCancelled = false;

      (async () => {
        try {
          // Use for await...of to handle both sync and async iterators
          for await (const value of iterator) {
            if (isCancelled) break;
            observer.next(value);
          }

          if (!isCancelled) {
            observer.complete();
          }

        } catch (error) {
          if (!isCancelled) {
            observer.error(error);
          }
        }
      })();

      // Cleanup function (unsubscribe)
      return () => {
        isCancelled = true;
        // Call return() on the iterator if it supports early termination
        if (iterator && typeof iterator.return === 'function') {
          iterator.return();
        }
      };
    });
  }

  /**
   * Creates an observable from DOM events.
   */
  static fromEvent(target, eventName) {
    return new Observable(observer => {
      const handler = (event) => observer.next(event);
      target.addEventListener(eventName, handler);

      return () => {
        target.removeEventListener(eventName, handler);
      };
    });
  }
}

// --- Pipeable Operators ---

/**
 * Operator: Maps values emitted by the source observable.
 */
export const map = (transformFn) => (source) => {
  return new Observable(observer => {
    return source.subscribe({
      next: (value) => {
        try {
          observer.next(transformFn(value));
        } catch (error) {
          observer.error(error);
        }
      },
      error: (err) => observer.error(err),
      complete: () => observer.complete(),
    });
  });
};

/**
 * Operator: Filters values emitted by the source observable.
 */
export const filter = (predicateFn) => (source) => {
  return new Observable(observer => {
    return source.subscribe({
      next: (value) => {
        try {
          if (predicateFn(value)) {
            observer.next(value);
          }
        } catch (error) {
          observer.error(error);
        }
      },
      error: (err) => observer.error(err),
      complete: () => observer.complete(),
    });
  });
};
