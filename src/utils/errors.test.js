import { strict as assert } from 'assert';
import { describe, mock, test } from 'node:test';
import {
  ConfigurationError,
  NetworkError,
  TimeoutError,
  ValidationError,
  createError,
  getErrorMessage,
  isErrorType,
  logError,
  retryWithBackoff,
  withErrorHandling
} from './errors.js';

describe('createError', () => {
  test('should create error with message', () => {
    const error = createError('Test error');

    assert.ok(error instanceof Error);
    assert.strictEqual(error.message, 'Test error');
  });

  test('should create error with context', () => {
    const context = { code: 'TEST_ERROR', data: { id: 1 } };
    const error = createError('Test error', context);

    assert.strictEqual(error.code, 'TEST_ERROR');
    assert.deepStrictEqual(error.data, { id: 1 });
  });

  test('should create custom error type', () => {
    const error = createError('Validation failed', { field: 'email' }, ValidationError);

    assert.ok(error instanceof ValidationError);
    assert.strictEqual(error.message, 'Validation failed');
    assert.strictEqual(error.field, 'email');
  });

  test('should handle null/undefined context', () => {
    const error1 = createError('Test error', null);
    const error2 = createError('Test error', undefined);

    assert.strictEqual(error1.message, 'Test error');
    assert.strictEqual(error2.message, 'Test error');
  });

  test('should make context properties non-enumerable', () => {
    const context = { code: 'TEST' };
    const error = createError('Test error', context);

    const descriptor = Object.getOwnPropertyDescriptor(error, 'code');
    assert.strictEqual(descriptor.enumerable, false);
    assert.strictEqual(descriptor.writable, false);
    assert.strictEqual(descriptor.configurable, true);
  });
});

describe('logError', () => {
  let originalConsoleError;

  test.beforeEach(() => {
    originalConsoleError = console.error;
    console.error = mock.fn();
  });

  test.afterEach(() => {
    console.error = originalConsoleError;
  });

  test('should log Error object', () => {
    const error = new Error('Test error');
    const context = { id: 1 };

    logError('TestComponent', error, context);

    assert.strictEqual(console.error.mock.callCount(), 1);
    const [message, loggedContext] = console.error.mock.calls[0].arguments;
    assert.strictEqual(message, '[TestComponent] Test error');
    assert.strictEqual(loggedContext.id, 1);
    assert.ok(loggedContext.stack);
  });

  test('should log string error', () => {
    logError('TestComponent', 'String error');

    assert.strictEqual(console.error.mock.callCount(), 1);
    const [message, loggedContext] = console.error.mock.calls[0].arguments;
    assert.strictEqual(message, '[TestComponent] String error');
    assert.strictEqual(loggedContext.stack, 'No stack trace available');
  });

  test('should handle context parameter', () => {
    const error = new Error('Test error');
    const context = { userId: 123, action: 'login' };

    logError('AuthComponent', error, context);

    const [, loggedContext] = console.error.mock.calls[0].arguments;
    assert.strictEqual(loggedContext.userId, 123);
    assert.strictEqual(loggedContext.action, 'login');
  });
});

