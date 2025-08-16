import { Emitter } from "./events.js";

/**
 * Provides tools for measuring and recording performance metrics.
 */
export class PerformanceMonitor extends Emitter {
  constructor() {
    super();

    this.metrics = new Map();

    this.timer =
      typeof performance !== "undefined" &&
      typeof performance.now === "function"
        ? performance
        : Date;
  }

  /**
   * Starts a timer for a specific label.
   * @param {string} label - The metric label.
   * @returns {{ end: (status?: string) => number }} An object with an `end` function to stop the timer.
   */
  time(label) {
    const start = this.timer.now();
    return {
      end: (status = "success") => {
        const duration = this.timer.now() - start;
        this.recordMetric(label, duration, status);
        return duration;
      },
    };
  }

  /**
   * Measures the execution time of an asynchronous operation.
   * @template T
   * @param {string} label - The metric label.
   * @param {() => Promise<T>} operation - The operation to measure.
   * @returns {Promise<T>} The result of the operation.
   */
  async measure(label, operation) {
    const timer = this.time(label);
    try {
      const result = await operation();
      timer.end("success");
      return result;
    } catch (error) {
      timer.end("error");
      throw error;
    }
  }

  /**
   * Records a metric data point.
   * @param {string} label - The metric label.
   * @param {number} duration - The duration in milliseconds.
   * @param {string} [status] - The status of the operation.
   */
  recordMetric(label, duration, status = "default") {
    if (!this.metrics.has(label)) {
      this.metrics.set(label, {
        count: 0,
        totalDuration: 0,
        average: 0,
        min: Infinity,
        max: -Infinity,
      });
    }

    const metric = this.metrics.get(label);
    metric.count++;
    metric.totalDuration += duration;
    metric.average = metric.totalDuration / metric.count;

    if (duration < metric.min) metric.min = duration;
    if (duration > metric.max) metric.max = duration;

    this.emit("metricRecorded", { label, duration, status, metrics: metric });
  }

  /**
   * Generates a summary report of all recorded metrics.
   * @returns {Record<string, any>} The performance report.
   */
  report() {
    /** @type {Record<string, any>} */
    const report = {};
    for (const [label, metrics] of this.metrics.entries()) {
      report[label] = {
        count: metrics.count,
        averageDurationMs: metrics.average.toFixed(3),
        minDurationMs: metrics.min.toFixed(3),
        maxDurationMs: metrics.max.toFixed(3),
        totalDurationMs: metrics.totalDuration.toFixed(3),
      };
    }
    return report;
  }

  /**
   * Clears all recorded metrics.
   */
  clear() {
    this.metrics.clear();
  }
}

export const globalPerformanceMonitor = new PerformanceMonitor();
