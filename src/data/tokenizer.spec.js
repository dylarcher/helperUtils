/**
 * @file tokenizer.spec.js - Console Assert Tests for Tokenizer
 * @description Console assert tests using console.assert
 */

import { tokenize } from './tokenizer.js';

console.log('Running Tokenizer console.assert tests...');


(() => {
  const input = 'abc 123 def';
  const rules = new Map([
    ['WORD', /[a-zA-Z]+/y],
    ['NUMBER', /\d+/y],
    ['WHITESPACE', /\s+/y]
  ]);

  const tokens = Array.from(tokenize(input, rules));
  console.assert(tokens.length === 5, 'should have correct number of tokens');
  console.assert(tokens[0].type === 'WORD' && tokens[0].value === 'abc', 'should tokenize word correctly');
  console.assert(tokens[2].type === 'NUMBER' && tokens[2].value === '123', 'should tokenize number correctly');
  console.log('✓ Basic tokenization tests passed');
})();


(() => {
  const input = '';
  const rules = new Map([['WORD', /[a-zA-Z]+/y]]);
  const tokens = Array.from(tokenize(input, rules));
  console.assert(tokens.length === 0, 'should handle empty input');
  console.log('✓ Empty input tests passed');
})();


(() => {
  const input = 'a+b';
  const rules = new Map([
    ['LETTER', /[a-zA-Z]/y],
    ['OPERATOR', /[+\-*/]/y]
  ]);

  const tokens = Array.from(tokenize(input, rules));
  console.assert(tokens.length === 3, 'should have correct number of single char tokens');
  console.assert(tokens[0].type === 'LETTER' && tokens[0].value === 'a', 'should tokenize first letter');
  console.assert(tokens[1].type === 'OPERATOR' && tokens[1].value === '+', 'should tokenize operator');
  console.assert(tokens[2].type === 'LETTER' && tokens[2].value === 'b', 'should tokenize second letter');
  console.log('✓ Single character token tests passed');
})();


(() => {
  const rules = new Map([['WORD', /[a-zA-Z]+/y]]);

  try {
    Array.from(tokenize(null, rules));
    console.assert(false, 'should throw error for null input');
  } catch (error) {
    console.assert(error.message.includes('string'), 'should validate input type');
  }

  try {
    Array.from(tokenize('test', null));
    console.assert(false, 'should throw error for null rules');
  } catch (error) {
    console.assert(error.message.includes('Map'), 'should validate rules type');
  }

  console.log('✓ Validation tests passed');
})();


(() => {
  const input = 'test';
  const rules = new Map([['WORD', /[a-zA-Z]+/]]); 

  try {
    Array.from(tokenize(input, rules));
    console.assert(false, 'should throw error for non-sticky regex');
  } catch (error) {
    console.assert(error.message.includes('sticky'), 'should require sticky flag');
  }

  console.log('✓ Non-sticky regex tests passed');
})();


(() => {
  const input = 'abc@def';
  const rules = new Map([['WORD', /[a-zA-Z]+/y]]);

  
  const originalError = console.error;
  let errorCaptured = false;
  console.error = (message) => {
    if (message.includes('Unrecognized token')) {
      errorCaptured = true;
    }
  };

  const tokens = Array.from(tokenize(input, rules));
  console.error = originalError;

  console.assert(tokens.length === 3, 'should handle unrecognized characters');
  console.assert(tokens[1].type === 'ERROR' && tokens[1].value === '@', 'should create ERROR token');
  console.assert(errorCaptured, 'should log error for unrecognized character');
  console.log('✓ Unrecognized character tests passed');
})();


(() => {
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

  console.assert(significantTokens.length === 5, 'should tokenize programming language correctly');
  console.assert(significantTokens[0].type === 'KEYWORD' && significantTokens[0].value === 'let', 'should identify keyword');
  console.assert(significantTokens[1].type === 'IDENTIFIER' && significantTokens[1].value === 'x', 'should identify variable');
  console.assert(significantTokens[4].type === 'SEMICOLON', 'should identify semicolon');
  console.log('✓ Programming language tokenization tests passed');
})();


(() => {
  const input = 'a b';
  const rules = new Map([
    ['LETTER', /[a-zA-Z]/y],
    ['WHITESPACE', /\s+/y]
  ]);

  const generator = tokenize(input, rules);
  console.assert(typeof generator.next === 'function', 'should return generator');
  console.assert(typeof generator[Symbol.iterator] === 'function', 'should be iterable');

  const result = generator.next();
  console.assert(result.done === false, 'should yield values');
  console.assert(result.value.type === 'LETTER' && result.value.value === 'a', 'should yield correct first token');
  console.log('✓ Generator behavior tests passed');
})();


(() => {
  const input = '3.14 2.5';
  const rules = new Map([
    ['FLOAT', /\d+\.\d+/y],
    ['WHITESPACE', /\s+/y]
  ]);

  const tokens = Array.from(tokenize(input, rules));
  const numbers = tokens.filter(t => t.type === 'FLOAT');

  console.assert(numbers.length === 2, 'should tokenize floating point numbers');
  console.assert(numbers[0].value === '3.14', 'should handle first float');
  console.assert(numbers[1].value === '2.5', 'should handle second float');
  console.log('✓ Floating point tests passed');
})();

setTimeout(() => {
  console.log('All Tokenizer console.assert tests completed!');
}, 100);
