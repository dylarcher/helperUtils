/**
 * Validation utilities for common parameter checking patterns
 */

/**
 * Validates that a value is an object and not null
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {object} The validated object
 * @throws {TypeError} If the value is not a valid object
 */
export function validateObject(value, paramName = "parameter") {
  if (typeof value !== "object" || value === null) {
    throw new TypeError(`${paramName} must be an object.`);
  }
  return value;
}

/**
 * Validates that a value is a string
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {string} The validated string
 * @throws {TypeError} If the value is not a string
 */
export function validateString(value, paramName = "parameter") {
  if (typeof value !== "string") {
    throw new TypeError(`${paramName} must be a string.`);
  }
  return value;
}

/**
 * Validates that a value is a function
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {Function} The validated function
 * @throws {TypeError} If the value is not a function
 */
export function validateFunction(value, paramName = "parameter") {
  if (typeof value !== "function") {
    throw new TypeError(`${paramName} must be a function.`);
  }
  return value;
}

/**
 * Validates that a value is a number and optionally within a range
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @param {object} options - Validation options
 * @param {number} [options.min] - Minimum allowed value
 * @param {number} [options.max] - Maximum allowed value
 * @param {boolean} [options.integer=false] - Whether the number must be an integer
 * @returns {number} The validated number
 * @throws {TypeError|RangeError} If validation fails
 */
export function validateNumber(value, paramName = "parameter", options = {}) {
  if (typeof value !== "number" || isNaN(value)) {
    throw new TypeError(`${paramName} must be a valid number.`);
  }

  if (options.integer && !Number.isInteger(value)) {
    throw new TypeError(`${paramName} must be an integer.`);
  }

  if (options.min !== undefined && value < options.min) {
    throw new RangeError(`${paramName} must be at least ${options.min}.`);
  }

  if (options.max !== undefined && value > options.max) {
    throw new RangeError(`${paramName} must be at most ${options.max}.`);
  }

  return value;
}

/**
 * Validates that a value is not null or undefined
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {any} The validated value
 * @throws {TypeError} If the value is null or undefined
 */
export function validateRequired(value, paramName = "parameter") {
  if (value === null || value === undefined) {
    throw new TypeError(`${paramName} is required.`);
  }
  return value;
}

/**
 * Validates that a value is an instance of a specific class/constructor
 * @param {any} value - The value to validate
 * @param {Function} expectedType - The expected constructor/class
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {any} The validated value
 * @throws {TypeError} If the value is not an instance of the expected type
 */
export function validateInstanceOf(
  value,
  expectedType,
  paramName = "parameter",
) {
  if (!(value instanceof expectedType)) {
    throw new TypeError(
      `${paramName} must be an instance of ${expectedType.name}.`,
    );
  }
  return value;
}

/**
 * Validates that a number is greater than zero
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {number} The validated number
 * @throws {TypeError|RangeError} If validation fails
 */
export function validatePositiveNumber(value, paramName = "parameter") {
  const validatedValue = validateNumber(value, paramName);
  if (validatedValue <= 0) {
    throw new RangeError(`${paramName} must be greater than 0.`);
  }
  return validatedValue;
}

/**
 * Validates that a string is not empty
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @returns {string} The validated string
 * @throws {TypeError|RangeError} If validation fails
 */
export function validateNonEmptyString(value, paramName = "parameter") {
  const validatedValue = validateString(value, paramName);
  if (validatedValue.trim().length === 0) {
    throw new RangeError(`${paramName} cannot be empty.`);
  }
  return validatedValue;
}

/**
 * Validates that a value is an array and optionally validates its elements
 * @param {any} value - The value to validate
 * @param {string} paramName - Name of the parameter for error messages
 * @param {object} options - Validation options
 * @param {number} [options.minLength] - Minimum array length
 * @param {number} [options.maxLength] - Maximum array length
 * @param {Function} [options.elementValidator] - Function to validate each element
 * @returns {any[]} The validated array
 * @throws {TypeError|RangeError} If validation fails
 */
export function validateArray(value, paramName = "parameter", options = {}) {
  if (!Array.isArray(value)) {
    throw new TypeError(`${paramName} must be an array.`);
  }

  if (options.minLength !== undefined && value.length < options.minLength) {
    throw new RangeError(
      `${paramName} must have at least ${options.minLength} elements.`,
    );
  }

  if (options.maxLength !== undefined && value.length > options.maxLength) {
    throw new RangeError(
      `${paramName} must have at most ${options.maxLength} elements.`,
    );
  }

  if (options.elementValidator) {
    value.forEach((element, index) => {
      try {
        if (options.elementValidator) {
          options.elementValidator(element, `${paramName}[${index}]`);
        }
      } catch (error) {
        /** @type {Error} */
        const err = error instanceof Error ? error : new Error(String(error));
        throw new TypeError(`${paramName}[${index}]: ${err.message}`);
      }
    });
  }

  return value;
}
