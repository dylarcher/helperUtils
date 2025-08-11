// src/services/SecureKeyManager.js
import { checkSupport } from '../core/featureDetection.js';
import * as CryptoUtils from './cryptoUtils.js';

/**
 * (V6 Feature) Manages the lifecycle of cryptographic keys, focusing on key rotation.
 * This class helps coordinate the process of changing keys and re-encrypting data.
 */
export class SecureKeyManager {
    constructor() {
        // Ensure crypto support is available before proceeding
        checkSupport('isCryptoSupported', true);
    }

    /**
     * Generates a new key and salt from a user password.
     */
    async generateKeyFromPassword(password) {
        const salt = CryptoUtils.generateSalt();
        const key = await CryptoUtils.deriveKey(password, salt);
        return { key, salt };
    }

    /**
     * Coordinates key rotation. Derives a new key and executes a handler to re-encrypt existing data.
     * @param {CryptoKey} oldKey - The current encryption key.
     * @param {string} newPassword - The new password to derive the new key from.
     * @param {(oldKey: CryptoKey, newKey: CryptoKey) => Promise<void>} reencryptionHandler
     *    A function provided by the data service (e.g., OfflineDBService) that handles the data transformation.
     * @returns {Promise<{key: CryptoKey, salt: Uint8Array}>} The new key and salt.
     */
    async rotateKey(oldKey, newPassword, reencryptionHandler) {
        if (typeof reencryptionHandler !== 'function') {
            throw new Error("reencryptionHandler function is required for key rotation.");
        }

        // 1. Derive the new key
        const { key: newKey, salt: newSalt } = await this.generateKeyFromPassword(newPassword);

        // 2. Execute the re-encryption process
        try {
            console.log("[SecureKeyManager] Starting data re-encryption...");
            // This handler is expected to iterate over the database, decrypt with oldKey,
            // encrypt with newKey, and save the results transactionally.
            await reencryptionHandler(oldKey, newKey);
            console.log("[SecureKeyManager] Data re-encryption completed.");
        } catch (error) {
            console.error("[SecureKeyManager] Key rotation failed during data re-encryption:", error);
            // If rotation fails midway, the database is in an inconsistent state.
            throw new Error("Key rotation failed. Data integrity may be compromised.");
        }

        // 3. Return the new key material
        return { key: newKey, salt: newSalt };
    }
}
