// src/resilience/circuitBreaker.js
import { Emitter } from '../core/helpers.js';

const State = {
  CLOSED: 'CLOSED',   // Normal operation
  OPEN: 'OPEN',       // Failing fast, waiting for timeout
  HALF_OPEN: 'HALF_OPEN', // Timeout expired, trying limited requests
};

/**
 * Implements the Circuit Breaker pattern to prevent repeated failures.
 * Protects resources by temporarily blocking requests when a service is failing.
 */
export class CircuitBreaker extends Emitter {
  /**
   * @param {object} options
   * @param {number} options.failureThreshold - Number of failures before opening the circuit.
   * @param {number} options.resetTimeout - Time in ms to wait before attempting to close the circuit (HALF_OPEN state).
   * @param {number} options.successThreshold - Number of successes in HALF_OPEN state required to close the circuit.
   */
  constructor(options = {}) {
    super();
    this.failureThreshold = options.failureThreshold || 5;
    this.resetTimeout = options.resetTimeout || 30000; // 30 seconds
    this.successThreshold = options.successThreshold || 2; // Require 2 successes in HALF_OPEN

    this.state = State.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.nextAttempt = 0;
  }

  /**
   * Executes an asynchronous operation protected by the circuit breaker.
   * @param {() => Promise<T>} operation - The function to execute.
   * @returns {Promise<T>} The result of the operation or rejects if the circuit is open.
   */
  async execute(operation) {
    if (this.state === State.OPEN) {
      if (Date.now() < this.nextAttempt) {
        const error = new Error('Circuit breaker is OPEN. Failing fast.');
        this.emit('rejected', { error, state: this.state });
        throw error;
      }
      // Timeout reached, transition to HALF_OPEN
      this.transitionTo(State.HALF_OPEN);
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure(error);
      throw error;
    }
  }

  onSuccess() {
    this.failureCount = 0;

    if (this.state === State.HALF_OPEN) {
      this.successCount++;
      if (this.successCount >= this.successThreshold) {
        this.transitionTo(State.CLOSED);
      }
    }
    this.emit('success', { state: this.state, successCount: this.successCount });
  }

  onFailure(error) {
    this.failureCount++;

    if (this.state === State.HALF_OPEN) {
        // Failed during trial period, reopen immediately
        this.transitionTo(State.OPEN);
    } else if (this.failureCount >= this.failureThreshold) {
        // Threshold reached in CLOSED state, open the circuit
        this.transitionTo(State.OPEN);
    }
    this.emit('failure', { error, state: this.state, failureCount: this.failureCount });
  }

  transitionTo(newState) {
    if (this.state === newState) return;

    const oldState = this.state;
    this.state = newState;

    if (newState === State.OPEN) {
      this.nextAttempt = Date.now() + this.resetTimeout;
      this.successCount = 0; // Reset success count when opening
    } else if (newState === State.CLOSED) {
        // Reset counters when closing
        this.failureCount = 0;
        this.successCount = 0;
    }

    this.emit('stateChange', { from: oldState, to: newState });
    console.log(`[CircuitBreaker] Transitioned from ${oldState} to ${newState}`);
  }
}
