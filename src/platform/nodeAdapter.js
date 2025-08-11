// src/platform/nodeAdapter.js
import { Platform, features } from '../core/featureDetection.js';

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
    // Silently return null if not in Node.js.
    return null;
  }

  if (!(await features.isWorkerThreadsSupported())) {
    console.warn("Node.js worker_threads module is not available. Cannot create worker.");
    return null;
  }

  try {
    // Dynamically import the 'worker_threads' module
    const { Worker } = await import('worker_threads');

    const worker = new Worker(scriptPath, options);

    // Adapt Node.js event names to match Web Worker API (onmessage, onerror)
    // This allows GeneratorWorkerService to interact with it consistently.

    // Add properties expected by the service
    worker.onmessage = null;
    worker.onerror = null;

    // Add listeners to translate Node events to Web Worker style events
    worker.on('message', (message) => {
        if (worker.onmessage) {
            // Mimic the event structure { data: message }
            worker.onmessage({ data: message });
        }
    });

    worker.on('error', (error) => {
        if (worker.onerror) {
            worker.onerror(error);
        }
    });

    worker.on('exit', (code) => {
        if (code !== 0) {
            console.warn(`Node.js Worker exited with code ${code}`);
        }
    });

    return worker;

  } catch (error) {
    console.error("Failed to initialize Node.js worker thread:", error);
    return null;
  }
};
