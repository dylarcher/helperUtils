import { AsyncQueue } from "../async/concurrency.js";
import { features, Platform } from "../core/featureDetection.js";
import { createNodeWorker } from "../platform/nodeAdapter.js";
import { Emitter } from "../utils/events.js";

const MessageType = {
  REGISTER_TASK: "REGISTER_TASK",
  START_JOB: "START_JOB",
  JOB_RESULT: "JOB_RESULT",
  JOB_PROGRESS: "JOB_PROGRESS",
  JOB_ERROR: "JOB_ERROR",
  ABORT_JOB: "ABORT_JOB",
  WORKER_READY: "WORKER_READY",
};

/**
 * @typedef {Object} WorkerServiceOptions
 * @property {number} [poolSize] - Number of workers to initialize
 * @property {string} [cspPolicyName] - Name for the Trusted Types policy (Security)
 */

/**
 * @typedef {Object} JobOptions
 * @property {number} [priority=0] - Job priority (higher numbers = higher priority)
 * @property {number} [chunkSize=100] - Number of iterations before yielding
 * @property {AbortSignal} [signal] - Signal to abort the job
 * @property {(progress: any) => void} [onProgress] - Progress callback
 */

/**
 * @typedef {Object} JobInfo
 * @property {string} jobId - Unique job identifier
 * @property {string} taskName - Name of the task
 * @property {any} context - Task context/parameters
 * @property {number} priority - Job priority
 * @property {number} chunkSize - Chunk size
 * @property {AbortSignal} [signal] - Abort signal
 * @property {(progress: any) => void} [onProgress] - Progress callback
 * @property {(result: any) => void} resolve - Promise resolve function
 * @property {(error: Error) => void} reject - Promise reject function
 * @property {Worker} [worker] - Assigned worker
 */

/**
 * Manages a pool of Web Workers (or Node.js worker threads), dtsributing generator-based tasks.
 * Implements secure task registration and CSP awareness.
 */