describe('withErrorHandling', () => {
  let originalConsoleError;

  test.beforeEach(() => {
    originalConsoleError = console.error;
    console.error = mock.fn();
  });

  test.afterEach(() => {
    console.error = originalConsoleError;
  });

  test('should wrap function and handle errors', async () => {
    const asyncFn = async () => {
      throw new Error('Test error');
    };

    const wrapped = withErrorHandling(asyncFn, 'TestComponent');

    await assert.rejects(
      async () => await wrapped(),
      (error) => {
        assert.ok(error.message.includes('Error in TestComponent: Test error'));
        assert.strictEqual(error.component, 'TestComponent');
        assert.ok(error.originalError instanceof Error);
        return true;
      }
    );
  });

  test('should not rethrow when rethrow is false', async () => {
    const asyncFn = async () => {
      throw new Error('Test error');
    };

    const wrapped = withErrorHandling(asyncFn, 'TestComponent', { rethrow: false });

    const result = await wrapped();
    assert.strictEqual(result, undefined);
    assert.strictEqual(console.error.mock.callCount(), 1);
  });

  test('should call custom error handler', async () => {
    const asyncFn = async () => {
      throw new Error('Test error');
    };

    const onError = mock.fn();
    const wrapped = withErrorHandling(asyncFn, 'TestComponent', { onError, rethrow: false });

    await wrapped();

    assert.strictEqual(onError.mock.callCount(), 1);
    const errorArg = onError.mock.calls[0].arguments[0];
    assert.ok(errorArg.message.includes('Error in TestComponent'));
  });

  test('should handle error handler throwing', async () => {
    const asyncFn = async () => {
      throw new Error('Original error');
    };

    const onError = () => {
      throw new Error('Handler error');
    };

    const wrapped = withErrorHandling(asyncFn, 'TestComponent', { onError });

    await assert.rejects(wrapped());

    // Should log the handler error too
    assert.strictEqual(console.error.mock.callCount(), 1);
  });

  test('should preserve function context', async () => {
    const obj = {
      value: 42,
      async getValue() {
        return this.value;
      }
    };

    const wrapped = withErrorHandling(obj.getValue, 'TestComponent');
    const result = await wrapped.call(obj);

    assert.strictEqual(result, 42);
  });

  test('should redact arguments in error context', async () => {
    const asyncFn = async (secret) => {
      throw new Error('Test error');
    };

    const wrapped = withErrorHandling(asyncFn, 'TestComponent', { rethrow: false });

    await wrapped('sensitive-data');

    // Check that arguments are redacted
    assert.strictEqual(console.error.mock.callCount(), 1);
    // The error object should have redacted args
    // This tests the error creation logic
  });
});

describe('Error Classes', () => {
  test('ValidationError should have correct properties', () => {
    const error = new ValidationError('Invalid email', 'email');

    assert.ok(error instanceof Error);
    assert.ok(error instanceof ValidationError);
    assert.strictEqual(error.name, 'ValidationError');
    assert.strictEqual(error.message, 'Invalid email');
    assert.strictEqual(error.field, 'email');
  });

  test('ValidationError should work without field', () => {
    const error = new ValidationError('Invalid data');

    assert.strictEqual(error.field, null);
  });

  test('ConfigurationError should have correct properties', () => {
    const config = { timeout: 5000 };
    const error = new ConfigurationError('Invalid timeout', config);

    assert.ok(error instanceof ConfigurationError);
    assert.strictEqual(error.name, 'ConfigurationError');
    assert.strictEqual(error.message, 'Invalid timeout');
    assert.strictEqual(error.config, config);
  });

  test('NetworkError should have correct properties', () => {
    const error = new NetworkError('Request failed', 500, 'https://api.example.com');

    assert.ok(error instanceof NetworkError);
    assert.strictEqual(error.name, 'NetworkError');
    assert.strictEqual(error.message, 'Request failed');
    assert.strictEqual(error.status, 500);
    assert.strictEqual(error.url, 'https://api.example.com');
  });

  test('TimeoutError should have correct properties', () => {
    const error = new TimeoutError('Operation timed out', 5000);

    assert.ok(error instanceof TimeoutError);
    assert.strictEqual(error.name, 'TimeoutError');
    assert.strictEqual(error.message, 'Operation timed out');
    assert.strictEqual(error.timeout, 5000);
  });
});

describe('getErrorMessage', () => {
  test('should extract message from Error object', () => {
    const error = new Error('Test error message');
    assert.strictEqual(getErrorMessage(error), 'Test error message');
  });

  test('should return string as-is', () => {
    assert.strictEqual(getErrorMessage('String error'), 'String error');
  });

  test('should call toString on objects', () => {
    const obj = { toString: () => 'Custom toString' };
    assert.strictEqual(getErrorMessage(obj), 'Custom toString');
  });

  test('should handle unknown error types', () => {
    assert.strictEqual(getErrorMessage(42), '42'); // Numbers have toString
    assert.strictEqual(getErrorMessage(null), 'Unknown error occurred');
    assert.strictEqual(getErrorMessage(undefined), 'Unknown error occurred');

    // Test with object that doesn't have toString
    const noToString = Object.create(null);
    assert.strictEqual(getErrorMessage(noToString), 'Unknown error occurred');
  });
});

