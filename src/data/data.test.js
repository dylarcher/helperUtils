import { describe, expect, test } from "vitest";
import * as dataIndex from "./index.js";
import { tokenize } from "./tokenizer.js";
import { MappedTokenNode } from "./tokenMapper.js";

describe("Data Processing", () => {
  describe("Tokenizer", () => {
    test("tokenizes input string with rules", () => {
      const rules = new Map([
        ["NUMBER", /\d+/y],
        ["PLUS", /\+/y],
        ["WHITESPACE", /\s+/y],
      ]);

      const tokens = Array.from(tokenize("123 + 456", rules));

      expect(tokens).toHaveLength(5);
      expect(tokens[0]).toEqual({ type: "NUMBER", value: "123", position: 0 });
      expect(tokens[1]).toEqual({
        type: "WHITESPACE",
        value: " ",
        position: 3,
      });
      expect(tokens[2]).toEqual({ type: "PLUS", value: "+", position: 4 });
      expect(tokens[3]).toEqual({
        type: "WHITESPACE",
        value: " ",
        position: 5,
      });
      expect(tokens[4]).toEqual({ type: "NUMBER", value: "456", position: 6 });
    });

    test("handles no matches by creating ERROR tokens", () => {
      const rules = new Map([["NUMBER", /\d+/y]]);

      const tokens = Array.from(tokenize("abc", rules));

      // Should create ERROR tokens for each unrecognized character
      expect(tokens).toHaveLength(3);
      expect(tokens[0]).toEqual({ type: "ERROR", value: "a", position: 0 });
      expect(tokens[1]).toEqual({ type: "ERROR", value: "b", position: 1 });
      expect(tokens[2]).toEqual({ type: "ERROR", value: "c", position: 2 });
    });

    test("validates sticky flag requirement", () => {
      const rules = new Map([
        ["NUMBER", /\d+/], // Missing sticky flag
      ]);

      expect(() => Array.from(tokenize("123", rules))).toThrow(
        "must have the 'y' (sticky) flag",
      );
    });
  });

  describe("Token Mapper", () => {
    test("MappedTokenNode stores token and relationships", () => {
      const token = { type: "NUMBER", value: "123", position: 0 };
      const node = new MappedTokenNode(token);

      expect(node.token).toBe(token);
      expect(node.parent).toBeNull();
      expect(node.children).toEqual([]);
    });

    test("MappedTokenNode handles parent-child relationships", () => {
      const parentToken = { type: "EXPR", value: "expression" };
      const childToken = { type: "NUMBER", value: "123" };

      const parent = new MappedTokenNode(parentToken);
      const child = new MappedTokenNode(childToken, parent);

      parent.children.push(child);

      expect(child.parent).toBe(parent);
      expect(parent.children).toContain(child);
    });

    test("MappedTokenNode manages external associations", () => {
      const token = { type: "VARIABLE", value: "x" };
      const node = new MappedTokenNode(token);

      node.addExternalAssociation("references", { line: 1, column: 5 });
      node.addExternalAssociation("references", { line: 3, column: 10 });

      expect(node.externalAssociations.has("references")).toBe(true);
      const references = node.externalAssociations.get("references");
      expect(references).toHaveLength(2);
      expect(references[0]).toEqual({ line: 1, column: 5 });
      expect(references[1]).toEqual({ line: 3, column: 10 });
    });

    test("MappedTokenNode iterates over descendants", () => {
      const root = new MappedTokenNode({ type: "ROOT", value: "root" });
      const child1 = new MappedTokenNode({ type: "CHILD1", value: "child1" });
      const child2 = new MappedTokenNode({ type: "CHILD2", value: "child2" });
      const grandchild = new MappedTokenNode({
        type: "GRANDCHILD",
        value: "grandchild",
      });

      root.children.push(child1, child2);
      child1.children.push(grandchild);

      const descendants = Array.from(root.descendants());

      expect(descendants).toHaveLength(3);
      expect(descendants[0]).toBe(child1);
      expect(descendants[1]).toBe(grandchild);
      expect(descendants[2]).toBe(child2);
    });
  });

  describe("TokenMapper Class", () => {
    let TokenMapper;

    beforeAll(async () => {
      const module = await import("./tokenMapper.js");
      TokenMapper = module.TokenMapper;
    });

    test("TokenMapper creates instance", () => {
      const mapper = new TokenMapper();
      expect(mapper).toBeDefined();
    });

    test("MappedTokenNode parent property", () => {
      const parentToken = { type: "PARENT", value: "parent" };
      const childToken = { type: "CHILD", value: "child" };
      const parent = new MappedTokenNode(parentToken);
      const child = new MappedTokenNode(childToken, parent);

      expect(child.parent).toBe(parent);
    });

    test("MappedTokenNode setParent method", () => {
      const parentToken = { type: "PARENT", value: "parent" };
      const childToken = { type: "CHILD", value: "child" };
      const parent = new MappedTokenNode(parentToken);
      const child = new MappedTokenNode(childToken);

      child.setParent(parent);

      expect(child.parent).toBe(parent);
      expect(parent.children).toContain(child);
    });

    test("MappedTokenNode setParent removes from previous parent", () => {
      const parent1Token = { type: "PARENT1", value: "parent1" };
      const parent2Token = { type: "PARENT2", value: "parent2" };
      const childToken = { type: "CHILD", value: "child" };
      
      const parent1 = new MappedTokenNode(parent1Token);
      const parent2 = new MappedTokenNode(parent2Token);
      const child = new MappedTokenNode(childToken);

      child.setParent(parent1);
      expect(parent1.children).toContain(child);
      expect(child.parent).toBe(parent1);

      child.setParent(parent2);
      expect(parent1.children).not.toContain(child);
      expect(parent2.children).toContain(child);
      expect(child.parent).toBe(parent2);
    });

    test("MappedTokenNode setParent to null", () => {
      const parentToken = { type: "PARENT", value: "parent" };
      const childToken = { type: "CHILD", value: "child" };
      
      const parent = new MappedTokenNode(parentToken);
      const child = new MappedTokenNode(childToken, parent);

      expect(child.parent).toBe(parent);
      expect(parent.children).toContain(child);

      child.setParent(null);
      expect(child.parent).toBeNull();
      expect(parent.children).not.toContain(child);
    });

    test("MappedTokenNode ancestors iterator", () => {
      const grandparent = new MappedTokenNode({ type: "GP", value: "gp" });
      const parent = new MappedTokenNode({ type: "P", value: "p" });
      const child = new MappedTokenNode({ type: "C", value: "c" });

      parent.setParent(grandparent);
      child.setParent(parent);

      const ancestors = Array.from(child.ancestors());
      expect(ancestors).toEqual([parent, grandparent]);
    });

    test("MappedTokenNode descendants iterator", () => {
      const parent = new MappedTokenNode({ type: "P", value: "p" });
      const child1 = new MappedTokenNode({ type: "C1", value: "c1" });
      const child2 = new MappedTokenNode({ type: "C2", value: "c2" });
      const grandchild = new MappedTokenNode({ type: "GC", value: "gc" });

      child1.setParent(parent);
      child2.setParent(parent);
      grandchild.setParent(child1);

      const descendants = Array.from(parent.descendants());
      expect(descendants).toEqual([child1, grandchild, child2]);
    });

    test("MappedTokenNode addExternalAssociation", () => {
      const node = new MappedTokenNode({ type: "TEST", value: "test" });
      
      node.addExternalAssociation("metadata", { key: "value1" });
      node.addExternalAssociation("metadata", { key: "value2" });
      node.addExternalAssociation("other", { different: "data" });

      expect(node.externalAssociations.get("metadata")).toEqual([
        { key: "value1" },
        { key: "value2" }
      ]);
      expect(node.externalAssociations.get("other")).toEqual([
        { different: "data" }
      ]);
    });

    test("TokenMapper map method processes tokens with association functions", async () => {
      const mapper = new TokenMapper();
      const tokens = [
        { type: "A", value: "a" },
        { type: "B", value: "b" },
        { type: "C", value: "c" }
      ];

      const associationFunction = vi.fn((node, context) => {
        node.addExternalAssociation("test", `processed-${node.token.value}`);
      });

      const result = [];
      for await (const node of mapper.map(tokens, [associationFunction])) {
        result.push(node);
      }

      expect(result).toHaveLength(3);
      expect(associationFunction).toHaveBeenCalledTimes(3);
      expect(result[0].externalAssociations.get("test")).toEqual(["processed-a"]);
      expect(result[1].externalAssociations.get("test")).toEqual(["processed-b"]);
      expect(result[2].externalAssociations.get("test")).toEqual(["processed-c"]);
    });

    test("TokenMapper map method handles multiple association functions", async () => {
      const mapper = new TokenMapper();
      const tokens = [{ type: "TEST", value: "test" }];

      const assocFn1 = vi.fn((node, context) => {
        node.addExternalAssociation("layer1", "data1");
      });
      const assocFn2 = vi.fn((node, context) => {
        node.addExternalAssociation("layer2", "data2");
      });

      const result = [];
      for await (const node of mapper.map(tokens, [assocFn1, assocFn2])) {
        result.push(node);
      }

      expect(result).toHaveLength(1);
      expect(assocFn1).toHaveBeenCalledTimes(1);
      expect(assocFn2).toHaveBeenCalledTimes(1);
      expect(result[0].externalAssociations.get("layer1")).toEqual(["data1"]);
      expect(result[0].externalAssociations.get("layer2")).toEqual(["data2"]);
    });

    test("TokenMapper streamingMap method with yield interval", async () => {
      const mapper = new TokenMapper();
      const tokens = Array.from({ length: 5 }, (_, i) => ({ 
        type: "TOKEN", 
        value: `token${i}` 
      }));

      const associationFunction = vi.fn();
      
      // Mock nextTick for yield testing
      const AsyncUtils = await import("../utils/async.js");
      const nextTickSpy = vi.spyOn(AsyncUtils, "nextTick").mockResolvedValue();

      const result = [];
      for await (const node of mapper.streamingMap(tokens, [associationFunction], { yieldInterval: 2 })) {
        result.push(node);
      }

      expect(result).toHaveLength(5);
      expect(associationFunction).toHaveBeenCalledTimes(5);
      // Should yield control after processing 2 items (at positions 2 and 4)
      expect(nextTickSpy).toHaveBeenCalledTimes(2);

      nextTickSpy.mockRestore();
    });

    test("TokenMapper streamingMap method with default options", async () => {
      const mapper = new TokenMapper();
      const tokens = [{ type: "TEST", value: "test" }];

      const associationFunction = vi.fn();

      const result = [];
      for await (const node of mapper.streamingMap(tokens, [associationFunction])) {
        result.push(node);
      }

      expect(result).toHaveLength(1);
      expect(associationFunction).toHaveBeenCalledTimes(1);
    });

    test("TokenMapper createHierarchyBuilder creates proper hierarchy", async () => {
      const mapper = new TokenMapper();
      const hierarchyBuilder = TokenMapper.createHierarchyBuilder("START", "END");
      
      const tokens = [
        { type: "START", value: "start1" },
        { type: "CONTENT", value: "content1" },
        { type: "START", value: "start2" },
        { type: "CONTENT", value: "content2" },
        { type: "END", value: "end2" },
        { type: "CONTENT", value: "content3" },
        { type: "END", value: "end1" }
      ];

      const result = [];
      for await (const node of mapper.map(tokens, [hierarchyBuilder])) {
        result.push(node);
      }

      // Check hierarchy structure
      const start1 = result[0];
      const content1 = result[1];
      const start2 = result[2];
      const content2 = result[3];
      const end2 = result[4];
      const content3 = result[5];
      const end1 = result[6];

      expect(start1.parent).toBeNull();
      expect(content1.parent).toBe(start1);
      expect(start2.parent).toBe(start1);
      expect(content2.parent).toBe(start2);
      expect(end2.parent).toBe(start1); // After popping start2
      expect(content3.parent).toBe(start1);
      expect(end1.parent).toBeNull(); // After popping start1
    });

    test("TokenMapper createHierarchyBuilder handles nested blocks", async () => {
      const mapper = new TokenMapper();
      const hierarchyBuilder = TokenMapper.createHierarchyBuilder("{", "}");
      
      const tokens = [
        { type: "{", value: "{" },
        { type: "TOKEN", value: "outer" },
        { type: "{", value: "{" },
        { type: "TOKEN", value: "inner" },
        { type: "}", value: "}" },
        { type: "TOKEN", value: "outer2" },
        { type: "}", value: "}" }
      ];

      const result = [];
      for await (const node of mapper.map(tokens, [hierarchyBuilder])) {
        result.push(node);
      }

      const outerStart = result[0];
      const outerToken = result[1];
      const innerStart = result[2];
      const innerToken = result[3];
      const innerEnd = result[4];
      const outerToken2 = result[5];
      const outerEnd = result[6];

      expect(outerStart.parent).toBeNull();
      expect(outerToken.parent).toBe(outerStart);
      expect(innerStart.parent).toBe(outerStart);
      expect(innerToken.parent).toBe(innerStart);
      expect(innerEnd.parent).toBe(outerStart); // After popping innerStart
      expect(outerToken2.parent).toBe(outerStart);
      expect(outerEnd.parent).toBeNull(); // After popping outerStart
    });

    test("TokenMapper createExternalLinker links metadata", async () => {
      const mapper = new TokenMapper();
      const metadataMap = new Map([
        ["key1", { metadata: "value1" }],
        ["key2", { metadata: "value2" }]
      ]);
      const externalLinker = TokenMapper.createExternalLinker("metadata", metadataMap);
      
      const tokens = [
        { type: "TOKEN", value: "key1" },
        { type: "TOKEN", value: "key2" },
        { type: "TOKEN", value: "key3" } // No metadata for this one
      ];

      const result = [];
      for await (const node of mapper.map(tokens, [externalLinker])) {
        result.push(node);
      }

      expect(result[0].externalAssociations.get("metadata")).toEqual([{ metadata: "value1" }]);
      expect(result[1].externalAssociations.get("metadata")).toEqual([{ metadata: "value2" }]);
      expect(result[2].externalAssociations.has("metadata")).toBe(false);
    });

    test("TokenMapper createExternalLinker with custom lookup property", async () => {
      const mapper = new TokenMapper();
      const metadataMap = new Map([
        ["id1", { info: "data1" }],
        ["id2", { info: "data2" }]
      ]);
      const externalLinker = TokenMapper.createExternalLinker("info", metadataMap, "id");
      
      const tokens = [
        { type: "TOKEN", value: "token1", id: "id1" },
        { type: "TOKEN", value: "token2", id: "id2" },
        { type: "TOKEN", value: "token3", id: "id3" }
      ];

      const result = [];
      for await (const node of mapper.map(tokens, [externalLinker])) {
        result.push(node);
      }

      expect(result[0].externalAssociations.get("info")).toEqual([{ info: "data1" }]);
      expect(result[1].externalAssociations.get("info")).toEqual([{ info: "data2" }]);
      expect(result[2].externalAssociations.has("info")).toBe(false);
    });

    test("TokenMapper handles async token streams", async () => {
      const mapper = new TokenMapper();
      
      async function* asyncTokenStream() {
        yield { type: "A", value: "a" };
        yield { type: "B", value: "b" };
        yield { type: "C", value: "c" };
      }

      const associationFunction = vi.fn();
      const result = [];
      
      for await (const node of mapper.map(asyncTokenStream(), [associationFunction])) {
        result.push(node);
      }

      expect(result).toHaveLength(3);
      expect(associationFunction).toHaveBeenCalledTimes(3);
      expect(result[0].token.value).toBe("a");
      expect(result[1].token.value).toBe("b");
      expect(result[2].token.value).toBe("c");
    });

    test("complex scenario with multiple association functions", async () => {
      const mapper = new TokenMapper();
      const hierarchyBuilder = TokenMapper.createHierarchyBuilder("START", "END");
      
      const metadataMap = new Map([
        ["important", { priority: "high" }],
        ["normal", { priority: "medium" }]
      ]);
      const externalLinker = TokenMapper.createExternalLinker("priority", metadataMap);

      const tokens = [
        { type: "START", value: "important" },
        { type: "CONTENT", value: "normal" },
        { type: "CONTENT", value: "other" },
        { type: "END", value: "end" }
      ];

      const result = [];
      for await (const node of mapper.map(tokens, [hierarchyBuilder, externalLinker])) {
        result.push(node);
      }

      // Check both hierarchy and external associations
      const start = result[0];
      const content1 = result[1];
      const content2 = result[2];
      const end = result[3];

      // Hierarchy
      expect(start.parent).toBeNull();
      expect(content1.parent).toBe(start);
      expect(content2.parent).toBe(start);
      expect(end.parent).toBeNull();

      // External associations
      expect(start.externalAssociations.get("priority")).toEqual([{ priority: "high" }]);
      expect(content1.externalAssociations.get("priority")).toEqual([{ priority: "medium" }]);
      expect(content2.externalAssociations.has("priority")).toBe(false);
    });
  });

  describe("Index exports", () => {
    test("exports all data modules", () => {
      expect(dataIndex).toBeDefined();
      expect(dataIndex.tokenize).toBeDefined();
      expect(dataIndex.MappedTokenNode).toBeDefined();
      expect(dataIndex.TokenMapper).toBeDefined();
    });
  });
});
