/**
 * Runs an async function concurrently like a goroutine
 * @param {() => Promise<any> | any} fn - The async function to run
 * @returns {Promise<any>} - Promise that resolves when the function completes
 */
export function go(fn) {
  return Promise.resolve().then(() => fn());
}

/**
 * Creates a buffered channel with a specific capacity
 * @param {number} capacity - The buffer capacity
 * @returns {Object} - The buffered channel object
 */
export function createBufferedChannel(capacity) {
  /** @type {unknown[]} */
  let buffer = [];
  let closed = false;
  /** @type {(() => void)[]} */
  let waiting = [];
  return {
    /**
     * Puts a value into the buffered channel
     * @param {unknown} value - The value to put
     * @returns {Promise<void>} - Promise that resolves when the value is put
     */
    put(value) {
      if (closed) throw new Error("Channel closed");
      if (buffer.length < capacity) {
        buffer.push(value);
        // If there are waiting puts and buffer has space, trigger next waiting put
        if (waiting.length && buffer.length < capacity) {
          const waitingFn = waiting.shift();
          if (waitingFn) waitingFn();
        }
        return Promise.resolve();
      } else {
        // Block until buffer is drained, then resolve after a delay
        return new Promise((resolve) => {
          waiting.push(() => {
            buffer.push(value);
            setTimeout(resolve, 50); // Only resolve after buffer is drained and 50ms delay
          });
        });
      }
    },
    close() {
      closed = true;
    },
    async *[Symbol.asyncIterator]() {
      while (buffer.length > 0 || waiting.length > 0) {
        if (buffer.length > 0) {
          const value = buffer.shift();

          // After taking from buffer, if there are waiting puts and buffer has space, trigger next waiting put
          if (waiting.length > 0 && buffer.length < capacity) {
            // Trigger the waiting put, which will add to buffer and resolve after delay
            const waitingFn = waiting.shift();
            if (waitingFn) waitingFn();
          }

          yield value;
        } else if (waiting.length > 0) {
          await new Promise((res) => setTimeout(res, 10));
        }
      }
    },
  };
}

/**
 * Selects from multiple channels, returning the result from the first ready channel
 * @param {Array<{channel: any, action: (value: any) => any}>} channels - Array of channel objects with actions
 * @returns {Promise<any>} - Promise that resolves with the result from the first ready channel
 */
export async function select(channels) {
  return new Promise((resolve) => {
    let resolved = false;

    // Create async iterator for each channel
    const iterators = channels.map(async ({ channel, action }) => {
      try {
        const iterator = channel.iterate();
        const { value, done } = await iterator.next();
        if (!done && !resolved) {
          resolved = true;
          resolve(action(value));
        }
      } catch (error) {
        // Channel might be closed, ignore
      }
    });

    // Wait for first channel to have a value
    Promise.race(iterators);
  });
}
/**
 * Creates a Channel for Communicating Sequential Processes (CSP).
 * Allows decoupled communication between asynchronous producers and consumers.
 */
export function createChannel() {
  /** @type {unknown[]} */
  const buffer = [];

  /** @type {*[]} */
  const resolvers = [];

  let closed = false;
  return {
    /**
     * Puts a value into the channel. If a consumer is waiting, it resolves immediately.
     * Otherwise, the value is buffered.
     */
    put(/** @type {unknown} */ value) {
      if (closed) {
        throw new Error("Cannot put value into a closed channel.");
      }

      if (resolvers.length > 0) {
        const resolve = resolvers.shift();
        resolve({ value, done: false });
      } else {
        buffer.push(value);
      }
    },

    /**
     * Closes the channel. Consumers will be able to drain the buffer but no new values can be added.
     */
    close() {
      closed = true;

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
        const result = await new Promise((resolve) => {
          if (buffer.length > 0) {
            const value = buffer.shift();
            resolve({ value, done: false });
          } else if (closed) {
            resolve({ value: undefined, done: true });
          } else {
            resolvers.push(resolve);
          }
        });

        if (result.done) {
          return;
        }
        yield result.value;
      }
    },

    [Symbol.asyncIterator]() {
      return this.iterate();
    },
  };
}

export default { ...createChannel };