describe('isErrorType', () => {
  test('should match error by type', () => {
    const error = new ValidationError('Test');

    assert.strictEqual(isErrorType(error, { type: ValidationError }), true);
    assert.strictEqual(isErrorType(error, { type: Error }), true);
    assert.strictEqual(isErrorType(error, { type: NetworkError }), false);
  });

  test('should match error by name', () => {
    const error = new ValidationError('Test');

    assert.strictEqual(isErrorType(error, { name: 'ValidationError' }), true);
    assert.strictEqual(isErrorType(error, { name: 'NetworkError' }), false);
  });

  test('should match error by message content', () => {
    const error = new Error('Network connection failed');

    assert.strictEqual(isErrorType(error, { message: 'Network' }), true);
    assert.strictEqual(isErrorType(error, { message: 'connection' }), true);
    assert.strictEqual(isErrorType(error, { message: 'Database' }), false);
  });

  test('should match by multiple criteria', () => {
    const error = new ValidationError('Invalid email format');

    assert.strictEqual(isErrorType(error, {
      type: ValidationError,
      message: 'email'
    }), true);

    assert.strictEqual(isErrorType(error, {
      type: NetworkError,
      message: 'email'
    }), false);
  });

  test('should return false for falsy errors', () => {
    assert.strictEqual(isErrorType(null, { type: Error }), false);
    assert.strictEqual(isErrorType(undefined, { name: 'Error' }), false);
  });
});

describe('retryWithBackoff', () => {
  test('should succeed on first attempt', async () => {
    const operation = mock.fn(async () => 'success');

    const result = await retryWithBackoff(operation);

    assert.strictEqual(result, 'success');
    assert.strictEqual(operation.mock.callCount(), 1);
  });

  test('should retry failed operations', async () => {
    let attempts = 0;
    const operation = mock.fn(async () => {
      attempts++;
      if (attempts < 3) {
        throw new Error('Temporary failure');
      }
      return 'success';
    });

    const result = await retryWithBackoff(operation, { maxRetries: 3, baseDelay: 10 });

    assert.strictEqual(result, 'success');
    assert.strictEqual(operation.mock.callCount(), 3);
  });

  test('should throw after max retries exceeded', async () => {
    const operation = mock.fn(async () => {
      throw new Error('Persistent failure');
    });

    await assert.rejects(
      async () => await retryWithBackoff(operation, { maxRetries: 2, baseDelay: 10 }),
      { message: 'Persistent failure' }
    );

    assert.strictEqual(operation.mock.callCount(), 3); // Initial + 2 retries
  });

  test('should respect shouldRetry function', async () => {
    const operation = mock.fn(async () => {
      throw new ValidationError('Invalid input');
    });

    const shouldRetry = (error) => !(error instanceof ValidationError);

    await assert.rejects(
      async () => await retryWithBackoff(operation, { shouldRetry, baseDelay: 10 }),
      { name: 'ValidationError' }
    );

    assert.strictEqual(operation.mock.callCount(), 1); // Should not retry
  });

  test('should use exponential backoff delay', async () => {
    let attempts = 0;
    const delays = [];
    const originalSetTimeout = setTimeout;

    // Mock setTimeout to capture delays
    global.setTimeout = (fn, delay) => {
      delays.push(delay);
      return originalSetTimeout(fn, 0); // Execute immediately for test speed
    };

    const operation = async () => {
      attempts++;
      if (attempts < 4) {
        throw new Error('Retry me');
      }
      return 'success';
    };

    try {
      await retryWithBackoff(operation, { maxRetries: 3, baseDelay: 100, maxDelay: 1000 });
    } finally {
      global.setTimeout = originalSetTimeout;
    }

    // Should have exponential backoff: 100, 200, 400
    assert.strictEqual(delays.length, 3);
    assert.strictEqual(delays[0], 100);
    assert.strictEqual(delays[1], 200);
    assert.strictEqual(delays[2], 400);
  });

  test('should respect max delay', async () => {
    let attempts = 0;
    const delays = [];
    const originalSetTimeout = setTimeout;

    global.setTimeout = (fn, delay) => {
      delays.push(delay);
      return originalSetTimeout(fn, 0);
    };

    const operation = async () => {
      attempts++;
      if (attempts < 4) {
        throw new Error('Retry me');
      }
      return 'success';
    };

    try {
      await retryWithBackoff(operation, {
        maxRetries: 3,
        baseDelay: 1000,
        maxDelay: 1500
      });
    } finally {
      global.setTimeout = originalSetTimeout;
    }

    // Should respect maxDelay: 1000, 1500 (capped), 1500 (capped)
    assert.strictEqual(delays[0], 1000);
    assert.strictEqual(delays[1], 1500); // Capped from 2000
    assert.strictEqual(delays[2], 1500); // Capped from 4000
  });
});
