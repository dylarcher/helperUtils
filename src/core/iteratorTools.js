import { validatePositiveNumber } from "../utils/validation.js";

/**
 * Lazily applies a transformation function to each item in an iterable.
 * @param {Iterable<any>} iterable - The iterable to transform
 * @param {Function} transformFn - The transformation function
 * @returns {Generator<any>} Generator yielding transformed items
 */
export function* map(iterable, transformFn) {
  for (const item of iterable) {
    yield transformFn(item);
  }
}

/**
 * Lazily filters items in an iterable based on a predicate function.
 * @param {Iterable<any>} iterable - The iterable to filter
 * @param {Function} predicateFn - The predicate function
 * @returns {Generator<any>} Generator yielding filtered items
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
 * @param {Iterable<any>} iterable - The iterable to take from
 * @param {number} count - The number of items to take
 * @returns {Generator<any>} Generator yielding the first count items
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
 * @param {Iterable<Iterable<any>>} iterable - The nested iterable to flatten
 * @returns {Generator<any>} Generator yielding flattened items
 */
export function* flatten(iterable) {
  for (const subIterable of iterable) {
    yield* subIterable;
  }
}

/**
 * Combines map and flatten. Useful for transforming items into iterables and consuming them sequentially.
 * @param {Iterable<any>} iterable - The iterable to transform
 * @param {Function} mapFn - The mapping function that returns an iterable
 * @returns {Generator<any>} Generator yielding flattened mapped items
 */
export function* flatMap(iterable, mapFn) {
  for (const item of iterable) {
    yield* mapFn(item);
  }
}

/**
 * Creates an infinite sequence based on a starting value and an iteration function.
 * @param {any} startValue - The initial value
 * @param {Function} iterateFn - The function to generate the next value
 * @returns {Generator<any>} Infinite generator sequence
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
 * @param {Iterable<any>} iterable - The iterable to chunk
 * @param {number} size - The size of each chunk
 * @returns {Generator<any[]>} Generator yielding chunks as arrays
 */
export function* chunk(iterable, size) {
  validatePositiveNumber(size, "size");
  /** @type {any[]} */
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
