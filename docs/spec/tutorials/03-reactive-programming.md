# Reactive Programming and Resilience with GenX

<!-- markdownlint-disable MD033 -->

This tutorial explores GenX's capabilities for reactive state management and implementing resilience patterns like the Circuit Breaker. These are crucial for building robust and responsive applications.

## Reactive State Management with `createReactiveState()`

GenX offers a simple yet powerful way to manage application state reactively. The `createReactiveState()` function creates a state object that automatically tracks changes and notifies subscribers. This is ideal for building dynamic user interfaces and managing data flow predictably.

### Example: Tracking Application State

```javascript
import { createReactiveState } from 'genx/state';

// Initialize a reactive state object
const { state, subscribe, unsubscribe } = createReactiveState({
  count: 0,
  user: null,
  settings: { theme: 'light' }
});

// Subscribe to state changes
const subscription = subscribe((newState, changes) => {
  console.log('State changed:', changes);
  console.log('New state:', newState);
});

// Modify the state – this will trigger the subscription
console.log('--- Modifying state ---');
state.count++;
state.user = { name: 'Alice', age: 30 };
state.settings.theme = 'dark';

// You can also unsubscribe when you no longer need to listen
// unsubscribe(subscription);
// console.log('--- Unsubscribed ---
');
// state.count++;
```

In this example, any direct modification to `state` or its nested properties automatically triggers the subscribed callback. This provides the `newState` and a `changes` object detailing what was modified, simplifying state synchronization across your application.

## Circuit Breaker Pattern with `CircuitBreaker`

The Circuit Breaker pattern is a crucial resilience mechanism for preventing cascading failures in distributed systems. GenX's `CircuitBreaker` class helps you implement this pattern, making your application more robust when interacting with unreliable external services.

### Example: Protecting External Service Calls

```javascript
import { CircuitBreaker } from 'genx/resilience';

// Configure the circuit breaker
const breaker = new CircuitBreaker({
  failureThreshold: 3,
  resetTimeout: 10000,
  monitoringWindow: 60000
});

async function unreliableServiceCall(data) {

  if (Math.random() < 0.6) {
    throw new Error('Simulated service error');
  }
  return { status: 'success', data: `Processed: ${data}` };
}

async function callExternalService(data) {
  try {

    const result = await breaker.execute(async () => {
      console.log(`Attempting service call with data: ${data}`);
      return await unreliableServiceCall(data);
    });
    console.log('Service call successful:', result);
    return result;
  } catch (error) {
    console.error('Service call failed:', error.message);

    if (breaker.state === 'OPEN') {
      console.warn('Circuit is OPEN. Not attempting service call.');
    }
    throw error;
  }
}

// Simulate multiple calls to the service
(async () => {
  for (let i = 0; i < 10; i++) {
    console.log(`
--- Call ${i + 1} ---
`);
    try {
      await callExternalService(`request-${i}`);
    } catch (e) {

    }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }


  console.log('\n--- Waiting for reset timeout ---
');
  await new Promise(resolve => setTimeout(resolve, breaker.resetTimeout + 1000));
  console.log('\n--- Attempting call after reset timeout ---
');
  try {
    await callExternalService('after-reset');
  } catch (e) {

  }
})();
```

The `CircuitBreaker` monitors the success and failure rates of the wrapped function. If the failure rate exceeds a configured threshold, the circuit "opens," and subsequent calls immediately fail without attempting to execute the underlying function. After a `resetTimeout`, the circuit transitions to "half-open," allowing a single test call to determine if the service has recovered. This prevents overwhelming a struggling service and allows it time to recover.

## Next Steps

You've explored reactive state management and resilience patterns. For more details, refer to the [State module reference](../reference/state.md) and [Resilience module reference](../reference/resilience.md).

---

**Related**

- [Getting Started](./01-getting-started.md)
- [Async Operations](./02-async-operations.md)
