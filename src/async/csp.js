

/**
 * Creates a Channel for Communicating Sequential Processes (CSP).
 * Allows decoupled communication between asynchronous producers and consumers.
 */
export function createChannel() {
  
  const buffer = [];
  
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
        const result = await new Promise(resolve => {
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
    }
  };
}
