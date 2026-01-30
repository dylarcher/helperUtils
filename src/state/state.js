/**
 * Creates a finite state machine using a generator.
 * @param {Record<string, Record<string, string>>} transitions - An object defining the state transitions.
 *    Keys are state names, values are objects where keys are action types and values are the next state.
 * @param {string} initialState - The starting state.
 * @yields {string} The current state.
 * @returns {Generator<string, never, {type: string}>}
 */
export function* stateMachine(transitions, initialState) {
  let currentState = initialState;

  if (!(/** @type {Record<string, any>} */ (transitions)[currentState])) {
    throw new Error(
      `Initial state "${initialState}" is not defined in transitions.`,
    );
  }

  while (true) {
    const action = yield currentState;

    if (!action || typeof action.type !== "string") {
      if (action !== undefined && action !== null) {
        console.warn(
          "Received invalid action format. Expected { type: string }.",
        );
      }
      continue;
    }

    const nextState = /** @type {Record<string, any>} */ (transitions)[
      currentState
    ]?.[action.type];

    if (
      nextState &&
      /** @type {Record<string, any>} */ (transitions)[nextState]
    ) {
      currentState = nextState;
    } else {
      console.warn(
        `Invalid transition: State '${currentState}' cannot transition via action '${action.type}'`,
      );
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
  const listeners = new Set();

  /**


   * Update Generator function


   * @returns {Generator} Generator function


   */

  function* updateGenerator() {
    while (true) {
      const newState = yield internalState;

      if (newState && newState !== internalState) {
        internalState = newState;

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

  updates.next();

  const handler = {
    /**
     * @param {object} target
     * @param {string | symbol} property
     * @param {any} value
     * @returns {boolean}
     */
    set(target, property, value) {
      if (Reflect.get(target, property) === value) {
        return true;
      }

      const success = Reflect.set(target, property, value);

      if (success) {
        const newState = { ...target };

        updates.next(newState);
      }
      return success;
    },
  };

  /** @type {any} */
  const state = new Proxy({ ...initialState }, handler);

  /**
   * Subscribes a listener function to state changes (V6 enhancement).
   * @param {Function} listener - The listener function to call on state changes.
   * @returns {Function} An unsubscribe function.
   */
  const subscribe = (listener) => {
    listeners.add(listener);

    return () => listeners.delete(listener);
  };

  return { state, updates, subscribe };
}
