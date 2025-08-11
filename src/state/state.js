// src/state/state.js

/**
 * Creates a finite state machine using a generator.
 * @param {object} transitions - An object defining the state transitions.
 *    Keys are state names, values are objects where keys are action types and values are the next state.
 * @param {string} initialState - The starting state.
 * @yields {string} The current state.
 */
export function* stateMachine(transitions, initialState) {
  let currentState = initialState;

  // Validate initial state
  if (!transitions[currentState]) {
      throw new Error(`Initial state "${initialState}" is not defined in transitions.`);
  }

  while (true) {
    // Yield the current state and wait for the next action (sent via .next(action))
    const action = yield currentState;

    if (!action || typeof action.type !== 'string') {
        // Allow pausing or simple iteration without valid actions, but warn if action is malformed
        if (action !== undefined && action !== null) {
            console.warn("Received invalid action format. Expected { type: string }.");
        }
        continue;
    }

    // Determine the next state based on the current state and the action type
    // Use optional chaining for robust lookup
    const nextState = transitions[currentState]?.[action.type];

    if (nextState && transitions[nextState]) {
      currentState = nextState;
    } else {
        // Handle invalid transitions
        console.warn(`Invalid transition: State '${currentState}' cannot transition via action '${action.type}'`);
    }
  }
}

/**
 * Creates a reactive state management system using a Proxy and a generator.
 * (V6 Update: Enhanced to properly support multiple subscribers).
 * @param {object} initialState - The initial state object.
 * @returns {{state: Proxy, updates: Generator<object, void, object>, subscribe: (listener: Function) => Function}}
 */
export function createReactiveState(initialState) {
  let internalState = { ...initialState };
  const listeners = new Set(); // Added for robust subscription pattern

  // The generator function that manages the state updates
  function* updateGenerator() {
    while (true) {
      // Yield the current state and wait for the next update
      const newState = yield internalState;
      // Only update if a new state object was provided
      if (newState && newState !== internalState) {
        internalState = newState;
        // Notify subscribers (V6 enhancement)
        for (const listener of listeners) {
            try {
                listener(internalState);
            } catch (e) {
                console.error("Error in reactive state listener:", e);
            }
        }
      }
    }
  }

  const updates = updateGenerator();
  // Prime the generator to the first yield
  updates.next();

  // The Proxy handler intercepts 'set' operations
  const handler = {
    set(target, property, value) {
      // Check if the value actually changed to avoid unnecessary updates
      if (Reflect.get(target, property) === value) {
          return true;
      }

      // Apply the change
      const success = Reflect.set(target, property, value);

      if (success) {
        // Create the new state object immutably (shallow copy)
        const newState = { ...target };

        // Push the new state into the generator (which also notifies listeners)
        updates.next(newState);
      }
      return success;
    },
    // Note: This implementation provides shallow reactivity.
  };

  // Create the proxied state object. We proxy a copy of the initial state.
  const state = new Proxy({ ...initialState }, handler);

  /**
   * Subscribes a listener function to state changes (V6 enhancement).
   * @returns {Function} An unsubscribe function.
   */
  const subscribe = (listener) => {
    listeners.add(listener);
    // Optionally emit current state immediately upon subscription
    // listener(internalState);
    return () => listeners.delete(listener);
  };

  return { state, updates, subscribe };
}
