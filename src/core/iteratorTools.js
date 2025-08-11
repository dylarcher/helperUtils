// src/core/iteratorTools.js

/**
 * Lazily applies a transformation function to each item in an iterable.
 */
export function* map(iterable, transformFn) {
  for (const item of iterable) {
    yield transformFn(item);
  }
}

/**
 * Lazily filters items in an iterable based on a predicate function.
 */
export function* filter(iterable, predicateFn) {
  for (const item of iterable) {
    if (predicateFn(item)) {
      yield item;
    }
  }
}

/**
 * Lazily takes the first 'count' items from an iterable.
 */
export function* take(iterable, count) {
  let i = 0;
  for (const item of iterable) {
    if (i >= count) {
      return;
    }
    yield item;
    i++;
  }
}

/**
 * Lazily flattens a nested iterable structure by one level.
 */
export function* flatten(iterable) {
  for (const subIterable of iterable) {
    yield* subIterable;
  }
}

/**
 * Combines map and flatten. Useful for transforming items into iterables and consuming them sequentially.
 */
export function* flatMap(iterable, mapFn) {
    for (const item of iterable) {
        yield* mapFn(item);
    }
}

/**
 * Creates an infinite sequence based on a starting value and an iteration function.
 */
export function* infiniteSequence(startValue, iterateFn) {
  let current = startValue;
  while (true) {
    yield current;
    current = iterateFn(current);
  }
}

/**
 * Chunks an iterable into smaller arrays of a specified size.
 */
export function* chunk(iterable, size) {
    if (size <= 0) {
        throw new RangeError("Chunk size must be greater than 0.");
    }
    let currentChunk = [];
    for (const item of iterable) {
        currentChunk.push(item);
        if (currentChunk.length === size) {
            yield currentChunk;
            currentChunk = [];
        }
    }
    if (currentChunk.length > 0) {
        yield currentChunk;
    }
}
