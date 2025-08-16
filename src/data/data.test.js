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
