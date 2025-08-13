import { strict as assert } from 'assert';
import { describe, test } from 'node:test';
import { I18nService } from './i18n.js';

describe('I18nService', () => {
  const mockTranslations = {
    en: {
      hello: 'Hello',
      greeting: 'Hello {name}',
      nested: {
        key: 'Nested value',
        interpolated: 'Welcome {user} to {site}'
      },
      errors: {
        notFound: 'Not found',
        server: 'Server error'
      }
    },
    es: {
      hello: 'Hola',
      greeting: 'Hola {name}',
      nested: {
        key: 'Valor anidado',
        interpolated: 'Bienvenido {user} a {site}'
      }
    },
    fr: {
      hello: 'Bonjour',
      greeting: 'Bonjour {name}'
    }
  };

  const mockLoader = async (lang) => {
    if (mockTranslations[lang]) {
      return mockTranslations[lang];
    }
    throw new Error(`Language ${lang} not found`);
  };

  describe('constructor', () => {
    test('should create instance with default options', () => {
      const i18n = new I18nService({
        loader: mockLoader
      });

      assert.strictEqual(i18n.defaultLanguage, 'en');
      assert.strictEqual(i18n.currentLanguage, 'en');
      assert.strictEqual(i18n.loader, mockLoader);
      assert.ok(i18n.translations instanceof Map);
      assert.ok(i18n.cache);
    });

    test('should create instance with custom options', () => {
      const i18n = new I18nService({
        defaultLanguage: 'fr',
        loader: mockLoader
      });

      assert.strictEqual(i18n.defaultLanguage, 'fr');
      assert.strictEqual(i18n.currentLanguage, 'fr');
    });

    test('should throw error without loader', () => {
      assert.throws(() => {
        new I18nService();
      }, {
        message: 'A loader function is required for I18nService.'
      });
    });
  });

  describe('loadLanguage', () => {
    test('should load language successfully', async () => {
      const i18n = new I18nService({ loader: mockLoader });

      await i18n.loadLanguage('es');

      assert.ok(i18n.translations.has('es'));
      assert.strictEqual(i18n.currentLanguage, 'es');
      assert.deepStrictEqual(i18n.translations.get('es'), mockTranslations.es);
    });

    test('should not reload already loaded language', async () => {
      const i18n = new I18nService({ loader: mockLoader });

      await i18n.loadLanguage('fr');
      assert.strictEqual(i18n.currentLanguage, 'fr');

      // Should just set language, not reload
      await i18n.loadLanguage('fr');
      assert.strictEqual(i18n.currentLanguage, 'fr');
    });

    test('should handle loader errors and fallback to default', async () => {
      const i18n = new I18nService({ loader: mockLoader });

      await i18n.loadLanguage('invalid');

      // Should fallback to default language
      assert.ok(i18n.translations.has('en'));
      assert.strictEqual(i18n.currentLanguage, 'en');
    });

    test('should handle loader errors when default not loaded', async () => {
      const failingLoader = async (lang) => {
        if (lang === 'en') return mockTranslations.en;
        throw new Error(`Language ${lang} not found`);
      };

      const i18n = new I18nService({
        defaultLanguage: 'fr',
        loader: failingLoader
      });

      await i18n.loadLanguage('invalid');

      // Should not have loaded anything
      assert.ok(!i18n.translations.has('invalid'));
    });
  });

  describe('setLanguage', () => {
    test('should set language if translations are loaded', async () => {
      const i18n = new I18nService({ loader: mockLoader });
      const languageChanged = [];

      i18n.on('languageChanged', (lang) => {
        languageChanged.push(lang);
      });

      await i18n.loadLanguage('es');
      await i18n.loadLanguage('fr');

      i18n.setLanguage('es');

      assert.strictEqual(i18n.currentLanguage, 'es');
      assert.ok(languageChanged.includes('es'));
    });

    test('should not change language if not loaded', () => {
      const i18n = new I18nService({ loader: mockLoader });

      i18n.setLanguage('notloaded');

      assert.strictEqual(i18n.currentLanguage, 'en');
    });

    test('should not emit event if setting same language', async () => {
      const i18n = new I18nService({ loader: mockLoader });
      const languageChanged = [];

      i18n.on('languageChanged', (lang) => {
        languageChanged.push(lang);
      });

      await i18n.loadLanguage('es');
      i18n.setLanguage('es');
      i18n.setLanguage('es'); // Same language

      assert.strictEqual(languageChanged.length, 1);
    });

    test('should clear cache when language changes', async () => {
      const i18n = new I18nService({ loader: mockLoader });

      await i18n.loadLanguage('en');
      await i18n.loadLanguage('es');

      // Start with English
      i18n.setLanguage('en');

      // Cache a translation in English
      const englishHello = i18n.translate('hello');
      assert.strictEqual(englishHello, 'Hello');
      assert.ok(i18n.cache.has('hello:{}'));

      i18n.setLanguage('es');

      // Cache should be cleared
      assert.ok(!i18n.cache.has('hello:{}'));

      // New translation should be cached in Spanish
      const spanishHello = i18n.translate('hello');
      assert.strictEqual(spanishHello, 'Hola');
      assert.ok(i18n.cache.has('hello:{}'));
    });
  });

  describe('translate', () => {
    test('should translate simple key', async () => {
      const i18n = new I18nService({ loader: mockLoader });
      await i18n.loadLanguage('es');

      const result = i18n.translate('hello');

      assert.strictEqual(result, 'Hola');
    });

    test('should translate nested key', async () => {
      const i18n = new I18nService({ loader: mockLoader });
      await i18n.loadLanguage('en');

      const result = i18n.translate('nested.key');

      assert.strictEqual(result, 'Nested value');
    });

    test('should interpolate values', async () => {
      const i18n = new I18nService({ loader: mockLoader });
      await i18n.loadLanguage('en');

      const result = i18n.translate('greeting', { name: 'John' });

      assert.strictEqual(result, 'Hello John');
    });

    test('should interpolate multiple values', async () => {
      const i18n = new I18nService({ loader: mockLoader });
      await i18n.loadLanguage('en');

      const result = i18n.translate('nested.interpolated', { user: 'Alice', site: 'MyApp' });

      assert.strictEqual(result, 'Welcome Alice to MyApp');
    });

    test('should fallback to default language', async () => {
      const i18n = new I18nService({ loader: mockLoader });
      await i18n.loadLanguage('en');
      await i18n.loadLanguage('es');

      i18n.setLanguage('es');

      // Key exists only in English
      const result = i18n.translate('errors.notFound');

      assert.strictEqual(result, 'Not found');
    });

    test('should return key if translation not found', async () => {
      const i18n = new I18nService({ loader: mockLoader });
      await i18n.loadLanguage('en');

      const result = i18n.translate('nonexistent.key');

      assert.strictEqual(result, 'nonexistent.key');
    });

    test('should cache translations', async () => {
      const i18n = new I18nService({ loader: mockLoader });
      await i18n.loadLanguage('en');

      const result1 = i18n.translate('hello');
      const result2 = i18n.translate('hello');

      assert.strictEqual(result1, result2);
      assert.ok(i18n.cache.has('hello:{}'));
    });

    test('should cache translations with interpolations', async () => {
      const i18n = new I18nService({ loader: mockLoader });
      await i18n.loadLanguage('en');

      const result1 = i18n.translate('greeting', { name: 'John' });
      const result2 = i18n.translate('greeting', { name: 'John' });

      assert.strictEqual(result1, result2);
      assert.ok(i18n.cache.has('greeting:{"name":"John"}'));
    });
  });

  describe('lookupKey', () => {
    test('should lookup simple keys', async () => {
      const i18n = new I18nService({ loader: mockLoader });
      await i18n.loadLanguage('en');

      const result = i18n.lookupKey('en', 'hello');

      assert.strictEqual(result, 'Hello');
    });

    test('should lookup nested keys', async () => {
      const i18n = new I18nService({ loader: mockLoader });
      await i18n.loadLanguage('en');

      const result = i18n.lookupKey('en', 'nested.key');

      assert.strictEqual(result, 'Nested value');
    });

    test('should return undefined for missing language', () => {
      const i18n = new I18nService({ loader: mockLoader });

      const result = i18n.lookupKey('notloaded', 'hello');

      assert.strictEqual(result, undefined);
    });

    test('should return undefined for missing key', async () => {
      const i18n = new I18nService({ loader: mockLoader });
      await i18n.loadLanguage('en');

      const result = i18n.lookupKey('en', 'missing.key');

      assert.strictEqual(result, undefined);
    });
  });

  describe('interpolate', () => {
    test('should interpolate single placeholder', () => {
      const i18n = new I18nService({ loader: mockLoader });

      const result = i18n.interpolate('Hello {name}', { name: 'World' });

      assert.strictEqual(result, 'Hello World');
    });

    test('should interpolate multiple placeholders', () => {
      const i18n = new I18nService({ loader: mockLoader });

      const result = i18n.interpolate('{greeting} {name}!', { greeting: 'Hi', name: 'Alice' });

      assert.strictEqual(result, 'Hi Alice!');
    });

    test('should handle missing interpolation values', () => {
      const i18n = new I18nService({ loader: mockLoader });

      const result = i18n.interpolate('Hello {name} and {other}', { name: 'John' });

      assert.strictEqual(result, 'Hello John and {other}');
    });

    test('should handle non-string templates', () => {
      const i18n = new I18nService({ loader: mockLoader });

      const result = i18n.interpolate(42, { name: 'test' });

      assert.strictEqual(result, 42);
    });

    test('should handle whitespace in placeholders', () => {
      const i18n = new I18nService({ loader: mockLoader });

      const result = i18n.interpolate('Hello { name }', { name: 'Trimmed' });

      assert.strictEqual(result, 'Hello Trimmed');
    });
  });
});
