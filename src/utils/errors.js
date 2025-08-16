/**
 * Error handling utilities for consistent error management across the library
 */

/**
 * Creates a standardized error with additional context
 * @param {string} message - The error message
 * @param {Record<string, any>} [context] - Additional context for debugging
 * @param {ErrorConstructor} [ErrorType] - The error constructor to use (default: Error)
 * @returns {Error} The created error
 */
export function createError(message, context = {}, ErrorType = Error) {
  const error = new ErrorType(message);

  if (context && typeof context === "object") {
    Object.keys(context).forEach((key) => {
      Object.defineProperty(error, key, {
        value: /** @type {Record<string, any>} */ (context)[key],
        writable: false,
        enumerable: false,
        configurable: true,
      });
    });
  }

  return error;
}

/**
 * Logs an error with consistent formatting and context
 * @param {string} component - The component/module where the error occurred
 * @param {Error|string} error - The error to log
 * @param {object} context - Additional context for debugging
 */
export function logError(component, error, context = {}) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : "";

  console.error(`[${component}] ${errorMessage}`, {
    ...context,
    stack: stack || "No stack trace available",
  });
}

/**
 * Wraps an async function to provide consistent error handling
 * @param {Function} fn - The async function to wrap
 * @param {string} component - The component name for logging
 * @param {object} options - Error handling options
 * @param {Function} [options.onError] - Custom error handler
 * @param {boolean} [options.rethrow=true] - Whether to rethrow the error after handling
 * @returns {Function} The wrapped function
 */
export function withErrorHandling(fn, component, options = {}) {
  const { onError, rethrow = true } = options;

  return async function wrappedFunction(/** @type {any[]} */ ...args) {
    try {
      // @ts-ignore - Dynamic this context is intentional for error handling wrapper
      return await fn.apply(this, args);
    } catch (error) {
      const enhancedError = createError(
        `Error in ${component}: ${error instanceof Error ? error.message : String(error)}`,
        {
          component,
          originalError: error,
          args: args.length > 0 ? "[redacted for privacy]" : [],
        },
      );

      if (onError) {
        try {
          onError(enhancedError);
        } catch (handlerError) {
          logError(
            "ErrorHandler",
            handlerError instanceof Error ? handlerError : String(handlerError),
            { originalError: error },
          );
        }
      } else {
        logError(component, enhancedError);
      }

      if (rethrow) {
        throw enhancedError;
      }

      return undefined;
    }
  };
}

/**
 * Common error types used throughout the library
 */
export class ValidationError extends Error {
  /**
   * @param {string} message - The error message.
   * @param {string | null} [field] - The field that failed validation.
   */
  constructor(message, field = null) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

/**
 * Configuration Error function class
 */
export class ConfigurationError extends Error {
  /**
   * @param {string} message - The error message.
   * @param {any} [config] - The configuration that caused the error.
   */
  constructor(message, config = null) {
    super(message);
    this.name = "ConfigurationError";
    this.config = config;
  }
}

/**
 * Network Error function class
 */
export class NetworkError extends Error {
  /**
   * @param {string} message - The error message.
   * @param {number | null} [status] - The HTTP status code.
   * @param {string | null} [url] - The URL that caused the error.
   */
  constructor(message, status = null, url = null) {
    super(message);
    this.name = "NetworkError";
    this.status = status;
    this.url = url;
  }
}

/**
 * Timeout Error function class
 */
export class TimeoutError extends Error {
  /**
   * @param {string} message - The error message.
   * @param {number | null} [timeout] - The timeout value that was exceeded.
   */
  constructor(message, timeout = null) {
    super(message);
    this.name = "TimeoutError";
    this.timeout = timeout;
  }
}

/**
 * Safely extracts an error message from various error types
 * @param {any} error - The error to extract message from
 * @returns {string} The error message
 */
export function getErrorMessage(error) {
  if (typeof error === "string") {
    return error;
  }

  if (error instanceof Error) {
    return error.message;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    typeof error.toString === "function"
  ) {
    return error.toString();
  }

  return "Unknown error occurred";
}

/**
 * Checks if an error is of a specific type or has specific properties
 * @param {any} error - The error to check
 * @param {object} criteria - The criteria to match
 * @param {Function} [criteria.type] - The error constructor to check against
 * @param {string} [criteria.name] - The error name to check
 * @param {string} [criteria.message] - Partial message to search for
 * @returns {boolean} Whether the error matches the criteria
 */
export function isErrorType(error, criteria) {
  if (!error) return false;

  if (criteria.type && !(error instanceof criteria.type)) {
    return false;
  }

  if (criteria.name && error.name !== criteria.name) {
    return false;
  }

  if (criteria.message) {
    const errorMessage = getErrorMessage(error);
    if (!errorMessage.includes(criteria.message)) {
      return false;
    }
  }

  return true;
}

/**
 * Retries an async operation with exponential backoff
 * @param {Function} operation - The async operation to retry
 * @param {object} options - Retry options
 * @param {number} [options.maxRetries=3] - Maximum number of retries
 * @param {number} [options.baseDelay=1000] - Base delay in ms
 * @param {number} [options.maxDelay=10000] - Maximum delay in ms
 * @param {Function} [options.shouldRetry] - Function to determine if error should trigger retry
 * @returns {Promise<any>} The result of the operation
 */
export async function retryWithBackoff(operation, options = {}) {
  const {
    maxRetries = 3,
    baseDelay = 1000,
    maxDelay = 10000,
    shouldRetry = () => true,
  } = options;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      if (attempt === maxRetries || !shouldRetry(error)) {
        throw error;
      }

      const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}
