// src/services/GeneratorWorkerService.js
import { AsyncQueue } from '../async/concurrency.js';
import { features, Platform } from '../core/featureDetection.js';
import { Emitter } from '../core/helpers.js';
import { createNodeWorker } from '../platform/nodeAdapter.js';

// Define standard message types
const MessageType = {
  REGISTER_TASK: 'REGISTER_TASK',
  START_JOB: 'START_JOB',
  JOB_RESULT: 'JOB_RESULT',
  JOB_PROGRESS: 'JOB_PROGRESS',
  JOB_ERROR: 'JOB_ERROR',
  ABORT_JOB: 'ABORT_JOB',
  WORKER_READY: 'WORKER_READY',
};

/**
 * Manages a pool of Web Workers (or Node.js worker threads), distributing generator-based tasks.
 * Implements secure task registration and CSP awareness.
 */
export class GeneratorWorkerService extends Emitter {
  /**
   * @param {string} workerScriptUrl - The URL (browser) or path (Node.js) of the worker script file.
   * @param {object} options - Configuration options.
   * @param {number} options.poolSize - Number of workers to initialize.
   * @param {string} options.cspPolicyName - Name for the Trusted Types policy (Security).
   */
  constructor(workerScriptUrl, options = {}) {
    super();
    this.baseWorkerScriptUrl = workerScriptUrl;
    this.poolSize = options.poolSize || (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4;
    this.cspPolicyName = options.cspPolicyName || 'genx-worker-service';

    this.workers = [];
    this.idleWorkers = new AsyncQueue();
    this.activeJobs = new Map();
    this.jobQueue = [];
    this.registeredTasks = new Set();
    this.trustedTypesPolicy = null;

    // Check if either Web Workers or Node.js environment is available
    this.isSupported = features.isWorkerSupported() || Platform.isNode;

    if (!this.isSupported) {
      console.error("Workers are not supported in this environment.");
      return;
    }

    this.initCSP();
    this.initWorkers();
  }

  /**
   * (V6 Security) Initializes Content Security Policy (CSP) Trusted Types integration.
   */
  initCSP() {
    if (features.isTrustedTypesSupported() && window.trustedTypes) {
      try {
        this.trustedTypesPolicy = window.trustedTypes.createPolicy(this.cspPolicyName, {
          createScriptURL: (url) => {
            // Basic validation: ensure the URL matches the initialized script URL.
            // In a real application, this validation should be more robust (e.g., origin check).
            if (url === this.baseWorkerScriptUrl) {
              return url;
            }
            throw new Error(`Untrusted URL attempted for worker script: ${url}`);
          }
        });
      } catch (error) {
        console.warn("Failed to create Trusted Types policy:", error);
      }
    }
  }

  /**
   * (V6 Architecture) Creates a worker instance (Browser or Node.js), applying CSP policy if available.
   */
  async createWorker() {
    let worker;

    if (Platform.isNode) {
      // Use Node.js adapter
      worker = await createNodeWorker(this.baseWorkerScriptUrl);
    } else {
      // Use Browser Web Worker
      let scriptUrl = this.baseWorkerScriptUrl;

      if (this.trustedTypesPolicy) {
        scriptUrl = this.trustedTypesPolicy.createScriptURL(scriptUrl);
      }

      try {
        // Specify type: 'module' for ES Modules support
        worker = new Worker(scriptUrl, {
          type: 'module',
          credentials: 'same-origin',
        });
      } catch (error) {
        console.error("Failed to create browser worker:", error);
        return null;
      }
    }

    if (worker) {
        worker.onmessage = (event) => this.handleWorkerMessage(worker, event.data);
        worker.onerror = (error) => this.handleWorkerError(worker, error);
      worker.isReady = false; // Will be set true upon WORKER_READY message
      return worker;
    }
    return null;
  }

  async initWorkers() {
    if (!this.isSupported) return;

    const workerPromises = [];
    for (let i = 0; i < this.poolSize; i++) {
      workerPromises.push(this.createWorker());
    }

    const createdWorkers = await Promise.all(workerPromises);
    this.workers = createdWorkers.filter(w => w !== null);
  }

  handleWorkerMessage(worker, message) {
    const { type, payload, jobId } = message;

    // Use object dispatch
    const handlers = {
      [MessageType.WORKER_READY]: () => {
        worker.isReady = true;
        this.idleWorkers.enqueueValue(worker);
        this.processQueue();
        this.emit('workerReady', { worker });
      },
      [MessageType.JOB_RESULT]: () => {
        const job = this.activeJobs.get(jobId);
        if (job) {
          job.resolve(payload);
          this.cleanupJob(jobId, worker);
          this.emit('jobComplete', { jobId, result: payload });
        }
      },
      [MessageType.JOB_PROGRESS]: () => {
        const job = this.activeJobs.get(jobId);
        if (job) {
            job.onProgress?.(payload);
          this.emit('jobProgress', { jobId, progress: payload });
        }
      },
      [MessageType.JOB_ERROR]: () => {
        const job = this.activeJobs.get(jobId);
        if (job) {
          job.reject(new Error(payload.error));
          this.cleanupJob(jobId, worker);
          this.emit('jobError', { jobId, error: payload.error });
        }
      },
    };

    if (handlers[type]) {
      handlers[type]();
    }
  }

  cleanupJob(jobId, worker) {
    this.activeJobs.delete(jobId);
    // Return worker to the idle pool if it's still healthy and ready
    if (worker && worker.isReady && !worker.isTerminating) {
      this.idleWorkers.enqueueValue(worker);
    }
    this.processQueue();
  }

  handleWorkerError(worker, error) {
    console.error("Worker encountered a critical error:", error);
    this.emit('workerError', { worker, error });
    this.replaceWorker(worker);
  }

  async replaceWorker(worker) {
    // Mark worker for termination
    worker.isTerminating = true;
    if (worker.terminate) worker.terminate();
    const index = this.workers.indexOf(worker);
    if (index > -1) {
      this.workers.splice(index, 1);
    }

    // Re-queue jobs assigned to the failed worker
    for (const [jobId, job] of this.activeJobs.entries()) {
      if (job.worker === worker) {
        this.activeJobs.delete(jobId);
        job.priority += 5; // Boost priority slightly
        this.jobQueue.unshift(job);
        this.emit('jobRequeued', { jobId });
      }
    }

    // Create a replacement worker
    const newWorker = await this.createWorker();
    if (newWorker) {
      this.workers.push(newWorker);
      // Re-register tasks on the new worker
      this.registeredTasks.forEach(taskName => this.sendRegistration(newWorker, taskName));
    }
    this.processQueue();
  }

  registerTask(taskName) {
    if (!this.isSupported) return;

    if (this.registeredTasks.has(taskName)) {
      return;
    }

    this.registeredTasks.add(taskName);

    // Send registration message to all workers
    for (const worker of this.workers) {
      this.sendRegistration(worker, taskName);
    }
  }

  sendRegistration(worker, taskName) {
    const message = {
      type: MessageType.REGISTER_TASK,
      payload: { taskName },
    };
    // Check if worker is ready before sending (important for Node.js adapter)
    if (worker.postMessage) {
      worker.postMessage(message);
    }
  }

  /**
   * Submits a job to the service.
   */
  submitJob(taskName, context, options = {}) {
    if (!this.isSupported) {
      return Promise.reject(new Error("Workers are not supported."));
    }

    // Security check (v5)
    if (!this.registeredTasks.has(taskName)) {
      return Promise.reject(new Error(`Task "${taskName}" is not registered. Use registerTask() first.`));
    }

    const jobId = `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const { priority = 0, chunkSize = 100, signal, onProgress } = options;

    return new Promise((resolve, reject) => {
      const job = {
        jobId,
        taskName,
        context,
        priority,
        chunkSize,
        signal,
        onProgress,
        resolve,
        reject,
      };

      this.jobQueue.push(job);
      this.emit('jobSubmitted', { jobId, taskName, priority });
      this.processQueue();

      if (signal) {
        signal.addEventListener('abort', () => this.abortJob(jobId, 'signal'), { once: true });
      }
    });
  }

  async processQueue() {
    if (this.jobQueue.length === 0) return;

    // Sort the queue by priority (descending)
    this.jobQueue.sort((a, b) => b.priority - a.priority);

    // Wait for an available worker using the AsyncQueue iterator.
    try {
      const iterator = this.idleWorkers[Symbol.asyncIterator]();
      const { value: worker, done } = await iterator.next();

      if (done || !worker) return;

      // Check if jobs still exist after waiting
      if (this.jobQueue.length > 0) {
        const job = this.jobQueue.shift();

        // Check if the job was aborted while queued
        if (job.signal && job.signal.aborted) {
          job.reject(new DOMException('Job aborted while queued', 'AbortError'));
          this.idleWorkers.enqueueValue(worker); // Return worker immediately
          this.processQueue(); // Check next job
          return;
        }

        this.activeJobs.set(job.jobId, { ...job, worker });

        const message = {
          type: MessageType.START_JOB,
          jobId: job.jobId,
          payload: {
            taskName: job.taskName,
            context: job.context,
            chunkSize: job.chunkSize,
          },
        };

        // Start the job on the worker
        worker.postMessage(message);
        this.emit('jobStarted', { jobId: job.jobId });
      } else {
        // No jobs left, return the worker
        this.idleWorkers.enqueueValue(worker);
      }
    } catch (error) {
      console.error("Error processing worker queue:", error);
    }
  }

  abortJob(jobId, reason = 'manual') {
    const job = this.activeJobs.get(jobId);
    if (job) {
      // Job is running, send abort signal to the assigned worker
      job.worker.postMessage({ type: MessageType.ABORT_JOB, jobId });
      this.emit('jobAborted', { jobId, reason, status: 'running' });

    } else {
      // Job is queued, remove it from the queue
      const index = this.jobQueue.findIndex(j => j.jobId === jobId);
      if (index > -1) {
        const [removedJob] = this.jobQueue.splice(index, 1);
        removedJob.reject(new DOMException(`Job aborted: ${reason}`, 'AbortError'));
        this.emit('jobAborted', { jobId, reason, status: 'queued' });
      }
    }
  }
}

/**
 * (V6 Optimization) An extension of GeneratorWorkerService that dynamically scales the worker pool based on load.
 */
export class AdaptiveWorkerPool extends GeneratorWorkerService {
  constructor(workerScriptUrl, options = {}) {
    const initialSize = options.initialSize || (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4;
    super(workerScriptUrl, { ...options, poolSize: initialSize });

    this.maxWorkers = options.maxWorkers || initialSize * 2;
    this.minWorkers = options.minWorkers || Math.max(1, Math.floor(initialSize / 2));
    this.scaleUpThreshold = options.scaleThreshold || 0.8; // Scale up if utilization > 80%
    this.scaleDownThreshold = options.scaleDownThreshold || 0.3; // Scale down if utilization < 30%
    this.scaleIntervalMs = options.scaleInterval || 5000; // Check every 5 seconds

    if (this.isSupported) {
      this.autoScaleInterval = setInterval(() => this.autoScale(), this.scaleIntervalMs);
    }
  }

  autoScale() {
    if (!this.isSupported || this.workers.length === 0) return;

    const utilization = this.activeJobs.size / this.workers.length;

    if (utilization > this.scaleUpThreshold && this.workers.length < this.maxWorkers) {
      this.addWorker();
    } else if (utilization < this.scaleDownThreshold && this.workers.length > this.minWorkers) {
      this.removeIdleWorker();
    }

    this.emit('autoScaleMetrics', { utilization, workers: this.workers.length });
  }

  async addWorker() {
    if (this.workers.length >= this.maxWorkers) return;

    const worker = await this.createWorker();
    if (worker) {
      this.workers.push(worker);
      // Register tasks on the new worker
      this.registeredTasks.forEach(taskName => this.sendRegistration(worker, taskName));
      this.emit('workerAdded', { worker });
    }
  }

  async removeIdleWorker() {
    if (this.workers.length <= this.minWorkers) return;

    // Try to get an idle worker from the queue. Wait briefly (100ms) to see if one is available.
    try {
      const iterator = this.idleWorkers[Symbol.asyncIterator]();
      const timeout = new Promise(resolve => setTimeout(() => resolve({ timeout: true }), 100));
      const result = await Promise.race([iterator.next(), timeout]);

      if (result.timeout || result.done) {
        // No idle worker available quickly enough
        return;
      }

      const worker = result.value;

      // Mark the worker for termination so it doesn't get reused by cleanupJob
      worker.isTerminating = true;
      if (worker.terminate) worker.terminate(); // Browser
      if (worker.unref) worker.unref(); // Node.js optimization

      const index = this.workers.indexOf(worker);
      if (index > -1) {
        this.workers.splice(index, 1);
      }
      this.emit('workerRemoved', { worker });

    } catch (error) {
      console.error("Error during worker removal:", error);
    }
  }

  shutdown() {
    clearInterval(this.autoScaleInterval);
    // Terminate all workers and close the queue
    this.isSupported = false;
    this.idleWorkers.close();
    this.workers.forEach(worker => {
      if (worker.terminate) worker.terminate();
      if (worker.unref) worker.unref();
    });
    this.activeJobs.forEach(job => job.reject(new Error("Worker service shut down.")));
    this.activeJobs.clear();
    this.jobQueue = [];
    this.emit('shutdown');
  }
}


/**
 * The corresponding worker script logic (Conceptual).
 * This content should be placed in the file specified by workerScriptUrl (e.g., worker.js).
 */
export const WorkerScript = `
// worker.js (Conceptual - ES Module/Node.js compatible)

// Import the tasks this worker can perform.
// Security: The worker only has access to explicitly imported modules.
// Replace './tasks.js' with the actual path to the task definitions file.
// Example: import * as TaskRegistry from './tasks.js';

const TaskRegistry = {}; // Placeholder if not using module imports for tasks

const MessageType = {
  REGISTER_TASK: 'REGISTER_TASK',
  START_JOB: 'START_JOB',
  JOB_RESULT: 'JOB_RESULT',
  JOB_PROGRESS: 'JOB_PROGRESS',
  JOB_ERROR: 'JOB_ERROR',
  ABORT_JOB: 'ABORT_JOB',
  WORKER_READY: 'WORKER_READY',
};

// Map<JobId, { generator: Generator, aborted: boolean }>
const ActiveJobs = new Map();

// --- Platform Abstraction (Browser vs Node.js) ---
const environment = {
    postMessage: (msg) => {
        if (typeof self !== 'undefined' && typeof self.postMessage === 'function') {
            self.postMessage(msg); // Browser/Web Worker
        } else {
            // Node.js worker_threads adaptation
            try {
                const { parentPort } = require('worker_threads');
                if (parentPort) parentPort.postMessage(msg);
            } catch (e) {}
        }
    },
    onMessage: (handler) => {
        if (typeof self !== 'undefined' && typeof self.onmessage !== 'undefined') {
            self.onmessage = (event) => handler(event.data); // Browser
        } else {
             // Node.js worker_threads adaptation
             try {
                const { parentPort } = require('worker_threads');
                if (parentPort) parentPort.on('message', handler);
            } catch (e) {}
        }
    }
};


environment.onMessage((message) => {
  const { type, payload, jobId } = message;

  const handlers = {
      [MessageType.REGISTER_TASK]: () => {
        // Confirm if the task exists in the imported registry.
        if (!TaskRegistry[payload.taskName]) {
            // Optionally allow registration if tasks are dynamically loaded, but safer to deny if not found.
            // environment.postMessage({ type: MessageType.JOB_ERROR, payload: { error: \`Task "\${payload.taskName}" not found in worker registry.\` }});
        }
      },
      [MessageType.START_JOB]: () => startJob(jobId, payload.taskName, payload.context, payload.chunkSize),
      [MessageType.ABORT_JOB]: () => {
        const job = ActiveJobs.get(jobId);
        if (job) {
            job.aborted = true;
        }
      }
  };

  if (handlers[type]) {
      handlers[type]();
  }
});

async function startJob(jobId, taskName, context, chunkSize) {
  try {
    const taskGeneratorFn = TaskRegistry[taskName];
    if (!taskGeneratorFn) {
        throw new Error(\`Task "\${taskName}" not found or not registered in worker.\`);
    }

    const generator = taskGeneratorFn(context);
    const jobState = { generator, aborted: false };
    ActiveJobs.set(jobId, jobState);

    let result = { done: false };
    let iterations = 0;

    // Execute the generator loop
    while (!result.done) {
        // Check for abort signal (Cooperative multitasking)
        if (jobState.aborted) {
            throw new Error('Job aborted by request.');
        }

        result = generator.next();

        if (!result.done) {
            // Progress update
            environment.postMessage({
                type: MessageType.JOB_PROGRESS,
                jobId,
                payload: result.value,
            });
        }

        iterations++;

        // Chunking: Pause execution briefly (yield back to the event loop)
        if (iterations % chunkSize === 0) {
            await new Promise(resolve => setTimeout(resolve, 0));
        }
    }

    // Job completed successfully
    environment.postMessage({
      type: MessageType.JOB_RESULT,
      jobId,
      payload: result.value,
    });

  } catch (error) {
    // Job failed or was aborted
    environment.postMessage({
      type: MessageType.JOB_ERROR,
      jobId,
      payload: { error: error.message },
    });
  } finally {
      ActiveJobs.delete(jobId);
  }
}

// Signal readiness to the main thread.
environment.postMessage({ type: MessageType.WORKER_READY });
`;
