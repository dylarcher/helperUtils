import { checkSupport } from "../core/featureDetection.js";
import * as CryptoUtils from "./cryptoUtils.js";

/**
 * (V6 Feature) Manages the lifecycle of cryptographic keys, focusing on key rotation.
 * This class helps coordinate the process of changing keys and re-encrypting data.
 */
export class SecureKeyManager {
  constructor() {
    checkSupport("isCryptoSupported", true);
  }

  /**
   * Generates a new key and salt from a user password.
   * @param {string} password - The password to derive the key from.
   * @returns {Promise<{key: CryptoKey, salt: Uint8Array}>} The derived key and salt.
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
    if (typeof reencryptionHandler !== "function") {
      throw new Error(
        "reencryptionHandler function is required for key rotation.",
      );
    }

    const { key: newKey, salt: newSalt } =
      await this.generateKeyFromPassword(newPassword);

    try {
      console.info("[SecureKeyManager] Starting data re-encryption...");

      await reencryptionHandler(oldKey, newKey);
      console.info("[SecureKeyManager] Data re-encryption completed.");
    } catch (error) {
      console.error(
        "[SecureKeyManager] Key rotation failed during data re-encryption:",
        error,
      );

      throw new Error(
        "Key rotation failed. Data integrity may be compromised.",
      );
    }

    return { key: newKey, salt: newSalt };
  }
}
