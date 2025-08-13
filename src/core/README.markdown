# Core Library Utilities

> [GenX](../../README.markdown) > [src](../README.markdown) > [core](./)

This directory contains the foundational utilities and core functionality that powers the GenX library, including caching, feature detection, helper functions, iterator tools, and plugin management.

## Directory Structure

```plaintext
src/core/
├── cache.js            # LRU cache implementation with TTL support
├── featureDetection.js # Browser and runtime feature detection utilities
├── helpers.js          # Common utility functions and shared helpers
├── iteratorTools.js    # Iterator and generator utility functions
└── pluginManager.js    # Plugin system for extending library functionality
```

## Contents Overview

### Core Utilities

- **cache.js**: Implements a Least Recently Used (LRU) cache with Time-To-Live (TTL) expiration for efficient data storage and retrieval
- **featureDetection.js**: Provides feature detection capabilities for browser APIs, runtime environments, and platform-specific functionality
- **helpers.js**: Contains commonly used utility functions and shared helper methods across the library
- **iteratorTools.js**: Offers advanced iterator and generator tools for functional programming patterns
- **pluginManager.js**: Manages a plugin system that allows extending the library with custom functionality

## Key Features

### Caching System

- **LRU Cache**: Efficient memory management with automatic eviction of least recently used items
- **TTL Support**: Time-based expiration for cache entries
- **Performance Optimization**: Reduces redundant computations and API calls

### Feature Detection

- **Runtime Detection**: Identifies available browser APIs and JavaScript features
- **Platform Awareness**: Detects environment capabilities (Web Crypto API, Service Workers, etc.)
- **Progressive Enhancement**: Enables graceful degradation based on feature availability

### Iterator Tools

- **Generator Utilities**: Advanced tools for working with iterators and generators
- **Functional Programming**: Higher-order functions for data transformation and processing
- **Lazy Evaluation**: Efficient processing of large datasets through deferred computation

### Plugin System

- **Extensibility**: Allows third-party extensions and custom functionality
- **Module Integration**: Seamless integration of plugins with core library features
- **Lifecycle Management**: Plugin registration, initialization, and cleanup handling

## Usage

The core module serves as the foundation for all other GenX library modules, providing essential infrastructure for caching, feature detection, and extensibility. These utilities ensure optimal performance, browser compatibility, and maintainable architecture.

This module is crucial for developers building applications that require robust caching strategies, cross-platform compatibility, and extensible architecture patterns.
