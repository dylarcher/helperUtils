/**
 * @file SecurityKeyManager.test.js - Unit Tests for SecureKeyManager
 * @description Node.js unit tests using node:test and node:assert
 */

import assert from 'node:assert';
import { describe, test } from 'node:test';
import { SecureKeyManager } from './SecurityKeyManager.js';

describe('SecureKeyManager', () => {
  describe('constructor', () => {
    test('should create instance when crypto is supported', () => {
      
      const manager = new SecureKeyManager();
      assert.ok(manager instanceof SecureKeyManager);
    });

    test('should check crypto support during construction', () => {
      
      
      assert.doesNotThrow(() => {
        new SecureKeyManager();
      });
    });
  });

  describe('generateKeyFromPassword', () => {
    test('should generate key and salt from password', async () => {
      const manager = new SecureKeyManager();
      const password = 'test-password-123';

      const result = await manager.generateKeyFromPassword(password);

      assert.ok(result.key, 'should return key');
      assert.ok(result.salt, 'should return salt');
      assert.ok(result.salt instanceof Uint8Array, 'salt should be Uint8Array');
    });

    test('should generate different keys for same password', async () => {
      const manager = new SecureKeyManager();
      const password = 'test-password-123';

      const result1 = await manager.generateKeyFromPassword(password);
      const result2 = await manager.generateKeyFromPassword(password);

      
      assert.notEqual(
        Array.from(result1.salt).join(','),
        Array.from(result2.salt).join(','),
        'should generate different salts'
      );
    });

    test('should handle different password lengths', async () => {
      const manager = new SecureKeyManager();

      const short = await manager.generateKeyFromPassword('a');
      const medium = await manager.generateKeyFromPassword('medium-length-password');
      const long = await manager.generateKeyFromPassword('this-is-a-very-long-password-with-many-characters-123456789');

      assert.ok(short.key, 'should handle short password');
      assert.ok(medium.key, 'should handle medium password');
      assert.ok(long.key, 'should handle long password');
    });
  });

  describe('rotateKey', () => {
    test('should rotate key with valid reencryption handler', async () => {
      const manager = new SecureKeyManager();
      const oldPassword = 'old-password';
      const newPassword = 'new-password';

      
      const { key: oldKey } = await manager.generateKeyFromPassword(oldPassword);

      let reencryptionCalled = false;
      let receivedOldKey, receivedNewKey;

      const reencryptionHandler = async (oldKey, newKey) => {
        reencryptionCalled = true;
        receivedOldKey = oldKey;
        receivedNewKey = newKey;
        
        await new Promise(resolve => setTimeout(resolve, 10));
      };

      const result = await manager.rotateKey(oldKey, newPassword, reencryptionHandler);

      assert.ok(reencryptionCalled, 'reencryption handler should be called');
      assert.strictEqual(receivedOldKey, oldKey, 'should pass old key to handler');
      assert.ok(receivedNewKey, 'should pass new key to handler');
      assert.ok(result.key, 'should return new key');
      assert.ok(result.salt, 'should return new salt');
    });

    test('should throw error if reencryptionHandler is not a function', async () => {
      const manager = new SecureKeyManager();
      const { key: oldKey } = await manager.generateKeyFromPassword('old-password');

      await assert.rejects(
        manager.rotateKey(oldKey, 'new-password', null),
        /reencryptionHandler function is required/
      );

      await assert.rejects(
        manager.rotateKey(oldKey, 'new-password', 'not-a-function'),
        /reencryptionHandler function is required/
      );
    });

    test('should handle reencryption handler errors', async () => {
      const manager = new SecureKeyManager();
      const { key: oldKey } = await manager.generateKeyFromPassword('old-password');

      const failingHandler = async () => {
        throw new Error('Reencryption failed');
      };

      
      const originalError = console.error;
      let errorMessages = [];
      console.error = (...args) => {
        errorMessages.push(args.join(' '));
      };

      await assert.rejects(
        manager.rotateKey(oldKey, 'new-password', failingHandler),
        /Key rotation failed. Data integrity may be compromised/
      );

      console.error = originalError;

      assert.ok(
        errorMessages.some(msg => msg.includes('Key rotation failed during data re-encryption')),
        'should log error message'
      );
    });

    test('should log info messages during rotation', async () => {
      const manager = new SecureKeyManager();
      const { key: oldKey } = await manager.generateKeyFromPassword('old-password');

      
      const originalInfo = console.info;
      let infoMessages = [];
      console.info = (...args) => {
        infoMessages.push(args.join(' '));
      };

      const successHandler = async () => {
        
        await new Promise(resolve => setTimeout(resolve, 10));
      };

      await manager.rotateKey(oldKey, 'new-password', successHandler);

      console.info = originalInfo;

      assert.ok(
        infoMessages.some(msg => msg.includes('Starting data re-encryption')),
        'should log start message'
      );
      assert.ok(
        infoMessages.some(msg => msg.includes('Data re-encryption completed')),
        'should log completion message'
      );
    });

    test('should handle async reencryption handler', async () => {
      const manager = new SecureKeyManager();
      const { key: oldKey } = await manager.generateKeyFromPassword('old-password');

      let operationCompleted = false;

      const asyncHandler = async (oldKey, newKey) => {
        
        await new Promise(resolve => setTimeout(resolve, 50));
        operationCompleted = true;
      };

      const result = await manager.rotateKey(oldKey, 'new-password', asyncHandler);

      assert.ok(operationCompleted, 'async handler should complete');
      assert.ok(result.key, 'should return result after async operation');
    });

    test('should generate new key different from old key', async () => {
      const manager = new SecureKeyManager();
      const { key: oldKey, salt: oldSalt } = await manager.generateKeyFromPassword('old-password');

      const handler = async () => { }; 

      const result = await manager.rotateKey(oldKey, 'new-password', handler);

      
      assert.notStrictEqual(result.key, oldKey, 'new key should be different object');
      assert.notEqual(
        Array.from(result.salt).join(','),
        Array.from(oldSalt).join(','),
        'new salt should be different'
      );
    });
  });
});
