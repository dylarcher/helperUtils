import { strict as assert } from 'assert';
import { describe, test } from 'node:test';
import { MappedTokenNode, TokenMapper } from './tokenMapper.js';

describe('MappedTokenNode', () => {
  describe('constructor', () => {
    test('should create a node with token and optional parent', () => {
      const token = { type: 'test', value: 'value' };
      const node = new MappedTokenNode(token);

      assert.strictEqual(node.token, token);
      assert.strictEqual(node.parent, null);
      assert.deepStrictEqual(node.children, []);
      assert.ok(node.externalAssociations instanceof Map);
    });

    test('should create a node with parent', () => {
      const parentToken = { type: 'parent', value: 'parent' };
      const parentNode = new MappedTokenNode(parentToken);

      const token = { type: 'child', value: 'child' };
      const node = new MappedTokenNode(token, parentNode);

      assert.strictEqual(node.parent, parentNode);
      // Constructor doesn't automatically add to parent's children
      // You need to call setParent to establish bidirectional relationship
      node.setParent(parentNode);
      assert.ok(parentNode.children.includes(node));
    });
  });

  describe('setParent', () => {
    test('should set parent and update parent\'s children', () => {
      const parentToken = { type: 'parent', value: 'parent' };
      const parentNode = new MappedTokenNode(parentToken);

      const token = { type: 'child', value: 'child' };
      const node = new MappedTokenNode(token);

      node.setParent(parentNode);

      assert.strictEqual(node.parent, parentNode);
      assert.ok(parentNode.children.includes(node));
    });

    test('should remove from old parent when setting new parent', () => {
      const oldParent = new MappedTokenNode({ type: 'old', value: 'old' });
      const newParent = new MappedTokenNode({ type: 'new', value: 'new' });
      const node = new MappedTokenNode({ type: 'child', value: 'child' });

      node.setParent(oldParent);
      assert.ok(oldParent.children.includes(node));

      node.setParent(newParent);
      assert.ok(!oldParent.children.includes(node));
      assert.ok(newParent.children.includes(node));
      assert.strictEqual(node.parent, newParent);
    });

    test('should handle setting null parent', () => {
      const parent = new MappedTokenNode({ type: 'parent', value: 'parent' });
      const node = new MappedTokenNode({ type: 'child', value: 'child' });

      node.setParent(parent);
      assert.strictEqual(node.parent, parent);

      node.setParent(null);
      assert.strictEqual(node.parent, null);
      assert.ok(!parent.children.includes(node));
    });
  });

  describe('ancestors', () => {
    test('should yield ancestors in order', () => {
      const grandparent = new MappedTokenNode({ type: 'grandparent', value: 'gp' });
      const parent = new MappedTokenNode({ type: 'parent', value: 'p' });
      const node = new MappedTokenNode({ type: 'child', value: 'c' });

      parent.setParent(grandparent);
      node.setParent(parent);

      const ancestors = Array.from(node.ancestors());
      assert.strictEqual(ancestors.length, 2);
      assert.strictEqual(ancestors[0], parent);
      assert.strictEqual(ancestors[1], grandparent);
    });

    test('should yield empty for node with no parent', () => {
      const node = new MappedTokenNode({ type: 'root', value: 'root' });
      const ancestors = Array.from(node.ancestors());
      assert.strictEqual(ancestors.length, 0);
    });
  });

  describe('descendants', () => {
    test('should yield descendants in depth-first order', () => {
      const root = new MappedTokenNode({ type: 'root', value: 'root' });
      const child1 = new MappedTokenNode({ type: 'child', value: 'child1' });
      const child2 = new MappedTokenNode({ type: 'child', value: 'child2' });
      const grandchild = new MappedTokenNode({ type: 'grandchild', value: 'gc' });

      child1.setParent(root);
      child2.setParent(root);
      grandchild.setParent(child1);

      const descendants = Array.from(root.descendants());
      assert.strictEqual(descendants.length, 3);
      assert.strictEqual(descendants[0], child1);
      assert.strictEqual(descendants[1], grandchild);
      assert.strictEqual(descendants[2], child2);
    });

    test('should yield empty for leaf node', () => {
      const node = new MappedTokenNode({ type: 'leaf', value: 'leaf' });
      const descendants = Array.from(node.descendants());
      assert.strictEqual(descendants.length, 0);
    });
  });

  describe('addExternalAssociation', () => {
    test('should add external association', () => {
      const node = new MappedTokenNode({ type: 'test', value: 'test' });

      node.addExternalAssociation('metadata', { key: 'value' });

      assert.ok(node.externalAssociations.has('metadata'));
      assert.deepStrictEqual(node.externalAssociations.get('metadata'), [{ key: 'value' }]);
    });

    test('should append to existing layer', () => {
      const node = new MappedTokenNode({ type: 'test', value: 'test' });

      node.addExternalAssociation('layer', 'data1');
      node.addExternalAssociation('layer', 'data2');

      assert.deepStrictEqual(node.externalAssociations.get('layer'), ['data1', 'data2']);
    });
  });
});

