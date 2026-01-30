import { Emitter } from "../utils/events.js";

const State = {
  CLOSED: "CLOSED",
  OPEN: "OPEN",
  HALF_OPEN: "HALF_OPEN",
};

/**
 * Implements the Circuit Breaker pattern to prevent repeated failures.
 * Protects resources by temporarily blocking requests when a service is failing.
 */
export class CircuitBreaker extends Emitter {
  /**
   * @param {{ failureThreshold?: number, resetTimeout?: number, successThreshold?: number }} [options]
   */
  constructor(
    options = { failureThreshold: 5, resetTimeout: 30000, successThreshold: 2 },
  ) {
    super();
    this.failureThreshold = options.failureThreshold || 5;
    this.resetTimeout = options.resetTimeout || 30000;
    this.successThreshold = options.successThreshold || 2;

    this.state = State.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.nextAttempt = 0;
  }

  /**
   * Executes an asynchronous operation protected by the circuit breaker.
   * @template T
   * @param {() => Promise<T>} operation - The function to execute.
   * @returns {Promise<T>} The result of the operation or rejects if the circuit is open.
   */
  async execute(operation) {
    if (this.state === State.OPEN) {
      if (Date.now() < this.nextAttempt) {
        const error = new Error("Circuit breaker is OPEN. Failing fast.");
        this.emit("rejected", { error, state: this.state });
        throw error;
      }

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
    this.emit("success", {
      state: this.state,
      successCount: this.successCount,
    });
  }

  /**
   * Handles a failure by updating failure count and potentially opening the circuit.
   * @param {any} error - The error that caused the failure.
   */
  onFailure(error) {
    this.failureCount++;

    if (this.state === State.HALF_OPEN) {
      this.transitionTo(State.OPEN);
    } else if (this.failureCount >= this.failureThreshold) {
      this.transitionTo(State.OPEN);
    }
    this.emit("failure", {
      error,
      state: this.state,
      failureCount: this.failureCount,
    });
  }

  /**
   * Transitions the circuit breaker to a new state.
   * @param {string} newState - The new state to transition to.
   */
  transitionTo(newState) {
    if (this.state === newState) return;

    const oldState = this.state;
    this.state = newState;

    if (newState === State.OPEN) {
      this.nextAttempt = Date.now() + this.resetTimeout;
      this.successCount = 0;
    } else if (newState === State.CLOSED) {
      this.failureCount = 0;
      this.successCount = 0;
    }

    this.emit("stateChange", { from: oldState, to: newState });
    console.info(
      `[CircuitBreaker] Transitioned from ${oldState} to ${newState}`,
    );
  }
}
