import { Emitter } from "../utils/events.js";

/**
 * Manages plugins and hooks for extending library functionality.
 */
export class PluginManager extends Emitter {
  constructor() {
    super();
    this.plugins = new Map();

    this.hooks = new Map();
  }

  /**
   * Registers a plugin.
   * @param {string} name - Unique name for the plugin.
   * @param {object & { hooks?: Record<string, Function>, initialize?: Function }} plugin - The plugin object, which may contain a 'hooks' property.
   */
  register(name, plugin) {
    if (this.plugins.has(name)) {
      console.warn(`Plugin "${name}" is already registered. Overwriting.`);
    }

    this.plugins.set(name, plugin);

    if (
      /** @type {any} */ (plugin).hooks &&
      typeof (/** @type {any} */ (plugin).hooks) === "object"
    ) {
      for (const [hookName, handler] of Object.entries(
        /** @type {any} */ (plugin).hooks,
      )) {
        if (typeof handler === "function") {
          this.addHook(hookName, handler.bind(plugin));
        }
      }
    }

    if (typeof (/** @type {any} */ (plugin).initialize) === "function") {
      try {
        /** @type {any} */ (plugin).initialize(this);
      } catch (error) {
        console.error(`Error initializing plugin "${name}":`, error);
      }
    }

    this.emit("pluginRegistered", { name, plugin });
  }

  /**
   * Adds a handler function to a specific hook.
   * @param {string} hookName - The name of the hook.
   * @param {Function} handler - The handler function.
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

        if (result !== undefined) {
          currentContext = result;
        }
      } catch (error) {
        console.error(`Error executing async hook "${hookName}":`, error);
      }
    }
    return currentContext;
  }

  /**
   * Gets a registered plugin instance.
   * @param {string} name - The name of the plugin.
   * @returns {object | undefined} The plugin instance if found.
   */
  getPlugin(name) {
    return this.plugins.get(name);
  }
}
