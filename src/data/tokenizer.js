
import { validateInstanceOf, validateString } from '../utils/validation.js';

/**
 * Represents a single token with type, value, and position information.
 * @typedef {Object} Token
 * @property {string} type - The type of the token
 * @property {string} value - The actual text value of the token
 * @property {number} position - The starting position of the token in the input
 */

/**
 * Lazily tokenizes an input string based on a set of regular expression rules.
 * @param {string} input - The string to tokenize.
 * @param {Map<string, RegExp>} rules - A Map where keys are token types and values are the corresponding RegExp.
 *    The RegExp must have the 'y' (sticky) flag set to ensure contiguous matching.
 * @yields {{type: string, value: string, position: number}} The next token.
 */
export function* tokenize(input, rules) {
  validateString(input, 'input');
  validateInstanceOf(rules, Map, 'rules');

  let position = 0;

  
  for (const [type, regex] of rules.entries()) {
    if (!regex.sticky) {
      throw new Error(`Regex for token type '${type}' must have the 'y' (sticky) flag.`);
    }
  }

  while (position < input.length) {
    let match = null;
    let tokenType = null;

    
    for (const [type, regex] of rules.entries()) {
      
      regex.lastIndex = position;
      const result = regex.exec(input);

      if (result) {
        match = result[0];
        tokenType = type;
        break;
      }
    }

    if (match) {
      
      yield { type: tokenType, value: match, position };
      position += match.length;
    } else {
      
      const errorChar = input[position];
      console.error(`SyntaxError: Unrecognized token '${errorChar}' at position ${position}`);
      
      yield { type: 'ERROR', value: errorChar, position };
      position++;
    }
  }
}
