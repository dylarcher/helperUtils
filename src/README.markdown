# GenX Library Source Directory

> [GenX](../README.markdown) > [src](./)

This directory contains the modular source code for the GenX library, organized into functional areas including core utilities, DOM manipulation, data handling, reactive programming, state management, async operations, forms, internationalization, platform detection, resilience patterns, services, synchronization, and utility functions.

## Directory Structure

```plaintext
src/
├── async/              # Concurrency control, async queues, CSP channels
│   ├── asyncTools.js   # Async utility functions (delay, mapAsync, filterAsync)
│   ├── concurrency.js  # Pool execution and AsyncQueue implementation
│   └── csp.js          # Communicating Sequential Processes channels
├── core/               # Iterator tools, caching, plugin management
│   ├── cache.js        # LRU cache implementation with TTL support
│   ├── featureDetection.js # Environment and feature detection utilities
│   ├── iteratorTools.js # Lazy iterator functions (map, filter, take, etc.)
│   └── pluginManager.js # Plugin architecture and management
├── data/               # Tokenization and data mapping utilities
│   ├── tokenMapper.js  # Token mapping and hierarchy building
│   └── tokenizer.js    # Text tokenization and parsing utilities
├── dom/                # DOM manipulation and observation tools
│   └── dom.js          # DOM utilities, event handling, animations
├── forms/              # Advanced form handling and validation
│   └── forms.js        # Form management, validation, and reactive controls
├── i18n/               # Internationalization support
│   └── i18n.js         # Localization and translation utilities
├── platform/           # Platform-specific adapters
│   └── nodeAdapter.js  # Node.js specific implementations
├── reactive/           # Observable patterns and reactive programming
│   └── observable.js   # Observable implementation with operators
├── resiliance/         # Circuit breakers and failure handling
│   └── circuitBreaker.js # Circuit breaker pattern implementation
├── services/           # High-level services (Workers, DB, Crypto)
│   ├── GeneratorWorkerService.js # Web Worker with generator support
│   ├── OfflineDBService.js      # Offline-first database service
│   ├── SecurityKeyManager.js    # Cryptographic key management
│   └── cryptoUtils.js           # Cryptographic utilities
├── state/              # State management and machines
│   └── state.js        # Reactive state management
├── sync/               # Data synchronization and conflict resolution
│   ├── resolvers.js    # Conflict resolution strategies
│   └── strategies.js   # Synchronization strategies
├── utils/              # Common utilities and helpers
│   ├── async.js        # Async utilities (debounce, throttle, promisify)
│   ├── errors.js       # Error handling and custom error types
│   ├── events.js       # Event system and emitters
│   ├── index.js        # Utility function exports
│   ├── perfMonitor.js  # Performance monitoring utilities
│   └── validation.js   # Validation utilities and schemas
└── index.js            # Main library entry point
```

## Testing Structure

Each module includes comprehensive testing with three types of test files:

- **`.test.js`** - Unit tests using Node.js test runner with `node:test` and `node:assert`
- **`.spec.js`** - Console-based tests using `console.assert` for browser compatibility
- **`.e2e.js`** - End-to-end integration tests using Playwright

## Module Overview

### Core Modules

**[async/](./async/README.markdown)** - Advanced concurrency control and async utilities

- Pool-based task execution with concurrency limits
- AsyncQueue for sequential task processing and streaming
- CSP-style channels for communication
- Debouncing, throttling, and timeout utilities

**[core/](./core/README.markdown)** - Foundational utilities and abstractions

- Lazy iterator tools following the iterator protocol
- LRU cache with TTL and size limits
- Feature detection for environment-specific optimizations
- Plugin architecture for extensibility

**[reactive/](./reactive/README.markdown)** - Observable patterns and reactive programming

- Observable implementation with comprehensive operators
- Reactive state management with automatic change tracking
- Event streams and data flow management

### Specialized Modules

**[resiliance/](./resiliance/README.markdown)** - Fault tolerance and failure handling

- Circuit breaker pattern implementation
- Bulkhead isolation and resource protection
- Retry mechanisms with exponential backoff

**[services/](./services/README.markdown)** - High-level service abstractions

- Web Worker integration with generator support
- Offline-first database with conflict resolution
- Cryptographic services and key management

**[utils/](./utils/README.markdown)** - Essential utilities and helpers

- Performance monitoring and metrics collection
- Error handling and custom error types
- Validation utilities and schema definition

## Development Guidelines

### Code Organization

- Each module is self-contained with clear exports
- Dependencies between modules are minimized
- All functions include comprehensive JSDoc documentation

### Testing Requirements

- All new code must include unit tests (≥90% coverage target)
- Public APIs require both console and e2e tests
- Critical paths need integration test coverage

### Performance Considerations

- Prefer lazy evaluation using generators where appropriate
- Avoid blocking operations in favor of async patterns
- Use caching and memoization for expensive computations
