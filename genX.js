// index.js - GenX Library Entry Point (v6)

// --- Core Utilities ---
export { LRUCache } from './src/core/cache.js';
export { checkSupport, features, Platform } from './src/core/featureDetection.js';
export * from './src/core/helpers.js';
export { PluginManager } from './src/core/pluginManager.js';

// Synchronous Iteration Tools
export * as IteratorTools from './src/core/iteratorTools.js';

// --- Asynchronous Operations ---
export * as AsyncTools from './src/async/asyncTools.js';
export * from './src/async/concurrency.js';
export * from './src/async/csp.js';

// --- State Management & Forms ---
export { createForm, FormManager } from './src/forms/forms.js';
export * as StateManagement from './src/state/state.js';

// --- Reactive Programming ---
export * from './src/reactive/observable.js';

// --- Data Processing ---
export * from './src/data/tokenizer.js';
export * from './src/data/tokenMapper.js';

// --- DOM/Browser Utilities ---
export * as DOMUtils from './src/dom/dom.js';
export { I18nService } from './src/i18n/i18n.js';

// --- Resilience Patterns ---
export { CircuitBreaker } from './src/resilience/circuitBreaker.js';

// --- Utilities & Cross-Cutting Concerns ---
export * from './src/utils/performanceMonitor.js';

// --- Platform Adapters ---
export * from './src/platform/nodeAdapter.js';

// --- Advanced Services ---
export * as CryptoUtils from './src/services/cryptoUtils.js';
export { AdaptiveWorkerPool, GeneratorWorkerService, WorkerScript } from './src/services/GeneratorWorkerService.js';
export { OfflineDBService } from './src/services/offlineDBService.js';
export { SecureKeyManager } from './src/services/SecureKeyManager.js';

// Sync Strategies and Resolvers
export * as ConflictResolvers from './src/services/sync/resolvers.js';
export * from './src/services/sync/strategies.js';

