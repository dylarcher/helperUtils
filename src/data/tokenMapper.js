// src/data/tokenMapper.js

/**
 * Represents a node in the mapped token structure, providing access to relationships.
 * Designed for lazy evaluation of relationships.
 */
class MappedTokenNode {
  constructor(token, parent = null) {
    this.token = token;
    this._parent = parent; // Use internal property for parent
    this.children = [];
    this.externalAssociations = new Map();
  }

  get parent() {
    return this._parent;
  }

  /**
   * Sets the parent and updates the parent's children list.
   */
  setParent(newParent) {
    if (this._parent && this._parent !== newParent) {
      // Remove from old parent's children list if necessary
      const index = this._parent.children.indexOf(this);
      if (index > -1) {
        this._parent.children.splice(index, 1);
      }
    }
    this._parent = newParent;
    if (newParent && !newParent.children.includes(this)) {
      newParent.children.push(this);
    }
  }

  /**
   * Lazily iterates over ancestors.
   */
  *ancestors() {
    let current = this._parent;
    while (current) {
      yield current;
      current = current._parent;
    }
  }

  /**
   * Lazily iterates over descendants (depth-first traversal).
   */
  *descendants() {
    for (const child of this.children) {
      yield child;
      yield* child.descendants();
    }
  }

  /**
   * Adds an association to an external data layer.
   */
  addExternalAssociation(layerName, data) {
    if (!this.externalAssociations.has(layerName)) {
      this.externalAssociations.set(layerName, []);
    }
    this.externalAssociations.get(layerName).push(data);
  }
}

/**
 * Consumes a stream of tokens and builds an interconnected structure based on association rules.
 * Optimized for lazy processing and includes streaming support (v6).
 */
export class TokenMapper {

  /**
   * Processes a token stream lazily and applies association functions.
   * Handles both sync and async streams.
   * @param {Iterable<object> | AsyncIterable<object>} tokenStream
   * @param {Array<(node: MappedTokenNode, context: object) => void>} associationFunctions
   * @yields {MappedTokenNode} Mapped token nodes as they are processed.
   */
  async *map(tokenStream, associationFunctions) {
    // Context object shared across association functions during mapping
    const context = { history: [] };

    // Handles both sync and async iterables
    for await (const token of tokenStream) {
      const node = new MappedTokenNode(token);

      // Apply all association functions to the node
      for (const assocFn of associationFunctions) {
        assocFn(node, context);
      }

      context.history.push(node);
      yield node;
    }
  }

  /**
   * (V6 Optimization) Streaming Token Mapper for massive datasets.
   * Processes tokens and periodically yields control to the event loop to improve responsiveness
   * during heavy computations.
   *
   * @param {AsyncIterable<object> | Iterable<object>} tokenStream
   * @param {Array<Function>} associationFunctions
   * @param {object} options
   * @param {number} options.yieldInterval - Number of tokens to process before yielding control.
   */
  async *streamingMap(tokenStream, associationFunctions, options = {}) {
    const { yieldInterval = 1000 } = options;
    const context = { history: [] };
    let count = 0;

    for await (const token of tokenStream) {
      const node = new MappedTokenNode(token);

      for (const assocFn of associationFunctions) {
        assocFn(node, context);
      }

      context.history.push(node);
      yield node;

      count++;

      // Periodically yield control back to the event loop
      if (count % yieldInterval === 0) {
        // A simple way to yield control (setTimeout(0))
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
  }

  // --- Example Association Function Factories ---

  /**
   * Factory for creating an association function that builds hierarchy based on block markers.
   */
  static createHierarchyBuilder(startMarkerType, endMarkerType) {
    // Initialize the stack within the closure
    const stack = [];

    return (node, context) => {
      const currentParent = stack.length > 0 ? stack.at(-1) : null;

      if (node.token.type === startMarkerType) {
        // Start a new block
        node.setParent(currentParent);
        stack.push(node);
      } else if (node.token.type === endMarkerType) {
        // End the current block
        if (stack.length > 0) {
          stack.pop();
        }
        // Optionally associate the end marker itself with the parent before it was popped
        node.setParent(currentParent);
      } else {
        // Regular token belongs to the current block
        node.setParent(currentParent);
      }
    };
  }

  /**
   * Factory for linking tokens to an external metadata layer based on a lookup map.
   */
  static createExternalLinker(layerName, metadataMap, lookupKeyProperty = 'value') {
    return (node, context) => {
      const key = node.token[lookupKeyProperty];
      if (metadataMap.has(key)) {
        node.addExternalAssociation(layerName, metadataMap.get(key));
      }
    };
  }
}
