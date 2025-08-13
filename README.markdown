# GenX: The Generator-Powered JavaScript Utility Library

[![NPM Version](https://img.shields.io/npm/v/genx-lib.svg)](https://www.npmjs.com/package/genx-lib)
[![Build Status](https://img.shields.io/github/actions/workflow/status/dylarcher/GenX/ci.yml)](https://github.com/dylarcher/GenX/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Test Coverage](https://img.shields.io/badge/coverage-90%25-brightgreen.svg)](https://github.com/dylarcher/GenX/actions)

**GenX is a comprehensive, hardened, and optimized JavaScript utility library utilizing modern generator patterns, enhanced with reactive extensions, resilience patterns, and advanced data synchronization.**

It provides a suite of tools that leverage lazy evaluation to handle complex tasks like processing massive datasets, managing application state, controlling asynchronous workflows, and building resilient applications with minimal memory overhead and maximum efficiency.

---

## Table of Contents

- [Core Philosophy](#core-philosophy)
- [Project Structure](#project-structure)
- [Features](#features)
- [Getting Started](#getting-started)
- [Package Scripts](#package-scripts)
- [Usage Examples](#usage-examples)
  - [Concurrency Control](#concurrency-control)
  - [Async Queue Management](#async-queue-management)
  - [Lazy Iterator Tools](#lazy-iterator-tools)
  - [Reactive State Management](#reactive-state-management)
  - [Circuit Breaker Pattern](#circuit-breaker-pattern)
- [Testing](#testing)
- [Documentation](#documentation)
  - [Module Documentation](#module-documentation)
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
- **Resilience:** Built-in circuit breaker patterns and error handling for robust applications.
- **Concurrency:** Advanced concurrency control with configurable limits and queue management.

---

### Project Structure

GenX is organized into the following main directories:

- **[`src/`](./src/README.markdown)** - Source code modules for all library functionality
  - **[`async/`](./src/async/README.markdown)** - Concurrency control, async queues, and CSP channels
  - **[`core/`](./src/core/README.markdown)** - Iterator tools, caching, and plugin management
  - **[`data/`](./src/data/README.markdown)** - Tokenization and data mapping utilities
  - **[`dom/`](./src/dom/README.markdown)** - DOM manipulation and observation tools
  - **[`forms/`](./src/forms/README.markdown)** - Advanced form handling and validation
  - **[`i18n/`](./src/i18n/README.markdown)** - Internationalization support
  - **[`platform/`](./src/platform/README.markdown)** - Platform-specific adapters
  - **[`reactive/`](./src/reactive/README.markdown)** - Observable patterns and reactive programming
  - **[`resiliance/`](./src/resiliance/README.markdown)** - Circuit breakers and failure handling
  - **[`services/`](./src/services/README.markdown)** - High-level services (Workers, DB, Crypto)
  - **[`state/`](./src/state/README.markdown)** - State management and machines
  - **[`sync/`](./src/sync/README.markdown)** - Data synchronization and conflict resolution
  - **[`utils/`](./src/utils/README.markdown)** - Common utilities and helpers
- **[`docs/`](./docs/README.markdown)** - Documentation and interactive examples
- **[`scripts/`](./scripts/README.markdown)** - Build scripts and automation tools
- **[`.github/`](./.github/README.markdown)** - Repository configuration and CI/CD

Each directory contains detailed README documentation explaining its contents and purpose.

---

### Features

GenX provides a rich set of modules organized into logical categories:

| Category | Key Utilities | Description |
| --- | --- | --- |
| **Concurrency & Async** | `pool()`, `AsyncQueue`, `Channel`, `delay()`, `withTimeout()` | Advanced concurrency control with limits, async queues, CSP channels, and timeout management. |
| **Iterator Tools** | `map()`, `filter()`, `take()`, `chunk()`, `windowed()` | A full suite of lazy, chainable functions for iterable data manipulation. |
| **State & Events** | `createReactiveState()`, `createStateMachine()`, `Observable` | Build predictable state machines, reactive objects, and observable patterns for UI development. |
| **Resilience** | `CircuitBreaker`, `withRetry()`, `bulkhead()` | Implement resilience patterns to handle failures gracefully in distributed systems. |
| **Data Structures** | `LRUCache`, `TokenMapper`, `Tokenizer` | High-performance caching, token processing, and data transformation utilities. |
| **DOM & Forms** | `animate()`, `observeMutations()`, `FormManager` | Turn DOM events, animations, and forms into consumable, asynchronous streams. |
| **Services** | `GeneratorWorkerService`, `OfflineDBService`, `SecurityKeyManager` | High-level services for complex tasks including sandboxed computation, offline-first data management, and client-side encryption. |
| **Utilities** | `debounceAsync()`, `throttleAsync()`, `promisify()`, `perfMonitor()` | Essential async utilities, performance monitoring, and function decorators. |

---

### Package Scripts

GenX includes a comprehensive set of npm scripts for development, testing, and building:

#### Development Scripts

```bash
npm run serve              # Serve source files on port 3000
npm run serve:docs         # Serve documentation on port 8081
npm run serve:demo         # Serve examples on port 8082
npm run serve:dist         # Serve built files on port 8080
```

#### Build Scripts

```bash
npm run build              # Full build: types + compatibility
npm run build:types        # Generate TypeScript definitions
npm run build:compat       # Generate compatibility files
npm run build:library      # Optimize library source files
npm run build:maps         # Generate source maps
npm run build:cleanse      # Clean distribution directory
```

#### Test Scripts

```bash
npm test                   # Run all unit tests
npm run test:e2e           # Run end-to-end tests
npm run test:types         # Type checking with TypeScript
npm run test:results       # Generate coverage reports
npm run test:build         # Test build scripts
npm run test:log           # Run console assertion tests
npm run test:print         # Print test expectations
```

#### Utility Scripts

```bash
npm run postinstall        # Setup Playwright for E2E tests
npm run pretest           # Pre-test setup and validation
npm run posttest          # Post-test cleanup
npm run prebuild          # Pre-build validation and cleanup
npm run postbuild         # Post-build optimization
```

---

### Getting Started

To install GenX, use your favorite package manager:

```bash
# Using npm
npm install genx

# Using yarn
yarn add genx
```

Once installed, you can import the modules you need directly into your project:

```javascript
import { pool, AsyncQueue } from 'genx/async';
import { LRUCache } from 'genx/core';
import { createReactiveState } from 'genx/state';
import { CircuitBreaker } from 'genx/resiliance';
```

---

### Usage Examples

Here are examples demonstrating the power and simplicity of GenX.

#### Concurrency Control

Execute multiple async tasks with controlled concurrency to prevent overwhelming your system:

```javascript
import { pool } from 'genx/async';

const tasks = Array.from({ length: 100 }, (_, i) =>
  async () => {
    const response = await fetch(`/api/data/${i}`);
    return response.json();
  }
);

// Execute with maximum 5 concurrent requests
for await (const result of pool(tasks, 5)) {
  console.log('Completed:', result);
}
```

#### Async Queue Management

Manage sequential task execution with backpressure control:

```javascript
import { AsyncQueue } from 'genx/async';

const queue = new AsyncQueue();

// Add tasks that will execute sequentially
const result1 = queue.add(() => processData(data1));
const result2 = queue.add(() => processData(data2));

// Also use as async iterator for streaming data
for await (const item of queue) {
  console.log('Processing:', item);
}
```

#### Lazy Iterator Tools

Process large datasets efficiently without loading everything into memory:

```javascript
import { map, filter, take, chunk } from 'genx/core';

// Process millions of records efficiently
function* generateLargeDataset() {
  for (let i = 0; i < 1000000; i++) {
    yield { id: i, value: Math.random() };
  }
}

const processedData = map(
  filter(generateLargeDataset(), item => item.value > 0.5),
  item => ({ ...item, processed: true })
);

// Only the first 10 items are actually computed
const firstTen = take(processedData, 10);
console.log([...firstTen]);
```

#### Reactive State Management

Creates a state object that automatically tracks changes:

```javascript
import { createReactiveState } from 'genx/state';

const { state, subscribe } = createReactiveState({ count: 0, user: null });

subscribe((newState, changes) => {
  console.log('State changed:', changes);
  console.log('New state:', newState);
});

// This will trigger the subscription
state.count++;
state.user = { name: 'Alice', age: 30 };
```

#### Circuit Breaker Pattern

Implement resilience patterns to handle service failures gracefully:

```javascript
import { CircuitBreaker } from 'genx/resiliance';

const breaker = new CircuitBreaker({
  failureThreshold: 5,
  resetTimeout: 60000,
  monitoringWindow: 120000
});

async function callExternalService(data) {
  return await breaker.execute(async () => {
    const response = await fetch('/api/external-service', {
      method: 'POST',
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      throw new Error(`Service responded with ${response.status}`);
    }

    return response.json();
  });
}

// The circuit breaker will automatically open after 5 failures
// and close again after the reset timeout
try {
  const result = await callExternalService({ userId: 123 });
  console.log('Success:', result);
} catch (error) {
  console.log('Service unavailable:', error.message);
}
```

---

### Testing

GenX includes comprehensive testing with multiple approaches:

- **Unit Tests**: Node.js test runner with `node:test` and `node:assert`
- **Console Tests**: Browser-compatible tests using `console.assert`
- **E2E Tests**: End-to-end testing with Playwright
- **Type Tests**: TypeScript type checking and validation

Run tests with:

```bash
npm test           # All unit tests
npm run test:e2e   # End-to-end tests
npm run test:log   # Console assertion tests
npm run test:build # Build script tests
```

---

### Documentation

For a deeper dive into the library's features and interactive demonstrations, please see our official documentation:

- **[Infographic & Feature Overview](./docs/index.html)**
- **[Live Interactive Examples](./docs/examples/index.html)**
- **[Complete Documentation Directory](./docs/README.markdown)**

#### Module Documentation

Explore detailed documentation for each module:

**Source Code Modules:**

- **[Source Code Overview](./src/README.markdown)** - Complete overview of the library source structure
- **[Async Operations](./src/async/README.markdown)** - Asynchronous utilities, concurrency control, and CSP patterns
- **[Core Utilities](./src/core/README.markdown)** - Foundational utilities including caching and feature detection
- **[Data Processing](./src/data/README.markdown)** - Tokenization and data transformation utilities
- **[DOM Manipulation](./src/dom/README.markdown)** - DOM utilities and event handling
- **[Forms Management](./src/forms/README.markdown)** - Form validation and control management
- **[Internationalization](./src/i18n/README.markdown)** - i18n and localization support
- **[Platform Adaptation](./src/platform/README.markdown)** - Cross-platform compatibility and Node.js support
- **[Reactive Programming](./src/reactive/README.markdown)** - Observable patterns and reactive streams
- **[Resilience Patterns](./src/resiliance/README.markdown)** - Circuit breaker and fault tolerance
- **[Services](./src/services/README.markdown)** - Cryptographic utilities and background services
- **[State Management](./src/state/README.markdown)** - Centralized state handling and reactive updates
- **[Synchronization](./src/sync/README.markdown)** - Conflict resolution and coordination patterns
- **[Type Definitions](https://github.com/dylarcher/GenX/tree/main/dist)** - TypeScript definitions and interfaces
- **[Utility Functions](./src/utils/README.markdown)** - Performance monitoring and helper utilities

**Configuration:**

- **[GitHub Configuration](./.github/README.markdown)** - Repository automation and CI/CD setup

---

### Contributing

We welcome contributions! Please read our `CONTRIBUTING.markdown` file for details on our code of conduct and the process for submitting pull requests.

To get started with development:

1. Clone the repository: `gh repo clone dylarcher/GenX`
2. Move to project: `cd GenX`
3. Install dependencies: `npm install`
4. Run tests: `npm test`

---

### License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.
