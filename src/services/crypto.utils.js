// src/services/cryptoUtils.js
import { BrowserSupport } from '../helpers.js';

const ALGORITHM = 'AES-GCM';
const IV_LENGTH = 12; // 96 bits, recommended for GCM
const PBKDF2_ITERATIONS = 100000; // Recommended minimum for security

/**
 * Checks if Web Crypto API is available and throws if not (Graceful Degradation - v5).
 */
function checkSupport() {
  if (!BrowserSupport.isCryptoSupported()) {
    throw new Error("Web Crypto API (SubtleCrypto) is not supported in this environment. Encryption features are disabled.");
  }
}

/**
 * Derives a cryptographic key from a password using PBKDF2.
 * @param {string} password
 * @param {Uint8Array} salt
 * @returns {Promise<CryptoKey>} The derived key.
 */
export async function deriveKey(password, salt) {
  checkSupport();
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: ALGORITHM, length: 256 },
    false, // Set to false for better security (non-extractable)
    ['encrypt', 'decrypt']
  );
}

/**
 * Generates a new random salt.
 * @returns {Uint8Array}
 */
export function generateSalt() {
  checkSupport();
  return crypto.getRandomValues(new Uint8Array(16));
}

/**
 * Encrypts data using AES-GCM.
 * @param {CryptoKey} key
 * @param {object | string} data - The data to encrypt (will be JSON stringified).
 * @returns {Promise<{iv: Uint8Array, ciphertext: ArrayBuffer}>} The IV and ciphertext.
 */
export async function encryptData(key, data) {
  checkSupport();
  const encoder = new TextEncoder();
  const encodedData = encoder.encode(JSON.stringify(data));
  // Generate a unique IV for every encryption operation
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

  const ciphertext = await crypto.subtle.encrypt(
    {
      name: ALGORITHM,
      iv: iv,
    },
    key,
    encodedData
  );

  return { iv, ciphertext };
}

/**
 * Decrypts data using AES-GCM.
 * @param {CryptoKey} key
 * @param {Uint8Array} iv
 * @param {ArrayBuffer} ciphertext
 * @returns {Promise<object | string>} The decrypted data.
 */
export async function decryptData(key, iv, ciphertext) {
  checkSupport();
  try {
    const decrypted = await crypto.subtle.decrypt(
      {
        name: ALGORITHM,
        iv: iv,
      },
      key,
      ciphertext
    );

    const decoder = new TextDecoder();
    const plaintext = decoder.decode(decrypted);
    return JSON.parse(plaintext);
  } catch (e) {
    // Catching decryption errors (e.g., authentication tag mismatch)
    console.error("Decryption failed (likely incorrect key or corrupted data):", e);
    throw new Error("Decryption failed.");
  }
}

// Helpers for converting buffers to/from Base64 for easier storage if IndexedDB doesn't support raw buffers well in all environments.

export function bufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

export function base64ToBuffer(base64) {
  const binaryString = window.atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}
