<!-- markdownlint-disable MD033 -->

# <ins>GenX</ins> Library v5: Strategic Hardening & Final Architecture

This document provides a comprehensive overview of the final, production-hardened <ins>GenX</ins> utility library, detailing its security enhancements, performance optimizations, and architectural patterns.

## 1. Core Principles & Modernization

The <ins>GenX</ins> library adheres to modern JavaScript best practices, focusing on security, performance, and maintainability.

- **Security First** - The library now implements patterns to mitigate common web vulnerabilities. Arbitrary code execution has been eliminated from the `GeneratorWorkerService`, and strong warnings and patterns for key management are provided for the `OfflineDBService`.
- **Lazy By Default** - Performance-critical modules like `TokenMapper` have been refactored to be fully lazy, ensuring maximum memory efficiency by processing streams one item at a time.
- **Testability & Flexibility** - Dependency Injection has been introduced in key services (`OfflineDBService`), allowing users to provide their own implementations for critical components like cryptography, which dramatically improves testability and flexibility.
- **Graceful Degradation** - Functions now perform feature detection for non-polyfillable APIs (`Proxy`, `Web Crypto`, `Worker`) and will either throw a helpful error or provide a no-op implementation, preventing crashes in unsupported environments.

## 2. API Reference & Implementation Details

### `/src/helpers.js`

- **`tryAsync(functionOrPromise)`:**
  - **@metadata** - A helper function that emulates `Promise.try`. It immediately invokes a function and wraps its result (or any thrown synchronous error) in a `new Promise`.
  - **@pros** - Unifies error handling for synchronous and asynchronous code at the start of a promise chain.
- **`EventBus`:**
  - **@metadata** - An advanced event emitter that uses object targets as the basis for event registration, allowing for automatic cleanup of listeners when the target object is garbage collected.
  - **@pros** - Prevents memory leaks from "forgotten" event listeners.

### `/src/token-mapper.js` (Major Refactor)

- **`buildHierarchy (tokenStream, …)` & `linkToExternalLayer(tokenStream, …)`:**
  - **@metadata** - These are now standalone async generator functions instead of methods on a class. They accept a token stream (sync or async iterable) and lazily yield enriched tokens one at a time.
  - **@implementation** - The previous class-based, eager approach (`Array.from(stream)`) has been completely removed. The new functions use `for await…of` to process the stream, ensuring that even multi-gigabyte inputs are handled with a minimal memory footprint.
  - **@pros** - The entire token processing pipeline is now fully lazy and memory-efficient.
  - **@cons** - The API shifts from a chained-method style (`new Mapper().build().link()`) to a functional pipeline style (`link(build(stream))`), which is more composable but may be a new pattern for some users.

### `/src/worker-service.js` (Major Security Refactor)

- **`GeneratorWorkerService`:**
  - **@metadata** - A service for securely running pre-registered tasks in a Web Worker pool.
  - **@implementation:**
    1. **Task Registration** - The service now has a `registerTask(name, generatorFunction)` method. The `submit` method now accepts a `taskName` string instead of a function. This eliminates the arbitrary code execution vulnerability by preventing function source code from being passed to the worker.
    2. **Secure Worker** - The internal worker script no longer uses `new Function()`. It maintains a map of registered tasks and executes them by name, ensuring only vetted code can run.
  - **@pros** - Fundamentally secure. Prevents XSS and other code injection attacks within the worker context.
  - **@cons** - Less flexible than the previous implementation, as tasks must be known and registered ahead of time. This is a necessary trade-off for security.

#### `/src/offline-db.js` (Security & DI Refactor)

- **`OfflineDBService`:**
  - **@metadata** - A service for managing an encrypted, offline-first IndexedDB database.
  - **@implementation:**
    1. **Dependency Injection** - The constructor now accepts an optional `cryptoProvider`. If none is provided, it uses a default `WebCryptoProvider`. This makes the service highly testable, as a mock provider can be injected during tests.
    2. **Key Management** - The service now throws an error if cryptographic operations are attempted before an encryption key is set via `setEncryptionKey`, enforcing a secure operational flow.
    3. **Documentation** - The documentation explicitly warns against insecure key storage practices (e.g., `localStorage`).

## 3. Compatibility & Graceful Degradation

- **Feature Detection** - Functions now check for the existence of required APIs.
  - **`createReactiveState`** - checks for `window.Proxy`.
  - **`GeneratorWorkerService`** - checks for `window.Worker`.
  - **`OfflineDBService`** - and its crypto provider check for `window.crypto.subtle`.
- **Fallback Behavior** - In unsupported environments, these functions will throw a clear, informative error upon initialization, preventing runtime failures and alerting the developer immediately.
- **Bundling Recommendation** - For production use, it is recommended to use a bundler to create two versions of the library: a modern ESM bundle for evergreen browsers and a transpiled/polyfilled legacy bundle for older environments. This ensures the best performance and compatibility for all users.

## 4. Project File Structure

```plaintext
genx-utility-library/
├── index.js
├── package.json
├── types/
│   └── index.d.ts
└── src/
    ├── async/
    │   ├── asyncTools.js
    │   ├── concurrency.js
    │   └── csp.js
    ├── core/
    │   ├── cache.js
    │   ├── featureDetection.js
    │   ├── helpers.js
    │   ├── iteratorTools.js
    │   └── pluginManager.js
    ├── data/
    │   ├── tokenizer.js
    │   └── tokenMapper.js
    ├── dom/
    │   └── dom.js
    ├── forms/
    │   └── forms.js
    ├── i18n/
    │   └── i18n.js
    ├── platform/
    │   └── nodeAdapter.js
    ├── reactive/
    │   └── observable.js
    ├── resilience/
    │   └── circuitBreaker.js
    ├── services/
    │   ├── cryptoUtils.js
    │   ├── GeneratorWorkerService.js
    │   ├── OfflineDBService.js
    │   ├── SecureKeyManager.js
    │   └── sync/
    │       ├── resolvers.js
    │       └── strategies.js
    ├── state/
    │   └── state.js
    └── utils/
        └── performanceMonitor.js

```
