// src/async/csp.js

/**
 * Creates a Channel for Communicating Sequential Processes (CSP).
 * Allows decoupled communication between asynchronous producers and consumers.
 */
export function createChannel() {
  // Buffer stores values put into the channel when no consumer is waiting.
  const buffer = [];
  // Resolvers stores the resolve functions of consumers waiting for a value.
  const resolvers = [];
  let closed = false;

  return {
    /**
     * Puts a value into the channel. If a consumer is waiting, it resolves immediately.
     * Otherwise, the value is buffered.
     */
    put(value) {
      if (closed) {
        throw new Error("Cannot put value into a closed channel.");
      }

      if (resolvers.length > 0) {
        // A consumer is waiting, resolve their promise immediately
        const resolve = resolvers.shift();
        resolve({ value, done: false });
      } else {
        // No consumer waiting, buffer the value
        buffer.push(value);
      }
    },

    /**
     * Closes the channel. Consumers will be able to drain the buffer but no new values can be added.
     */
    close() {
      closed = true;
      // Notify any pending resolvers that the channel is closed (only if the buffer is empty)
      while (resolvers.length > 0 && buffer.length === 0) {
        resolvers.shift()({ value: undefined, done: true });
      }
    },

    /**
     * Creates an async iterator to consume values from the channel.
     * Pauses execution until a value is available.
     */
    async *iterate() {
      while (true) {
        const result = await new Promise(resolve => {
          if (buffer.length > 0) {
            // Values available in buffer, resolve immediately
            const value = buffer.shift();
            resolve({ value, done: false });

          } else if (closed) {
            // Buffer is empty and channel is closed, resolve as done
            resolve({ value: undefined, done: true });
          } else {
            // Buffer is empty and channel is open, wait for a new value
            resolvers.push(resolve);
          }
        });

        if (result.done) {
          return;
        }
        yield result.value;
      }
    },

    // Alias for iterate()
    [Symbol.asyncIterator]() {
      return this.iterate();
    }
  };
}