describe('TokenMapper', () => {
  describe('map', () => {
    test('should process tokens with association functions', async () => {
      const mapper = new TokenMapper();
      const tokens = [
        { type: 'A', value: '1' },
        { type: 'B', value: '2' },
        { type: 'A', value: '3' }
      ];

      const associationFn = (node, context) => {
        node.addExternalAssociation('processed', true);
      };

      const results = [];
      for await (const node of mapper.map(tokens, [associationFn])) {
        results.push(node);
      }

      assert.strictEqual(results.length, 3);
      results.forEach(node => {
        assert.ok(node.externalAssociations.has('processed'));
        assert.deepStrictEqual(node.externalAssociations.get('processed'), [true]);
      });
    });

    test('should maintain processing context', async () => {
      const mapper = new TokenMapper();
      const tokens = [
        { type: 'A', value: '1' },
        { type: 'B', value: '2' },
        { type: 'C', value: '3' }
      ];

      const associationFn = (node, context) => {
        node.addExternalAssociation('position', context.history.length);
      };

      const results = [];
      for await (const node of mapper.map(tokens, [associationFn])) {
        results.push(node);
      }

      assert.strictEqual(results[0].externalAssociations.get('position')[0], 0);
      assert.strictEqual(results[1].externalAssociations.get('position')[0], 1);
      assert.strictEqual(results[2].externalAssociations.get('position')[0], 2);
    });
  });

  describe('streamingMap', () => {
    test('should process tokens with periodic yielding', async () => {
      const mapper = new TokenMapper();
      const tokens = Array.from({ length: 10 }, (_, i) => ({ type: 'T', value: i }));

      const associationFn = (node, context) => {
        node.addExternalAssociation('index', node.token.value);
      };

      const results = [];
      for await (const node of mapper.streamingMap(tokens, [associationFn], { yieldInterval: 3 })) {
        results.push(node);
      }

      assert.strictEqual(results.length, 10);
      results.forEach((node, i) => {
        assert.strictEqual(node.externalAssociations.get('index')[0], i);
      });
    });
  });

  describe('createHierarchyBuilder', () => {
    test('should build hierarchical structure', async () => {
      const mapper = new TokenMapper();
      const tokens = [
        { type: 'START', value: '{' },
        { type: 'CONTENT', value: 'inner' },
        { type: 'END', value: '}' }
      ];

      const hierarchyBuilder = TokenMapper.createHierarchyBuilder('START', 'END');

      const results = [];
      for await (const node of mapper.map(tokens, [hierarchyBuilder])) {
        results.push(node);
      }

      const start = results[0]; // START
      const content = results[1]; // CONTENT
      const end = results[2]; // END

      // Check basic hierarchy - based on actual implementation behavior
      assert.strictEqual(start.parent, null); // Root level
      assert.strictEqual(content.parent, start); // Inside the block
      // The END token gets the currentParent (which is START) before the stack is popped
      assert.strictEqual(end.parent, start);
    });
  });

  describe('createExternalLinker', () => {
    test('should link tokens to external metadata', async () => {
      const mapper = new TokenMapper();
      const metadataMap = new Map([
        ['key1', { data: 'metadata1' }],
        ['key2', { data: 'metadata2' }]
      ]);

      const tokens = [
        { type: 'T', value: 'key1' },
        { type: 'T', value: 'unknown' },
        { type: 'T', value: 'key2' }
      ];

      const externalLinker = TokenMapper.createExternalLinker('metadata', metadataMap);

      const results = [];
      for await (const node of mapper.map(tokens, [externalLinker])) {
        results.push(node);
      }

      assert.ok(results[0].externalAssociations.has('metadata'));
      assert.deepStrictEqual(results[0].externalAssociations.get('metadata'), [{ data: 'metadata1' }]);

      assert.ok(!results[1].externalAssociations.has('metadata'));

      assert.ok(results[2].externalAssociations.has('metadata'));
      assert.deepStrictEqual(results[2].externalAssociations.get('metadata'), [{ data: 'metadata2' }]);
    });

    test('should use custom lookup key property', async () => {
      const mapper = new TokenMapper();
      const metadataMap = new Map([
        ['id1', { name: 'item1' }]
      ]);

      const tokens = [
        { type: 'T', value: 'value1', id: 'id1' }
      ];

      const externalLinker = TokenMapper.createExternalLinker('items', metadataMap, 'id');

      const results = [];
      for await (const node of mapper.map(tokens, [externalLinker])) {
        results.push(node);
      }

      assert.ok(results[0].externalAssociations.has('items'));
      assert.deepStrictEqual(results[0].externalAssociations.get('items'), [{ name: 'item1' }]);
    });
  });
});
