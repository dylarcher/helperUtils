// src/core/pluginManager.js
import { Emitter } from './helpers.js';

/**
 * Manages plugins and hooks for extending library functionality.
 */
export class PluginManager extends Emitter {
  constructor() {
    super();
    this.plugins = new Map();
    // Map<string (hookName), Set<Function (handler)>>
    this.hooks = new Map();
  }

  /**
   * Registers a plugin.
   * @param {string} name - Unique name for the plugin.
   * @param {object} plugin - The plugin object, which may contain a 'hooks' property.
   */
  register(name, plugin) {
    if (this.plugins.has(name)) {
        console.warn(`Plugin "${name}" is already registered. Overwriting.`);
    }

    this.plugins.set(name, plugin);

    // Register hooks defined by the plugin
    if (plugin.hooks && typeof plugin.hooks === 'object') {
      for (const [hookName, handler] of Object.entries(plugin.hooks)) {
        if (typeof handler === 'function') {
            // Bind the handler to the plugin instance for context ('this')
            this.addHook(hookName, handler.bind(plugin));
        }
      }
    }

    // Call plugin initialization method if it exists
    if (typeof plugin.initialize === 'function') {
        try {
            plugin.initialize(this);
        } catch (error) {
            console.error(`Error initializing plugin "${name}":`, error);
        }
    }

    this.emit('pluginRegistered', { name, plugin });
  }

  /**
   * Adds a handler function to a specific hook.
   */
  addHook(hookName, handler) {
    if (!this.hooks.has(hookName)) {
      this.hooks.set(hookName, new Set());
    }
    this.hooks.get(hookName).add(handler);
  }

  /**
   * Executes a hook asynchronously (Waterfall pattern).
   * Each handler receives the result of the previous handler and can modify it.
   * Supports async handlers.
   * @param {string} hookName - The name of the hook.
   * @param {any} context - The initial context/data passed to the first handler.
   * @returns {Promise<any>} The final context after all handlers have run.
   */
  async executeHook(hookName, context) {
    const handlers = this.hooks.get(hookName);
    if (!handlers) return context;

    let currentContext = context;
    for (const handler of handlers) {
        try {
            const result = await handler(currentContext);
            // Update context if the handler returned a new value (and it's not undefined)
            if (result !== undefined) {
                currentContext = result;
            }
        } catch (error) {
            console.error(`Error executing async hook "${hookName}":`, error);
            // Continue execution unless configured otherwise.
        }
    }
    return currentContext;
  }

  /**
   * Gets a registered plugin instance.
   */
  getPlugin(name) {
      return this.plugins.get(name);
  }
}
