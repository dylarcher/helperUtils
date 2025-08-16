import { Platform, features } from "../core/featureDetection.js";

/**
 * Adapters for Node.js specific functionalities, enabling cross-platform compatibility.
 */

/**
 * Creates a Node.js worker thread instance, adapting it to mimic the Web Worker API interface.
 * @param {string} scriptPath - Path to the worker script file (must be resolvable in Node.js).
 * @param {object} options - Worker options.
 * @returns {Promise<Worker | null>} A promise resolving to the adapted Node.js Worker instance, or null if unsupported.
 */
export const createNodeWorker = async (scriptPath, options = {}) => {
  if (!Platform.isNode) {
    return null;
  }

  if (!(await features.isWorkerThreadsSupported())) {
    console.warn(
      "Node.js worker_threads module is not available. Cannot create worker.",
    );
    return null;
  }

  try {
    const { Worker } = await import("worker_threads");

    const worker = new Worker(scriptPath, options);

    // Add browser-like properties to make it compatible with Web Worker API
    /** @type {((event: { data: any }) => void) | null} */
    /** @type {any} */ (worker).onmessage = null;
    /** @type {((error: any) => void) | null} */
    /** @type {any} */ (worker).onerror = null;

    worker.on("message", (message) => {
      if (/** @type {any} */ (worker).onmessage) {
        /** @type {any} */ (worker).onmessage({ data: message });
      }
    });

    worker.on("error", (error) => {
      if (/** @type {any} */ (worker).onerror) {
        /** @type {any} */ (worker).onerror(error);
      }
    });

    worker.on("exit", (code) => {
      if (code !== 0) {
        console.warn(`Node.js Worker exited with code ${code}`);
      }
    });

    return /** @type {any} */ (worker);
  } catch (error) {
    console.error("Failed to initialize Node.js worker thread:", error);
    return null;
  }
};
