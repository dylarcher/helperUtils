/**
 * Centralized feature detection utility for progressive enhancement and graceful degradation.
 */

const isBrowser =
  typeof window !== "undefined" && typeof document !== "undefined";
const isNode =
  typeof process !== "undefined" &&
  process.versions != null &&
  process.versions.node != null;

const isWorkerContext =
  typeof self !== "undefined" &&
  typeof (/** @type {any} */ (globalThis).importScripts) === "function";

export const Platform = {
  isBrowser,
  isNode,
  isWorkerContext,
  getEnvironment: () => {
    if (isWorkerContext) return "worker";
    if (isBrowser) return "browser";
    if (isNode) return "node";
    return "unknown";
  },
};

export const features = {
  isWorkerSupported: () => typeof Worker !== "undefined",
  isIndexedDBSupported: () => isBrowser && "indexedDB" in window,

  isCryptoSupported: () => typeof crypto !== "undefined" && !!crypto.subtle,
  isMutationObserverSupported: () => typeof MutationObserver !== "undefined",
  isRAFSupported: () => typeof requestAnimationFrame !== "undefined",

  /**
   * Checks for Web Streams API support, including pipeThrough.
   */
  webStreams: () => {
    return (
      typeof ReadableStream !== "undefined" &&
      !!ReadableStream.prototype.pipeThrough
    );
  },

  /**
   * Checks for BroadcastChannel API support.
   */
  broadcastChannel: () => {
    return typeof BroadcastChannel !== "undefined";
  },

  /**
   * Checks for SharedArrayBuffer support. Requires cross-origin isolation (COOP/COEP headers).
   */
  sharedArrayBuffer: () => {
    return (
      typeof SharedArrayBuffer !== "undefined" &&
      typeof self !== "undefined" &&
      self.crossOriginIsolated
    );
  },

  /**
   * Checks for Trusted Types support (for CSP).
   */
  isTrustedTypesSupported: () => {
    return isBrowser && "trustedTypes" in window;
  },

  isWorkerThreadsSupported: async () => {
    if (!isNode) return false;
    try {
      await import("worker_threads");
      return true;
    } catch (e) {
      return false;
    }
  },
};

/**
 * Helper function to check support and optionally throw an error.
 * @param {keyof typeof features} featureName - The name of the feature.
 * @param {boolean} throwIfUnsupported - If true, throws an error when unsupported.
 * @returns {boolean | Promise<boolean>} True if supported.
 */
export function checkSupport(featureName, throwIfUnsupported = false) {
  const featureCheck = features[featureName];
  if (!featureCheck) {
    throw new Error(`Unknown feature check: "${featureName}".`);
  }

  const isSupported = featureCheck();

  if (isSupported instanceof Promise) {
    return isSupported.then((result) => {
      if (!result && throwIfUnsupported) {
        throw new Error(
          `Feature "${featureName}" is required but not supported in this environment.`,
        );
      }
      return result;
    });
  }

  if (!isSupported && throwIfUnsupported) {
    throw new Error(
      `Feature "${featureName}" is required but not supported in this environment.`,
    );
  }
  return isSupported;
}
