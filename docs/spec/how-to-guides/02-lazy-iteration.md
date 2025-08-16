# How to Process Large Datasets with Lazy Iteration

<!-- markdownlint-disable MD033 -->

[<sup>Docs</sup>](../../../.github/README.md) <sup>»</sup> [<sup>Specs</sup>](../index.md) <sup>›</sup> [How to guides](../how-to-guides/index.md)<sup>: _Lazy Iteration_</sup>

This guide demonstrates how to efficiently process large datasets using GenX's lazy iterator tools. This approach minimizes memory consumption and optimizes performance by computing values only when needed.

## Understanding Lazy Evaluation

Lazy evaluation delays computation until a value is actually needed. For data processing, this means operations like `map`, `filter`, or `take` don't immediately process the entire dataset. Instead, they set up a pipeline, and data flows through only as requested.

This approach offers significant benefits:

- **Memory Efficiency:** Work with datasets too large for memory, or even infinite data streams.
- **Performance:** Avoid unnecessary computations; only consumed data is processed.

## Example: Chaining Lazy Iterator Tools

Consider a scenario with a potentially very large dataset. You want to apply several transformations but retrieve only a small subset of the final results.

```javascript
import { map, filter, take } from "genx/core";

// Simulate a generator that produces a very large (or infinite) dataset
function* generateLargeDataset() {
  let i = 0;
  while (true) {
    // This could be an infinite stream
    yield { id: i, value: Math.random() * 100 };
    i++;
  }
}

// Create a lazy pipeline:
// 1. Filter items where value is greater than 50
// 2. Map the filtered items to add a 'processed' flag and round the value
// 3. Take only the first 10 results from the processed stream
const processedData = take(
  map(
    filter(generateLargeDataset(), (item) => item.value > 50),
    (item) => ({
      ...item,
      processed: true,
      roundedValue: Math.round(item.value),
    }),
  ),
  10,
);

console.log("Processing started...");
// Iterate over the 'processedData' to trigger computation
// Only the necessary items will be generated and processed
const results = [...processedData];
console.log("Processing finished. Results:");
console.log(results);

// Expected output will be an array of 10 objects,
// each with value > 50, a 'processed: true' flag, and 'roundedValue'.
// Notice that 'generateLargeDataset' could produce millions of items,
// but only enough to satisfy the 'take(10)' operation are actually generated and processed.
```

In this example:

1. `generateLargeDataset()` can produce an endless stream of data.
2. `filter()` yields items where `item.value` is greater than 50.
3. `map()` transforms each item from the filtered stream.
4. `take(10)` requests and yields only the first 10 items that pass through the pipeline.

The key takeaway: `generateLargeDataset()` runs just enough iterations to produce 10 items satisfying both `filter` and `map` conditions. This highlights the significant memory and performance benefits of lazy evaluation for large data streams.

## Next Steps

Explore more advanced iterator tools and their combinations in the [Core module reference](../reference/core.md).

---

**Related**

- [How-to Guides Index](../index.md)
