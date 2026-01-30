/**
 * Executes a function within a Promise chain, capturing both synchronous and asynchronous errors.
 * Emulates the behavior of the proposed Promise.try.
 * @template T
 * @param {function(): T|Promise<T>} fn - The function to execute.
 * @returns {Promise<T>} A promise resolving to the function's result or rejecting if an error occurs.
 */
export function tryAsync(fn) {
  return new Promise((resolve) => resolve(fn()));
}

/**
 * A simple string-based EventEmitter for decoupled communication.
 * Uses Map and Set for efficient listener management.
 */
export class Emitter {
  constructor() {
    /** @type {Map<string, Set<Function>>} */
    this.listeners = new Map();
  }

  /**
   * Subscribes a callback to an event.
   * @param {string} eventName
   * @param {Function} callback
   * @returns {void}
   */
  on(eventName, callback) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    const eventListeners = /** @type {Set<Function>} */ (
      this.listeners.get(eventName)
    );
    eventListeners.add(callback);
  }

  /**
   * Unsubscribes a callback from an event.
   * @param {string} eventName
   * @param {Function} callback
   * @returns {void}
   */
  off(eventName, callback) {
    const listeners = this.listeners.get(eventName);
    if (listeners) {
      listeners.delete(callback);
      if (listeners.size === 0) {
        this.listeners.delete(eventName);
      }
    }
  }

  /**
   * Emits an event, calling all subscribed callbacks.
   * @param {string} eventName
   * @param {any} [payload]
   * @returns {void}
   */
  emit(eventName, payload) {
    const listeners = this.listeners.get(eventName);
    if (listeners) {
      for (const callback of listeners) {
        tryAsync(() => callback(payload)).catch((error) => {
          console.error(
            `Error in Emitter callback for event ${eventName}:`,
            error,
          );
        });
      }
    }
  }
}

/**
 * An object-based EventBus using WeakMap for automatic garbage collection of listeners.
 * Ideal for managing events tied to the lifecycle of DOM elements or components.
 */
export class EventBus {
  constructor() {
    /** @type {WeakMap<object, Map<string, Set<Function>>>} */
    this.listeners = new WeakMap();
  }

  /**
   * Subscribes a callback to an event on a specific target object.
   * @param {object} target
   * @param {string} eventName
   * @param {Function} callback
   * @returns {void}
   */
  on(target, eventName, callback) {
    if (typeof target !== "object" || target === null) {
      throw new TypeError("EventBus target must be an object.");
    }

    if (!this.listeners.has(target)) {
      this.listeners.set(target, new Map());
    }
    const targetListeners = /** @type {Map<string, Set<Function>>} */ (
      this.listeners.get(target)
    );

    if (!targetListeners.has(eventName)) {
      targetListeners.set(eventName, new Set());
    }
    const eventListeners = /** @type {Set<Function>} */ (
      targetListeners.get(eventName)
    );
    eventListeners.add(callback);
  }

  /**
   * Unsubscribes a callback from an event on a specific target object.
   * @param {object} target
   * @param {string} eventName
   * @param {Function} callback
   * @returns {void}
   */
  off(target, eventName, callback) {
    const targetListeners = this.listeners.get(target);
    if (targetListeners?.has(eventName)) {
      const callbacks = /** @type {Set<Function>} */ (
        targetListeners.get(eventName)
      );
      callbacks.delete(callback);
      if (callbacks.size === 0) {
        targetListeners.delete(eventName);
      }
    }
  }

  /**
   * Emits an event for a specific target object.
   * @param {object} target
   * @param {string} eventName
   * @param {any} payload
   * @returns {void}
   */
  emit(target, eventName, payload) {
    const targetListeners = this.listeners.get(target);
    if (targetListeners?.has(eventName)) {
      const eventListeners = /** @type {Set<Function>} */ (
        targetListeners.get(eventName)
      );
      for (const callback of eventListeners) {
        tryAsync(() => callback(payload)).catch((error) => {
          console.error(
            `Error in EventBus callback for event ${eventName} on target:`,
            target,
            error,
          );
        });
      }
    }
  }
}
