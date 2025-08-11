// src/helpers.js

/**
 * Executes a function within a Promise chain, capturing both synchronous and asynchronous errors.
 * Emulates the behavior of the proposed Promise.try.
 * @param {Function} fn - The function to execute.
 * @returns {Promise<any>} A promise resolving to the function's result or rejecting if an error occurs.
 */
export function tryAsync(fn) {
  // Ensures that even synchronous errors thrown in fn are caught by the Promise chain.
  return new Promise(resolve => resolve(fn()));
}

/**
 * A simple string-based EventEmitter for decoupled communication.
 * Uses Map and Set for efficient listener management.
 */
export class Emitter {
  constructor() {
    // Map<string (eventName), Set<Function (callback)>>
    this.listeners = new Map();
  }

  /**
   * Subscribes a callback to an event.
   */
  on(eventName, callback) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName).add(callback);
  }

  /**
   * Unsubscribes a callback from an event.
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
   */
  emit(eventName, payload) {
    const listeners = this.listeners.get(eventName);
    if (listeners) {
      for (const callback of listeners) {
        // Execute callback asynchronously to prevent blocking the emitter
        tryAsync(() => callback(payload)).catch(error => {
          console.error(`Error in Emitter callback for event ${eventName}:`, error);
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
    // WeakMap<object (target), Map<string (eventName), Set<Function (callback)>>>
    this.listeners = new WeakMap();
  }

  /**
   * Subscribes a callback to an event on a specific target object.
   */
  on(target, eventName, callback) {
    if (typeof target !== 'object' || target === null) {
      throw new TypeError("EventBus target must be an object.");
    }

    if (!this.listeners.has(target)) {
      this.listeners.set(target, new Map());
    }
    const targetListeners = this.listeners.get(target);

    if (!targetListeners.has(eventName)) {
      targetListeners.set(eventName, new Set());
    }
    targetListeners.get(eventName).add(callback);
  }

  /**
  * Unsubscribes a callback from an event on a specific target object.
  */
  off(target, eventName, callback) {
    const targetListeners = this.listeners.get(target);
    if (targetListeners?.has(eventName)) {
      const callbacks = targetListeners.get(eventName);
      callbacks.delete(callback);
      if (callbacks.size === 0) {
        targetListeners.delete(eventName);
      }
    }
  }

  /**
   * Emits an event for a specific target object.
   */
  emit(target, eventName, payload) {
    const targetListeners = this.listeners.get(target);
    if (targetListeners?.has(eventName)) {
      for (const callback of targetListeners.get(eventName)) {
        // Execute callback asynchronously
        tryAsync(() => callback(payload)).catch(error => {
          console.error(`Error in EventBus callback for event ${eventName} on target:`, target, error);
        });
      }
    }
  }
}

/**
 * Feature detection helpers for graceful degradation (v5 requirement).
 */
export const BrowserSupport = {
  isWorkerSupported: () => typeof Worker !== 'undefined',
  isIndexedDBSupported: () => typeof window !== 'undefined' && 'indexedDB' in window,
  isCryptoSupported: () => typeof window !== 'undefined' && window.crypto && window.crypto.subtle,
  isMutationObserverSupported: () => typeof MutationObserver !== 'undefined',
  isRAFSupported: () => typeof requestAnimationFrame !== 'undefined',
};