export class GeneratorWorkerService extends Emitter {
  /**
   * @param {string} workerScriptUrl - The URL (browser) or path (Node.js) of the worker script file
   * @param {WorkerServiceOptions} [options={}] - Configuration options
   */
  constructor(workerScriptUrl, options = {}) {
    super();
    this.baseWorkerScriptUrl = workerScriptUrl;
    this.poolSize =
      options.poolSize ||
      (typeof navigator !== "undefined" && navigator.hardwareConcurrency) ||
      4;
    this.cspPolicyName = options.cspPolicyName || "genx-worker-service";

    /** @type {Worker[]} */
    this.workers = [];
    this.idleWorkers = new AsyncQueue();
    this.activeJobs = new Map();
    /** @type {JobInfo[]} */
    this.jobQueue = [];
    this.registeredTasks = new Set();
    /** @type {any} */
    this.trustedTypesPolicy = null;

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
    if (
      features.isTrustedTypesSupported() &&
      /** @type {any} */ (window).trustedTypes
    ) {
      try {
        this.trustedTypesPolicy = /** @type {any} */ (
          window
        ).trustedTypes.createPolicy(this.cspPolicyName, {
          /**
           * @param {string} url - URL to validate
           * @returns {string} The trusted URL
           */
          createScriptURL: (url) => {
            if (url === this.baseWorkerScriptUrl) {
              return url;
            }
            throw new Error(
              `Untrusted URL attempted for worker script: ${url}`,
            );
          },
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
      worker = await createNodeWorker(this.baseWorkerScriptUrl);
    } else {
      let scriptUrl = this.baseWorkerScriptUrl;

      if (this.trustedTypesPolicy) {
        scriptUrl = this.trustedTypesPolicy.createScriptURL(scriptUrl);
      }

      try {
        worker = new Worker(scriptUrl, {
          type: "module",
          credentials: "same-origin",
        });
      } catch (error) {
        console.error("Failed to create browser worker:", error);
        return null;
      }
    }

    if (worker) {
      worker.onmessage = (event) =>
        this.handleWorkerMessage(worker, event.data);
      worker.onerror = (error) => this.handleWorkerError(worker, error);
      /** @type {any} */ (worker).isReady = false;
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
    this.workers = createdWorkers.filter((w) => w !== null);
  }

  /**
   * Handle messages from workers
   * @param {any} worker - The worker that sent the message
   * @param {any} message - The message data
   */
  handleWorkerMessage(worker, message) {
    const { type, payload, jobId } = message;

    const handlers = {
      [MessageType.WORKER_READY]: () => {
        worker.isReady = true;
        this.idleWorkers.enqueueValue(worker);
        this.processQueue();
        this.emit("workerReady", { worker });
      },
      [MessageType.JOB_RESULT]: () => {
        const job = this.activeJobs.get(jobId);
        if (job) {
          job.resolve(payload);
          this.cleanupJob(jobId, worker);
          this.emit("jobComplete", { jobId, result: payload });
        }
      },
      [MessageType.JOB_PROGRESS]: () => {
        const job = this.activeJobs.get(jobId);
        if (job) {
          job.onProgress?.(payload);
          this.emit("jobProgress", { jobId, progress: payload });
        }
      },
      [MessageType.JOB_ERROR]: () => {
        const job = this.activeJobs.get(jobId);
        if (job) {
          job.reject(new Error(payload.error));
          this.cleanupJob(jobId, worker);
          this.emit("jobError", { jobId, error: payload.error });
        }
      },
    };

    if (handlers[type]) {
      handlers[type]();
    }
  }

  /**
   * Clean up a completed or failed job
   * @param {string} jobId - The job ID
   * @param {any} worker - The worker that was running the job
   */
  cleanupJob(jobId, worker) {
    this.activeJobs.delete(jobId);

    if (worker && worker.isReady && !worker.isTerminating) {
      this.idleWorkers.enqueueValue(worker);
    }
    this.processQueue();
  }

  /**
   * Handle worker errors
   * @param {any} worker - The worker that errored
   * @param {any} error - The error that occurred
   */
  handleWorkerError(worker, error) {
    console.error("Worker encountered a critical error:", error);
    this.emit("workerError", { worker, error });
    this.replaceWorker(worker);
  }

  /**
   * Replace a failed worker with a new one
   * @param {any} worker - The worker to replace
   * @returns {Promise<void>}
   */
  async replaceWorker(worker) {
    worker.isTerminating = true;
    if (worker.terminate) worker.terminate();
    const index = this.workers.indexOf(worker);
    if (index > -1) {
      this.workers.splice(index, 1);
    }

    for (const [jobId, job] of this.activeJobs.entries()) {
      if (job.worker === worker) {
        this.activeJobs.delete(jobId);
        job.priority += 5;
        this.jobQueue.unshift(job);
        this.emit("jobRequeued", { jobId });
      }
    }

    const newWorker = await this.createWorker();
    if (newWorker) {
      this.workers.push(newWorker);

      this.registeredTasks.forEach((taskName) =>
        this.sendRegistration(newWorker, taskName),
      );
    }
    this.processQueue();
  }

  /**
   * Register a task that can be executed by workers
   * @param {string} taskName - Name of the task to register
   */
  registerTask(taskName) {
    if (!this.isSupported) return;

    if (this.registeredTasks.has(taskName)) {
      return;
    }

    this.registeredTasks.add(taskName);

    for (const worker of this.workers) {
      this.sendRegistration(worker, taskName);
    }
  }

  /**
   * Send task registration to a worker
   * @param {any} worker - The worker to send registration to
   * @param {string} taskName - Name of the task to register
   */
  sendRegistration(worker, taskName) {
    const message = {
      type: MessageType.REGISTER_TASK,
      payload: { taskName },
    };

    if (worker.postMessage) {
      worker.postMessage(message);
    }
  }

  /**
   * Submits a job to the service.
   * @param {string} taskName - Name of the task to execute
   * @param {any} context - Context/parameters for the task
   * @param {JobOptions} [options={}] - Job options
   * @returns {Promise<any>} Promise that resolves with the job result
   */
  submitJob(taskName, context, options = {}) {
    if (!this.isSupported) {
      return Promise.reject(new Error("Workers are not supported."));
    }

    if (!this.registeredTasks.has(taskName)) {
      return Promise.reject(
        new Error(
          `Task "${taskName}" is not registered. Use registerTask() first.`,
        ),
      );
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
      this.emit("jobSubmitted", { jobId, taskName, priority });
      this.processQueue();

      if (signal) {
        signal.addEventListener("abort", () => this.abortJob(jobId, "signal"), {
          once: true,
        });
      }
    });
  }

  async processQueue() {
    if (this.jobQueue.length === 0) return;

    this.jobQueue.sort((a, b) => b.priority - a.priority);

    try {
      const iterator = this.idleWorkers[Symbol.asyncIterator]();
      const { value: worker, done } = await iterator.next();

      if (done || !worker) return;

      if (this.jobQueue.length > 0) {
        const job = this.jobQueue.shift();

        if (!job) {
          this.idleWorkers.enqueueValue(worker);
          this.processQueue();
          return;
        }

        if (job.signal && job.signal.aborted) {
          job.reject(
            new DOMException("Job aborted while queued", "AbortError"),
          );
          this.idleWorkers.enqueueValue(worker);
          this.processQueue();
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

        worker.postMessage(message);
        this.emit("jobStarted", { jobId: job.jobId });
      } else {
        this.idleWorkers.enqueueValue(worker);
      }
    } catch (error) {
      console.error("Error processing worker queue:", error);
    }
  }

  /**
   * Abort a running or queued job
   * @param {string} jobId - The job ID to abort
   * @param {string} [reason='manual'] - Reason for aborting
   */
  abortJob(jobId, reason = "manual") {
    const job = this.activeJobs.get(jobId);
    if (job) {
      job.worker.postMessage({ type: MessageType.ABORT_JOB, jobId });
      this.emit("jobAborted", { jobId, reason, status: "running" });
    } else {
      const index = this.jobQueue.findIndex((j) => j.jobId === jobId);
      if (index > -1) {
        const [removedJob] = this.jobQueue.splice(index, 1);
        removedJob.reject(
          new DOMException(`Job aborted: ${reason}`, "AbortError"),
        );
        this.emit("jobAborted", { jobId, reason, status: "queued" });
      }
    }
  }
}

/**
 * @typedef {Object} AdaptiveWorkerOptions
 * @property {number} [initialSize] - Initial number of workers
 * @property {number} [maxWorkers] - Maximum number of workers
 * @property {number} [minWorkers] - Minimum number of workers
 * @property {number} [scaleThreshold] - Threshold for scaling up workers
 * @property {number} [scaleDownThreshold] - Threshold for scaling down workers
 * @property {number} [scaleInterval] - Interval for auto-scaling checks
 */

/**
 * (V6 Optimization) An extension of GeneratorWorkerService that dynamically scales the worker pool based on load.
 */
export class AdaptiveWorkerPool extends GeneratorWorkerService {
  /**
   * @param {string} workerScriptUrl - The worker script URL
   * @param {AdaptiveWorkerOptions} [options={}] - Configuration options
   */
  constructor(workerScriptUrl, options = {}) {
    const initialSize =
      options.initialSize ||
      (typeof navigator !== "undefined" && navigator.hardwareConcurrency) ||
      4;
    super(workerScriptUrl, { ...options, poolSize: initialSize });

    this.maxWorkers = options.maxWorkers || initialSize * 2;
    this.minWorkers =
      options.minWorkers || Math.max(1, Math.floor(initialSize / 2));
    this.scaleUpThreshold = options.scaleThreshold || 0.8;
    this.scaleDownThreshold = options.scaleDownThreshold || 0.3;
    this.scaleIntervalMs = options.scaleInterval || 5000;

    if (this.isSupported) {
      this.autoScaleInterval = setInterval(
        () => this.autoScale(),
        this.scaleIntervalMs,
      );
    }
  }

  autoScale() {
    if (!this.isSupported || this.workers.length === 0) return;

    const utilization = this.activeJobs.size / this.workers.length;

    if (
      utilization > this.scaleUpThreshold &&
      this.workers.length < this.maxWorkers
    ) {
      this.addWorker();
    } else if (
      utilization < this.scaleDownThreshold &&
      this.workers.length > this.minWorkers
    ) {
      this.removeIdleWorker();
    }

    this.emit("autoScaleMetrics", {
      utilization,
      workers: this.workers.length,
    });
  }

  async addWorker() {
    if (this.workers.length >= this.maxWorkers) return;

    const worker = await this.createWorker();
    if (worker) {
      this.workers.push(worker);

      this.registeredTasks.forEach((taskName) =>
        this.sendRegistration(worker, taskName),
      );
      this.emit("workerAdded", { worker });
    }
  }

  async removeIdleWorker() {
    if (this.workers.length <= this.minWorkers) return;

    try {
      const iterator = this.idleWorkers[Symbol.asyncIterator]();
      const timeout = new Promise((resolve) =>
        setTimeout(() => resolve({ timeout: true }), 100),
      );
      const result = await Promise.race([iterator.next(), timeout]);

      if (result.timeout || result.done) {
        return;
      }

      const worker = result.value;

      worker.isTerminating = true;
      if (worker.terminate) worker.terminate();
      if (/** @type {any} */ (worker).unref)
        /** @type {any} */ (worker).unref();

      const index = this.workers.indexOf(worker);
      if (index > -1) {
        this.workers.splice(index, 1);
      }
      this.emit("workerRemoved", { worker });
    } catch (error) {
      console.error("Error during worker removal:", error);
    }
  }

  shutdown() {
    clearInterval(this.autoScaleInterval);

    this.isSupported = false;
    this.idleWorkers.close();
    this.workers.forEach((worker) => {
      if (worker.terminate) worker.terminate();
      if (/** @type {any} */ (worker).unref)
        /** @type {any} */ (worker).unref();
    });
    this.activeJobs.forEach((job) =>
      job.reject(new Error("Worker service shut down.")),
    );
    this.activeJobs.clear();
    this.jobQueue = [];
    this.emit("shutdown");
  }
}

/**
 * The corresponding worker script logic (Conceptual).
 * This content should be placed in the file specified by workerScriptUrl (e.g., worker.js).
 */
export const WorkerScript = `







const TaskRegistry = {};

const MessageType = {
  REGISTER_TASK: 'REGISTER_TASK',
  START_JOB: 'START_JOB',
  JOB_RESULT: 'JOB_RESULT',
  JOB_PROGRESS: 'JOB_PROGRESS',
  JOB_ERROR: 'JOB_ERROR',
  ABORT_JOB: 'ABORT_JOB',
  WORKER_READY: 'WORKER_READY',
};


const ActiveJobs = new Map();


const environment = {
    postMessage: (msg) => {
        if (typeof self !== 'undefined' && typeof self.postMessage === 'function') {
            self.postMessage(msg);
        } else {

            try {
                const { parentPort } = require('worker_threads');
                if (parentPort) parentPort.postMessage(msg);
            } catch (e) {}
        }
    },
    onMessage: (handler) => {
        if (typeof self !== 'undefined' && typeof self.onmessage !== 'undefined') {
            self.onmessage = (event) => handler(event.data);
        } else {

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

        if (!TaskRegistry[payload.taskName]) {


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
/**

 * Start Job function

 * @param {*} jobId - Parameter jobId

 * @param {*} taskName - Parameter taskName

 * @param {*} context - Parameter context

 * @param {*} chunkSize - Parameter chunkSize

 * @returns {Promise} Promise that resolves when operation completes

 */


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


    while (!result.done) {

        if (jobState.aborted) {
            throw new Error('Job aborted by request.');
        }

        result = generator.next();

        if (!result.done) {

            environment.postMessage({
                type: MessageType.JOB_PROGRESS,
                jobId,
                payload: result.value,
            });
        }

        iterations++;


        if (iterations % chunkSize === 0) {
            await new Promise(resolve => setTimeout(resolve, 0));
        }
    }


    environment.postMessage({
      type: MessageType.JOB_RESULT,
      jobId,
      payload: result.value,
    });

  } catch (error) {

    environment.postMessage({
      type: MessageType.JOB_ERROR,
      jobId,
      payload: { error: error.message },
    });
  } finally {
      ActiveJobs.delete(jobId);
  }
}


environment.postMessage({ type: MessageType.WORKER_READY });
`;
