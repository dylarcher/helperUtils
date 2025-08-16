import { describe, expect, test, vi } from "vitest";
import { I18nService } from "./i18n.js";
import * as i18nIndex from "./index.js";

describe("Internationalization (i18n)", () => {
  test("I18nService initializes with a default language", () => {
    const loader = vi.fn();
    const i18n = new I18nService({
      defaultLanguage: "en",
      loader,
    });

    expect(i18n.defaultLanguage).toBe("en");
    expect(i18n.currentLanguage).toBe("en");
  });

  test("loadLanguage loads and sets a new language", async () => {
    const mockTranslations = { hello: "Hola" };
    const loader = vi.fn().mockResolvedValue(mockTranslations);
    const i18n = new I18nService({
      defaultLanguage: "en",
      loader,
    });

    await i18n.loadLanguage("es");

    expect(loader).toHaveBeenCalledWith("es");
    expect(i18n.currentLanguage).toBe("es");
    expect(i18n.translations.get("es")).toEqual(mockTranslations);
  });

  test("translate returns the correct translation", async () => {
    const mockTranslations = { hello: "Hola", greeting: "Hello {name}" };
    const loader = vi.fn().mockResolvedValue(mockTranslations);
    const i18n = new I18nService({
      defaultLanguage: "en",
      loader,
    });

    await i18n.loadLanguage("es");

    expect(i18n.translate("hello")).toBe("Hola");
    expect(i18n.translate("greeting", { name: "John" })).toBe("Hello John");
  });

  test("translate falls back to default language if key is missing", async () => {
    const defaultTranslations = { hello: "Hello" };
    const spanishTranslations = { goodbye: "Adiós" };

    const loader = vi
      .fn()
      .mockResolvedValueOnce(defaultTranslations)
      .mockResolvedValueOnce(spanishTranslations);

    const i18n = new I18nService({
      defaultLanguage: "en",
      loader,
    });

    await i18n.loadLanguage("en");
    await i18n.loadLanguage("es");

    expect(i18n.translate("hello")).toBe("Hello");
  });

  test("translate returns the key if no translation is found", async () => {
    const loader = vi.fn().mockResolvedValue({});
    const i18n = new I18nService({
      defaultLanguage: "en",
      loader,
    });

    await i18n.loadLanguage("en");

    expect(i18n.translate("nonexistent.key")).toBe("nonexistent.key");
  });

  test("setLanguage changes the current language and clears cache", async () => {
    const mockTranslations = { hello: "Hola" };
    const loader = vi.fn().mockResolvedValue(mockTranslations);
    const i18n = new I18nService({
      defaultLanguage: "en",
      loader,
    });

    // Load Spanish translations first
    await i18n.loadLanguage("es");

    // Load English as well so we can switch between them
    await i18n.loadLanguage("en");

    // Set up the spy after we've switched to English
    const clearSpy = vi.spyOn(i18n.cache, "clear");

    // Now switch back to Spanish - this should trigger cache clear
    i18n.setLanguage("es");

    expect(i18n.currentLanguage).toBe("es");
    expect(clearSpy).toHaveBeenCalled();
  });

  test("index exports all i18n modules", () => {
    expect(i18nIndex).toBeDefined();
    expect(i18nIndex.I18nService).toBeDefined();
  });
});
