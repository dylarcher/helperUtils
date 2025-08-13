/**
 * @file tokenizer.test.js - Unit Tests for Tokenizer
 * @description Node.js unit tests using node:test and node:assert
 */

import assert from 'node:assert';
import { describe, test } from 'node:test';
import { tokenize } from './tokenizer.js';

describe('tokenize', () => {
  describe('basic tokenization', () => {
    test('should tokenize simple input with basic rules', () => {
      const input = 'abc 123 def';
      const rules = new Map([
        ['WORD', /[a-zA-Z]+/y],
        ['NUMBER', /\d+/y],
        ['WHITESPACE', /\s+/y]
      ]);

      const tokens = Array.from(tokenize(input, rules));

      assert.strictEqual(tokens.length, 5);
      assert.deepStrictEqual(tokens[0], { type: 'WORD', value: 'abc', position: 0 });
      assert.deepStrictEqual(tokens[1], { type: 'WHITESPACE', value: ' ', position: 3 });
      assert.deepStrictEqual(tokens[2], { type: 'NUMBER', value: '123', position: 4 });
      assert.deepStrictEqual(tokens[3], { type: 'WHITESPACE', value: ' ', position: 7 });
      assert.deepStrictEqual(tokens[4], { type: 'WORD', value: 'def', position: 8 });
    });

    test('should handle empty input', () => {
      const input = '';
      const rules = new Map([
        ['WORD', /[a-zA-Z]+/y]
      ]);

      const tokens = Array.from(tokenize(input, rules));
      assert.strictEqual(tokens.length, 0);
    });

    test('should handle single character tokens', () => {
      const input = 'a+b';
      const rules = new Map([
        ['LETTER', /[a-zA-Z]/y],
        ['OPERATOR', /[+\-*/]/y]
      ]);

      const tokens = Array.from(tokenize(input, rules));

      assert.strictEqual(tokens.length, 3);
      assert.deepStrictEqual(tokens[0], { type: 'LETTER', value: 'a', position: 0 });
      assert.deepStrictEqual(tokens[1], { type: 'OPERATOR', value: '+', position: 1 });
      assert.deepStrictEqual(tokens[2], { type: 'LETTER', value: 'b', position: 2 });
    });

    test('should handle overlapping rules by using first match', () => {
      const input = 'test';
      const rules = new Map([
        ['WORD', /[a-zA-Z]+/y],
        ['TEST', /test/y] 
      ]);

      const tokens = Array.from(tokenize(input, rules));

      assert.strictEqual(tokens.length, 1);
      assert.deepStrictEqual(tokens[0], { type: 'WORD', value: 'test', position: 0 });
    });
  });

  describe('error handling', () => {
    test('should validate input parameter', () => {
      const rules = new Map([['WORD', /[a-zA-Z]+/y]]);

      assert.throws(
        () => Array.from(tokenize(null, rules)),
        /input must be a string/
      );

      assert.throws(
        () => Array.from(tokenize(123, rules)),
        /input must be a string/
      );
    }); test('should validate rules parameter', () => {
      const input = 'test';

      assert.throws(
        () => Array.from(tokenize(input, null)),
        /rules must be an instance of Map/
      );

      assert.throws(
        () => Array.from(tokenize(input, {})),
        /rules must be an instance of Map/
      );
    });

    test('should throw error for non-sticky regex', () => {
      const input = 'test';
      const rules = new Map([
        ['WORD', /[a-zA-Z]+/] 
      ]);

      assert.throws(
        () => Array.from(tokenize(input, rules)),
        /Regex for token type 'WORD' must have the 'y' \(sticky\) flag/
      );
    });

    test('should handle unrecognized characters', () => {
      const input = 'abc@def';
      const rules = new Map([
        ['WORD', /[a-zA-Z]+/y]
      ]);

      
      const originalError = console.error;
      let errorMessage = '';
      console.error = (message) => {
        errorMessage = message;
      };

      const tokens = Array.from(tokenize(input, rules));

      console.error = originalError;

      assert.strictEqual(tokens.length, 3);
      assert.deepStrictEqual(tokens[0], { type: 'WORD', value: 'abc', position: 0 });
      assert.deepStrictEqual(tokens[1], { type: 'ERROR', value: '@', position: 3 });
      assert.deepStrictEqual(tokens[2], { type: 'WORD', value: 'def', position: 4 });

      assert.ok(errorMessage.includes('Unrecognized token \'@\' at position 3'));
    });

    test('should handle multiple unrecognized characters', () => {
      const input = 'a#b$c';
      const rules = new Map([
        ['LETTER', /[a-zA-Z]/y]
      ]);

      const tokens = Array.from(tokenize(input, rules));

      assert.strictEqual(tokens.length, 5);
      assert.deepStrictEqual(tokens[0], { type: 'LETTER', value: 'a', position: 0 });
      assert.deepStrictEqual(tokens[1], { type: 'ERROR', value: '#', position: 1 });
      assert.deepStrictEqual(tokens[2], { type: 'LETTER', value: 'b', position: 2 });
      assert.deepStrictEqual(tokens[3], { type: 'ERROR', value: '$', position: 3 });
      assert.deepStrictEqual(tokens[4], { type: 'LETTER', value: 'c', position: 4 });
    });
  });

  describe('complex tokenization scenarios', () => {
    test('should tokenize a simple programming language', () => {
      const input = 'let x = 42;';
      const rules = new Map([
        ['KEYWORD', /(?:let|const|var)/y],
        ['IDENTIFIER', /[a-zA-Z_$][a-zA-Z0-9_$]*/y],
        ['NUMBER', /\d+/y],
        ['OPERATOR', /[=+\-*/]/y],
        ['SEMICOLON', /;/y],
        ['WHITESPACE', /\s+/y]
      ]);

      const tokens = Array.from(tokenize(input, rules));

      
      const significantTokens = tokens.filter(t => t.type !== 'WHITESPACE');

      assert.strictEqual(significantTokens.length, 5);
      assert.strictEqual(significantTokens[0].type, 'KEYWORD');
      assert.strictEqual(significantTokens[0].value, 'let');
      assert.strictEqual(significantTokens[1].type, 'IDENTIFIER');
      assert.strictEqual(significantTokens[1].value, 'x');
      assert.strictEqual(significantTokens[2].type, 'OPERATOR');
      assert.strictEqual(significantTokens[2].value, '=');
      assert.strictEqual(significantTokens[3].type, 'NUMBER');
      assert.strictEqual(significantTokens[3].value, '42');
      assert.strictEqual(significantTokens[4].type, 'SEMICOLON');
      assert.strictEqual(significantTokens[4].value, ';');
    }); test('should handle floating point numbers', () => {
      const input = '3.14 2.5';
      const rules = new Map([
        ['FLOAT', /\d+\.\d+/y],
        ['INTEGER', /\d+/y],
        ['WHITESPACE', /\s+/y]
      ]);

      const tokens = Array.from(tokenize(input, rules));

      assert.strictEqual(tokens.length, 3);
      assert.deepStrictEqual(tokens[0], { type: 'FLOAT', value: '3.14', position: 0 });
      assert.deepStrictEqual(tokens[1], { type: 'WHITESPACE', value: ' ', position: 4 });
      assert.deepStrictEqual(tokens[2], { type: 'FLOAT', value: '2.5', position: 5 });
    });

    test('should handle string literals', () => {
      const input = '"hello world" "test"';
      const rules = new Map([
        ['STRING', /"[^"]*"/y],
        ['WHITESPACE', /\s+/y]
      ]);

      const tokens = Array.from(tokenize(input, rules));

      assert.strictEqual(tokens.length, 3);
      assert.deepStrictEqual(tokens[0], { type: 'STRING', value: '"hello world"', position: 0 });
      assert.deepStrictEqual(tokens[1], { type: 'WHITESPACE', value: ' ', position: 13 });
      assert.deepStrictEqual(tokens[2], { type: 'STRING', value: '"test"', position: 14 });
    });

    test('should handle rule priority correctly', () => {
      const input = 'function func';
      const rules = new Map([
        ['FUNCTION_KEYWORD', /function/y], 
        ['IDENTIFIER', /[a-zA-Z]+/y]      
      ]);

      const tokens = Array.from(tokenize(input, rules));

      
      assert.strictEqual(tokens[0].type, 'FUNCTION_KEYWORD');
      assert.strictEqual(tokens[0].value, 'function');
    });
  });

  describe('generator behavior', () => {
    test('should work as a generator (lazy evaluation)', () => {
      const input = 'a b c d e';
      const rules = new Map([
        ['LETTER', /[a-zA-Z]/y],
        ['WHITESPACE', /\s+/y]
      ]);

      const generator = tokenize(input, rules);

      
      assert.strictEqual(typeof generator.next, 'function');
      assert.strictEqual(typeof generator[Symbol.iterator], 'function');

      
      let result = generator.next();
      assert.strictEqual(result.done, false);
      assert.deepStrictEqual(result.value, { type: 'LETTER', value: 'a', position: 0 });

      result = generator.next();
      assert.strictEqual(result.done, false);
      assert.deepStrictEqual(result.value, { type: 'WHITESPACE', value: ' ', position: 1 });
    });

    test('should be iterable with for...of', () => {
      const input = '123 456';
      const rules = new Map([
        ['NUMBER', /\d+/y],
        ['WHITESPACE', /\s+/y]
      ]);

      const tokens = [];
      for (const token of tokenize(input, rules)) {
        tokens.push(token);
      }

      assert.strictEqual(tokens.length, 3);
      assert.strictEqual(tokens[0].type, 'NUMBER');
      assert.strictEqual(tokens[1].type, 'WHITESPACE');
      assert.strictEqual(tokens[2].type, 'NUMBER');
    });
  });
});
