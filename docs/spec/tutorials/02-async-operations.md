# Working with Asynchronous Operations

<!-- markdownlint-disable MD033 -->

[<sup>Docs</sup>](../../../.github/README.md) <sup>›</sup> [<sup>Specs</sup>](../../index.md) <sup>›</sup> [<sup>Tutorials</sup>](../../index.md)<sup>: _Async Operations_</sup>

This tutorial demonstrates how to use GenX's `async` module to manage concurrency and asynchronous queues, enabling efficient handling of multiple asynchronous tasks.

## Concurrency Control with `pool()`

The `pool()` function executes multiple asynchronous tasks with a controlled level of concurrency. This prevents your system from being overwhelmed when dealing with a large number of I/O-bound or CPU-bound operations.

### Example: Limiting Concurrent API Calls

Suppose you need to make many API calls but want to limit how many are active at any given time.

```javascript
import { pool } from "genx/async";

const tasks = Array.from({ length: 100 }, (_, i) => async () => {
  console.log(`Starting task ${i}`);
  // Simulate an API call
  await new Promise((resolve) => setTimeout(resolve, Math.random() * 1000));
  console.log(`Completed task ${i}`);
  return `Data from API ${i}`;
});

console.log("Executing tasks with a concurrency limit of 5...");
// Execute with a maximum of 5 concurrent requests
for await (const result of pool(tasks, 5)) {
  console.log("Result:", result);
}
console.log("All tasks completed.");
```

In this example, `pool(tasks, 5)` ensures no more than 5 `async` functions from the `tasks` array run simultaneously. As one task completes, another starts until all tasks are processed.

## Async Queue Management with `AsyncQueue`

The `AsyncQueue` class manages sequential task execution with backpressure control. It's ideal for scenarios where tasks need to be processed one after another, or when you want to stream results as they become available.

### Example: Processing Tasks Sequentially

You can add tasks to the queue, and they will be executed in the order they were added.

```javascript
import { AsyncQueue } from "genx/async";

const queue = new AsyncQueue();

async function processData(data) {
  console.log(`Processing: ${data}`);
  await new Promise((resolve) => setTimeout(resolve, 500)); // Simulate work
  return `Processed: ${data}`;
}

// Add tasks that will execute sequentially
const result1Promise = queue.add(() => processData("item A"));
const result2Promise = queue.add(() => processData("item B"));
const result3Promise = queue.add(() => processData("item C"));

// You can await individual results
result1Promise.then((result) => console.log(result));
result2Promise.then((result) => console.log(result));
result3Promise.then((result) => console.log(result));

// AsyncQueue can also be used as an async iterator for streaming data
(async () => {
  console.log("Streaming results from queue:");
  for await (const item of queue) {
    console.log("Streamed:", item);
  }
  console.log("Queue streaming finished.");
})();

// Add more items to the queue even after starting to iterate
queue.add(() => processData("item D"));
queue.add(() => processData("item E"));
queue.add(() => processData("item F"));

// Don't forget to close the queue when all tasks are added and you want to signal completion
// This is important if you are using it as an async iterator
setTimeout(() => queue.close(), 3000);
```

This example demonstrates how `AsyncQueue` can be used both to await individual task results and to consume results as an asynchronous stream. The `close()` method is important to signal that no more items will be added to the queue, allowing the `for await...of` loop to complete.

## Next Steps

You've learned how to control concurrency and manage task queues. Explore the `async` module's [reference documentation](../reference/async.md) for more details on `asyncTools.js` and `csp.js`.

---

**Related**

- [Getting Started](./01-getting-started.md)
- [Reactive Programming](./03-reactive-programming.md)
