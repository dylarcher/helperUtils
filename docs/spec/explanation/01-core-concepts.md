# Core Concepts

<!-- markdownlint-disable MD033 -->

[<sup>Docs</sup>](../../../.github/README.md) <sup>»</sup> [<sup>Specs</sup>](../../index.md) <sup>›</sup> [<sup>Explanation</sup>](../../)<sup>: _Core Concepts_</sup>

GenX is built upon modern JavaScript features and design patterns. Understanding these core concepts is key to using the library effectively.

## Generators and Iterators

At the heart of GenX lies the **iterator protocol** and **generators**.

- **Iterators** provide a `next()` method, returning the next item in a sequence. This standardizes data stream consumption.
- **Generators** are special functions (`function*`) that can pause and resume, producing a sequence of values over time. They are a powerful way to create iterators.

GenX uses generators extensively to create lazy, efficient, and composable data pipelines.

## Lazy Evaluation

**Lazy evaluation** is a fundamental principle in GenX: computations are performed only when their results are actually needed.

For example, chaining iterator tools like `map()` and `filter()` doesn't process the entire dataset at once. Instead, each item is processed one by one as you consume the final iterator.

This approach offers several benefits:

- **Memory Efficiency:** Process very large (or even infinite) datasets without loading everything into memory.
- **Performance:** Avoid unnecessary computations; only requested data is processed.

## Reactive Programming

GenX embraces **reactive programming** principles through its `reactive` module. This allows you to create and manage asynchronous data streams, known as **observables**.

Observables model various phenomena, from UI events to web socket data. You can subscribe to observables for new values and use a rich set of operators to transform, combine, and filter these streams.

## Resilience and Concurrency

Modern applications need to be both resilient and performant. GenX provides tools to build robust and scalable applications:

- **Resilience:** The `resilience` module offers patterns like **circuit breakers**, helping your application gracefully handle external service failures.
- **Concurrency:** The `async` module provides tools for managing concurrent operations, such as **connection pools** and **async queues**, controlling parallel operations and preventing system overload.

By combining these core concepts, GenX provides a powerful and flexible toolkit for building modern, efficient, and resilient JavaScript applications.

---

**Related**

- [Explanation Index](../index.md)
- [Design Philosophy](./02-design-philosophy.md)
