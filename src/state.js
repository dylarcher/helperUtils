// src/state.js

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
      if (action !== undefined) {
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
      console.warn(`Invalid transition: State '${currentState}' cannot transition to '${nextState}' via action '${action.type}'`);
    }
  }
}

/**
 * Creates a reactive state management system using a Proxy and a generator.
 * The generator yields the current state and waits for updates.
 * The Proxy intercepts updates and pushes them into the generator.
 * @param {object} initialState - The initial state object.
 * @returns {{state: Proxy, updates: Generator<object, void, object>}} An object containing the proxied state and the updates generator.
 */
export function createReactiveState(initialState) {
  let internalState = { ...initialState };

  // The generator function that manages the state updates
  function* updateGenerator() {
    while (true) {
      // Yield the current state and wait for the next update (pushed via proxy)
      const newState = yield internalState;
      // Only update if a new state object was provided
      if (newState && newState !== internalState) {
        internalState = newState;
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

      // Apply the change to the target object (which is the current internalState reference)
      const success = Reflect.set(target, property, value);

      if (success) {
        // Create the new state object immutably (shallow copy)
        const newState = { ...target };

        // Push the new state into the generator, triggering a yield in the consumer
        // This also updates the internalState reference within the generator scope.
        updates.next(newState);
      }
      return success;
    },
    // Note: This implementation provides shallow reactivity.
    // Deep reactivity requires recursive proxy creation.
  };

  // Create the proxied state object
  const state = new Proxy(internalState, handler);

  return { state, updates };
}
