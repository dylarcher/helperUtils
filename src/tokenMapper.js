// src/tokenMapper.js

/**
 * Represents a node in the mapped token structure, providing access to relationships.
 * Designed for lazy evaluation of relationships (v5 optimization).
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
    if (this._parent) {
      // Remove from old parent's children list if necessary (complex scenario)
    }
    this._parent = newParent;
    if (newParent) {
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
 * Optimized for lazy processing (v5).
 */
export class TokenMapper {

  /**
   * Processes a token stream lazily and applies association functions.
   * @param {Iterable<object>} tokenStream - The stream of tokens from the tokenizer.
   * @param {Array<(node: MappedTokenNode, context: object) => void>} associationFunctions
   *    Functions that define relationships (e.g., hierarchy building, external linking).
   * @yields {MappedTokenNode} Mapped token nodes as they are processed.
   */
  *map(tokenStream, associationFunctions) {
    // Context object shared across association functions during mapping
    const context = { history: [] };

    for (const token of tokenStream) {
      // Create the node. Parent is initially null; association functions determine the parent.
      const node = new MappedTokenNode(token);

      // Apply all association functions to the node
      // These functions are responsible for calling node.setParent() if needed.
      for (const assocFn of associationFunctions) {
        assocFn(node, context);
      }

      context.history.push(node);
      yield node;
    }
  }

  // --- Example Association Function Factories ---

  /**
   * Factory for creating an association function that builds hierarchy based on block markers.
   * e.g., 'BLOCK_START' pushes a new level, 'BLOCK_END' pops it.
   */
  static createHierarchyBuilder(startMarkerType, endMarkerType) {
    // Initialize the stack within the closure of the returned function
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
