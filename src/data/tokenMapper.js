import { nextTick } from "../utils/async.js";

/**
 * @typedef {Object} Token
 * @property {string} type - The type of the token
 * @property {any} value - The value of the token
 * @property {any} [id] - Optional token identifier
 * @property {number} [start] - Optional start position
 * @property {number} [end] - Optional end position
 */

/**
 * @typedef {Object} MappingContext
 * @property {MappedTokenNode[]} history - History of processed nodes
 * @property {Map<string, any>} [metadata] - Optional metadata storage
 */

/**
 * @typedef {(node: MappedTokenNode, context: MappingContext) => void} AssociationFunction
 * Function that processes a node and context to create associations
 */

/**
 * @typedef {Object} StreamingOptions
 * @property {number} [yieldInterval=1000] - Number of tokens to process before yielding control
 */

/**
 * Represents a node in the mapped token structure, providing access to relationships.
 * Designed for lazy evaluation of relationships.
 */
export class MappedTokenNode {
  /**
   * @param {Token} token - The token this node represents
   * @param {MappedTokenNode|null} [parent=null] - The parent node
   */
  constructor(token, parent = null) {
    this.token = token;
    /** @type {MappedTokenNode|null} */
    this._parent = null;
    /** @type {MappedTokenNode[]} */
    this.children = [];
    /** @type {Map<string, any[]>} */
    this.externalAssociations = new Map();
    
    if (parent) {
      this.setParent(parent);
    }
  }

  /**
   * @returns {MappedTokenNode|null} The parent node
   */
  get parent() {
    return this._parent;
  }

  /**
   * Sets the parent and updates the parent's children list.
   * @param {MappedTokenNode|null} newParent - The new parent node
   */
  setParent(newParent) {
    if (this._parent && this._parent !== newParent) {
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
   * @returns {Generator<MappedTokenNode, void, unknown>}
   */
  *descendants() {
    for (const child of this.children) {
      yield child;
      yield* child.descendants();
    }
  }

  /**
   * Adds an association to an external data layer.
   * @param {string} layerName - Name of the external layer
   * @param {any} data - Data to associate with this layer
   */
  addExternalAssociation(layerName, data) {
    if (!this.externalAssociations.has(layerName)) {
      this.externalAssociations.set(layerName, []);
    }
    /** @type {any[]} */ (this.externalAssociations.get(layerName)).push(data);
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
   * @param {Iterable<any> | AsyncIterable<any>} tokenStream - Stream of tokens to process
   * @param {AssociationFunction[]} associationFunctions - Functions to apply for association
   * @returns {AsyncGenerator<MappedTokenNode, void, unknown>} Mapped token nodes as they are processed
   */
  async *map(tokenStream, associationFunctions) {
    /** @type {MappingContext} */
    const context = { history: [] };

    for await (const token of tokenStream) {
      const node = new MappedTokenNode(/** @type {Token} */ (token));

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
   * @param {AsyncIterable<any> | Iterable<any>} tokenStream - Stream of tokens to process
   * @param {AssociationFunction[]} associationFunctions - Functions to apply for association
   * @param {StreamingOptions} [options={}] - Configuration options
   * @returns {AsyncGenerator<MappedTokenNode, void, unknown>} Mapped token nodes as they are processed
   */
  async *streamingMap(tokenStream, associationFunctions, options = {}) {
    const { yieldInterval = 1000 } = options;
    /** @type {MappingContext} */
    const context = { history: [] };
    let count = 0;

    for await (const token of tokenStream) {
      const node = new MappedTokenNode(/** @type {Token} */ (token));

      for (const assocFn of associationFunctions) {
        assocFn(node, context);
      }

      context.history.push(node);
      yield node;

      count++;

      if (count % yieldInterval === 0) {
        await nextTick();
      }
    }
  }

  /**
   * Factory for creating an association function that builds hierarchy based on block markers.
   * @param {string} startMarkerType - Token type that starts a block
   * @param {string} endMarkerType - Token type that ends a block
   * @returns {AssociationFunction} Association function for building hierarchy
   */
  static createHierarchyBuilder(startMarkerType, endMarkerType) {
    /** @type {MappedTokenNode[]} */
    const stack = [];

    /**
     * @param {MappedTokenNode} node
     * @param {MappingContext} context
     */
    return (node, context) => {
      const currentParent = stack.length > 0 ? stack[stack.length - 1] : null;

      if (node.token.type === startMarkerType) {
        node.setParent(currentParent);
        stack.push(node);
      } else if (node.token.type === endMarkerType) {
        if (stack.length > 0) {
          stack.pop();
        }
        // After popping, the end marker's parent is the new current parent
        const endParent = stack.length > 0 ? stack[stack.length - 1] : null;
        node.setParent(endParent);
      } else {
        node.setParent(currentParent);
      }
    };
  }

  /**
   * Factory for linking tokens to an external metadata layer based on a lookup map.
   * @param {string} layerName - Name of the external layer
   * @param {Map<any, any>} metadataMap - Map containing metadata to link
   * @param {string} [lookupKeyProperty='value'] - Property to use as lookup key
   * @returns {AssociationFunction} Association function for external linking
   */
  static createExternalLinker(
    layerName,
    metadataMap,
    lookupKeyProperty = "value",
  ) {
    /**
     * @param {MappedTokenNode} node
     * @param {MappingContext} context
     */
    return (node, context) => {
      const key = /** @type {any} */ (node.token)[lookupKeyProperty];
      if (metadataMap.has(key)) {
        node.addExternalAssociation(layerName, metadataMap.get(key));
      }
    };
  }
}
