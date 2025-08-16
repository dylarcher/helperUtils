# Design Philosophy

<!-- markdownlint-disable MD033 -->

[<sup>Docs</sup>](../../../.github/README.md) <sup>»</sup> [<sup>Specs</sup>](../../index.md) <sup>›</sup> [<sup>Explanation</sup>](../../)<sup>: _Design Philosophy_</sup>

GenX's core is built on JavaScript [Generators](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Generator) and the iterator protocol. This enables **lazy evaluation**, where computations are performed only when needed.

This approach offers significant advantages:

- **Memory Efficiency:** Process large or infinite data streams without loading everything into memory.
- **Performance:** Avoid unnecessary computation by processing only actively consumed data.
- **Composability:** Chain operations to create elegant, readable, and highly efficient data processing pipelines.
- **Security:** Isolate complex operations in sandboxed environments using services like `GeneratorWorkerService`.
- **Resilience:** Built-in circuit breaker patterns and error handling for robust applications.
- **Concurrency:** Advanced concurrency control with configurable limits and queue management.
