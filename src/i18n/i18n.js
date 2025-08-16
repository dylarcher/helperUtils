import { LRUCache } from "../core/cache.js";
import { Emitter } from "../utils/events.js";

/**
 * (V6 Feature) Manages internationalization (i18n) and localization.
 * Supports lazy-loading language files and caching translations.
 */
export class I18nService extends Emitter {
  /**
   * @param {{ defaultLanguage?: string, loader?: (lang: string) => Promise<object> }} [options] - Configuration options.
   */
  constructor(
    options = { defaultLanguage: "en", loader: () => Promise.resolve({}) },
  ) {
    super();
    this.defaultLanguage = options.defaultLanguage || "en";
    this.loader = options.loader;

    if (!this.loader) {
      throw new Error("A loader function is required for I18nService.");
    }

    this.currentLanguage = this.defaultLanguage;

    this.translations = new Map();

    this.cache = new LRUCache(500);
  }

  /**
   * Loads a language file asynchronously using the provided loader.
   * @param {string} lang - The language code to load.
   * @returns {Promise<void>}
   */
  async loadLanguage(lang) {
    if (this.translations.has(lang)) {
      this.setLanguage(lang);
      return;
    }

    try {
      const data = await this.loader(lang);
      this.translations.set(lang, data);
      this.setLanguage(lang);
    } catch (error) {
      console.error(`Failed to load language "${lang}":`, error);
      if (
        lang !== this.defaultLanguage &&
        !this.translations.has(this.defaultLanguage)
      ) {
        await this.loadLanguage(this.defaultLanguage);
      }
    }
  }

  /**
   * Sets the current active language.
   * @param {string} lang - The language code to set as current.
   */
  setLanguage(lang) {
    if (this.translations.has(lang) && this.currentLanguage !== lang) {
      this.currentLanguage = lang;
      this.cache.clear();
      this.emit("languageChanged", lang);
    }
  }

  /**
   * Translates a key using the current language.
   * @param {string} key - The translation key (e.g., 'errors.notFound').
   * @param {object} interpolations - Values to substitute into the translation string.
   */
  translate(key, interpolations = {}) {
    const cacheKey = `${key}:${JSON.stringify(interpolations)}`;
    const cachedValue = this.cache.get(cacheKey);

    if (cachedValue !== undefined) {
      return cachedValue;
    }

    let template = this.lookupKey(this.currentLanguage, key);

    if (
      template === undefined &&
      this.currentLanguage !== this.defaultLanguage
    ) {
      template = this.lookupKey(this.defaultLanguage, key);
    }

    if (template === undefined) {
      return key;
    }

    const translatedValue = this.interpolate(template, interpolations);
    this.cache.set(cacheKey, translatedValue);
    return translatedValue;
  }

  /**
   * Helper to look up nested keys in the translation object.
   * @param {string} lang - The language code.
   * @param {string} key - The translation key to lookup.
   * @returns {any} The translation value or undefined.
   */
  lookupKey(lang, key) {
    const translations = this.translations.get(lang);
    if (!translations) return undefined;

    return key
      .split(".")
      .reduce(
        (/** @type {any} */ obj, /** @type {string} */ k) =>
          obj && obj[k] !== undefined ? obj[k] : undefined,
        translations,
      );
  }

  /**
   * Helper for string interpolation (e.g., "Hello {name}").
   * @param {any} template - The template string to interpolate.
   * @param {Record<string, any>} values - The values to interpolate into the template.
   * @returns {any} The interpolated string or the original template if not a string.
   */
  interpolate(template, values) {
    if (typeof template !== "string") return template;

    return template.replace(/{([^{}]*)}/g, (match, key) => {
      const value = values[key.trim()];
      return value !== undefined ? value : match;
    });
  }
}
