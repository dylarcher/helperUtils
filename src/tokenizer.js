// src/tokenizer.js

/**
 * Lazily tokenizes an input string based on a set of regular expression rules.
 * @param {string} input - The string to tokenize.
 * @param {Map<string, RegExp>} rules - A Map where keys are token types and values are the corresponding RegExp.
 *    The RegExp must have the 'y' (sticky) flag set to ensure contiguous matching.
 * @yields {{type: string, value: string, position: number}} The next token.
 */
export function* tokenize(input, rules) {
  let position = 0;

  // Validation (Performance optimization: skip in production if rules are guaranteed)
  for (const [type, regex] of rules.entries()) {
    if (!regex.sticky) {
      throw new Error(`Regex for token type '${type}' must have the 'y' (sticky) flag.`);
    }
  }

  while (position < input.length) {
    let match = null;
    let tokenType = null;

    // Try to match the input against each rule at the current position
    for (const [type, regex] of rules.entries()) {
      // Set the starting position for the sticky match
      regex.lastIndex = position;
      const result = regex.exec(input);

      if (result) {
        match = result[0];
        tokenType = type;
        break;
      }
    }

    if (match) {
      // Optimization: Skip WHITESPACE or COMMENT tokens if they are defined but not needed in the output stream
      // if (tokenType !== 'WHITESPACE' && tokenType !== 'COMMENT') {
      //    yield { type: tokenType, value: match, position };
      // }
      yield { type: tokenType, value: match, position };
      position += match.length;
    } else {
      // Handle unrecognized characters. If no rule matches, we must advance the position to avoid an infinite loop.
      const errorChar = input[position];
      console.error(`SyntaxError: Unrecognized token '${errorChar}' at position ${position}`);
      // Option 1: Yield an 'ERROR' token
      yield { type: 'ERROR', value: errorChar, position };
      position++;

      // Option 2: Throw an error
      // throw new SyntaxError(`Unrecognized token at position ${position}`);
    }
  }
}
