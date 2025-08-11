// src/i18n/i18n.js
import { LRUCache } from '../core/cache.js';
import { Emitter } from '../core/helpers.js';

/**
 * (V6 Feature) Manages internationalization (i18n) and localization.
 * Supports lazy-loading language files and caching translations.
 */
export class I18nService extends Emitter {
  /**
   * @param {object} options
   * @param {string} options.defaultLanguage - The fallback language.
   * @param {(lang: string) => Promise<object>} options.loader - Function to load language data.
   */
  constructor(options = {}) {
    super();
    this.defaultLanguage = options.defaultLanguage || 'en';
    this.loader = options.loader;

    if (!this.loader) {
        throw new Error("A loader function is required for I18nService.");
    }

    this.currentLanguage = this.defaultLanguage;
    // Stores loaded translation tables: Map<lang, translationsObject>
    this.translations = new Map();
    // Cache for frequently accessed, interpolated translations
    this.cache = new LRUCache(500);
  }

  /**
   * Loads a language file asynchronously using the provided loader.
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
      if (lang !== this.defaultLanguage && !this.translations.has(this.defaultLanguage)) {
        // Attempt to load default language as fallback if not already loaded
        await this.loadLanguage(this.defaultLanguage);
      }
    }
  }

  /**
   * Sets the current active language.
   */
  setLanguage(lang) {
    if (this.translations.has(lang) && this.currentLanguage !== lang) {
      this.currentLanguage = lang;
      this.cache.clear(); // Clear cache when language changes
      this.emit('languageChanged', lang);
    }
  }

  /**
   * Translates a key using the current language.
   * @param {string} key - The translation key (e.g., 'errors.notFound').
   * @param {object} interpolations - Values to substitute into the translation string.
   */
  translate(key, interpolations = {}) {
    // Use a stable key for caching (assuming interpolations are serializable)
    const cacheKey = `${key}:${JSON.stringify(interpolations)}`;
    const cachedValue = this.cache.get(cacheKey);

    if (cachedValue !== undefined) {
        return cachedValue;
    }

    let template = this.lookupKey(this.currentLanguage, key);

    // Fallback to default language if key not found in current language
    if (template === undefined && this.currentLanguage !== this.defaultLanguage) {
        template = this.lookupKey(this.defaultLanguage, key);
    }

    if (template === undefined) {
      return key; // Return the key itself if not found anywhere
    }

    const translatedValue = this.interpolate(template, interpolations);
    this.cache.set(cacheKey, translatedValue);
    return translatedValue;
  }

  /**
   * Helper to look up nested keys in the translation object.
   */
  lookupKey(lang, key) {
    const translations = this.translations.get(lang);
    if (!translations) return undefined;

    return key.split('.').reduce((obj, k) => (obj && obj[k] !== undefined) ? obj[k] : undefined, translations);
  }

  /**
   * Helper for string interpolation (e.g., "Hello {name}").
   */
  interpolate(template, values) {
    if (typeof template !== 'string') return template;

    return template.replace(/{([^{}]*)}/g, (match, key) => {
      const value = values[key.trim()];
      return value !== undefined ? value : match;
    });
  }
}
