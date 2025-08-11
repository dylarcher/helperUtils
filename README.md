# GenX: The Generator-Powered JavaScript Utility Library

[![NPM Version](https://img.shields.io/npm/v/genx-lib.svg)](https://www.npmjs.com/package/genx-lib)
[![Build Status](https://img.shields.io/travis/com/user/genx.svg)](https://travis-ci.com/user/genx)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**GenX is a modern, secure, and performant JavaScript utility library for advanced data processing and state management, built entirely around the power of Generators.**

It provides a suite of tools that leverage lazy evaluation to handle complex tasks like processing massive datasets, managing application state, and controlling asynchronous workflows with minimal memory overhead and maximum efficiency.

---

## Table of Contents

- [Core Philosophy](#core-philosophy)
- [Features](#features)
- [Getting Started](#getting-started)
- [Usage Examples](#usage-examples)
  - [Lazy Iterator Tools](#lazy-iterator-tools)
  - [Reactive State Management](#reactive-state-management)
  - [Async Debouncing](#async-debouncing)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

---

### Core Philosophy

The core of GenX is built on JavaScript [Generators](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Generator) and the iterator protocol. This enables **lazy evaluation**, where computations are only performed when they are needed.

This approach offers significant advantages:

- **Memory Efficiency:** Process large or even infinite data streams without loading everything into memory.
- **Performance:** Avoid unnecessary computation by only processing the data that is actively consumed.
- **Composability:** Chain together operations to create elegant, readable, and highly efficient data processing pipelines.
- **Security:** Isolate complex operations in sandboxed environments using services like `GeneratorWorkerService`.

---

### Features

GenX provides a rich set of modules organized into logical categories:

| Category | Key Utilities | Description |
| --- | --- | --- |
| **Iterator Tools** | `map()`, `filter()`, `take()`, `tokenize()` | A full suite of lazy, chainable functions for iterable data manipulation. |
| **State & Events** | `createReactiveState()`, `createStateMachine()` | Build predictable state machines and reactive objects for UI development. |
| **Async & Concurrency** | `debounceAsync()`, `throttleAsync()`, `pool()`, `queue()` | Manage real-time data streams, control task execution, and prevent race conditions. |
| **Data Structures** | `TokenMapper`, `createHierarchyBuilder()` | Lazily build hierarchical structures like Abstract Syntax Trees (ASTs) from flat token streams. |
| **DOM Observers** | `animate()`, `observeMutations()` | Turn DOM events and animations into consumable, asynchronous streams. |
| **Hardened Services** | `GeneratorWorkerService`, `OfflineDBService` | High-level services for complex tasks. Includes sandboxed computation, offline-first data management with migrations, conflict resolution, and client-side encryption. |

---

### Getting Started

To install GenX, use your favorite package manager:

```bash
# Using npm
npm install genx-lib

# Using yarn
yarn add genx-lib
```

Once installed, you can import the modules you need directly into your project.

```javascript
import { map, filter } from 'genx-lib/core';
import { createReactiveState } from 'genx-lib/state';
```

> **Note:** The exact import paths may vary based on final package structure.

---

### Usage Examples

Here are a few examples to demonstrate the power and simplicity of GenX.

#### Lazy Iterator Tools

Applies a function to each item in an iterable without creating a new array in memory all at once. The `map` function returns a generator that yields values on demand.

```javascript
import { map } from 'genx-lib/core';

const numbers = [1, 2, 3, 4, 5];

// `squared` is a generator, no computation has happened yet.
const squared = map(numbers, x => x * x);

// The values are computed as the generator is consumed.
console.log('map() result:', [...squared]);
// Output: map() result: [1, 4, 9, 16, 25]
```

#### Reactive State Management

Creates a state object that automatically tracks changes. Updates are made by simply mutating the proxied `state` object, and subscribers are notified automatically.

```javascript
import { createReactiveState } from 'genx-lib/state';

const { state, subscribe } = createReactiveState({ count: 0 });

subscribe((newState) => {
    console.log('State changed:', newState.count);
});

// This will trigger the subscription and log "State changed: 1"
state.count++;
```

#### Async Debouncing

Easily debounce a rapid-fire stream of events, like user input, using an `AsyncQueue` and the `debounceAsync` utility.

```javascript
import { debounceAsync, AsyncQueue } from 'genx-lib/async';

const inputQueue = new AsyncQueue();

// In your event listener:
// inputElement.addEventListener('input', (e) => inputQueue.enqueueValue(e.target.value));

const debouncedStream = debounceAsync(inputQueue, 500);

// This loop will only run when the user stops typing for 500ms
for await (const value of debouncedStream) {
    console.log('Debounced value:', value);
}
```

---

### Documentation

For a deeper dive into the library's features and interactive demonstrations, please see our official documentation:

- **[Infographic & Feature Overview](./docs/index.html)**
- **[Live Interactive Examples](./docs/examples/index.html)**

---

### Contributing

We welcome contributions! Please read our `CONTRIBUTING.md` file for details on our code of conduct and the process for submitting pull requests.

To get started with development:

1. Clone the repository: `gh repo clone dylarcher/GenX`
2. Move to project: `cd GenX`
3. Install dependencies: `npm install`
4. Run tests: `npm test`

---

### License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.
