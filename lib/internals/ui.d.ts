import { E as Emitter, L as LRUCache } from './core.js';

/**
 * Creates an asynchronous generator that yields DOM mutations observed on a target element.
 * Wraps the MutationObserver API.
 * @param {Element} targetElement - The DOM element to observe for mutations.
 * @param {MutationObserverInit} [options] - Configuration options for the MutationObserver.
 * @returns {AsyncGenerator<MutationRecord[], void, unknown>} An async generator yielding mutation records.
 */
declare function observeMutations(targetElement: Element, options?: MutationObserverInit): AsyncGenerator<MutationRecord[], void, unknown>;
/**
 * Creates an asynchronous generator that yields animation progress on each frame using requestAnimationFrame.
 * Allows for efficient, pausable animations by controlling the iteration.
 * @param {number} duration - The total duration of the animation in milliseconds.
 * @yields {number} The progress of the animation (0 to 1).
 */
declare function animate(duration: number): AsyncGenerator<number, void, unknown>;

declare const index$2_animate: typeof animate;
declare const index$2_observeMutations: typeof observeMutations;
declare namespace index$2 {
  export {
    index$2_animate as animate,
    index$2_observeMutations as observeMutations,
  };
}

/**
 * Helper function to create a FormManager instance.
 * @param {FormConfig} config - Form configuration
 * @returns {FormManager} A new FormManager instance
 */
declare function createForm(config: FormConfig): FormManager;
/**
 * @typedef {Object} FormConfig
 * @property {Record<string, any>} [initialValues] - The starting values of the form fields
 * @property {(values: Record<string, any>) => Promise<Record<string, string>> | Record<string, string>} [validate] - Validation function returning an errors object
 * @property {(values: Record<string, any>) => Promise<any>} [onSubmit] - Function called upon successful submission
 */
/**
 * @typedef {Object} FormState
 * @property {Record<string, any>} values - Current field values
 * @property {Record<string, string>} errors - Validation errors
 * @property {Record<string, boolean>} touched - Fields the user has interacted with
 * @property {boolean} isDirty - Has the form changed from initial values?
 * @property {boolean} isValid - Is the form currently valid?
 * @property {boolean} isSubmitting - Is a submission in progress?
 * @property {number} submitCount - Number of submission attempts
 */
/**
 * (V6 Feature) Manages complex form state, validation, and submission.
 * Built on top of createReactiveState for reactivity.
 */
declare class FormManager extends Emitter {
    /**
     * @param {FormConfig} config - Configuration object
     */
    constructor(config: FormConfig);
    config: FormConfig;
    initialValues: Record<string, any>;
    state: ProxyConstructor;
    updates: Generator<any, void, any>;
    subscribe: (listener: Function) => Function;
    /**
     * Updates a specific field value.
     * @param {string} name - Field name
     * @param {any} value - New field value
     */
    setField(name: string, value: any): void;
    /**
     * Marks a field as touched (e.g., on blur event).
     * @param {string} name - Field name
     */
    touchField(name: string): void;
    /**
     * Updates internal metadata like isDirty.
     */
    updateMetadata(): void;
    /**
     * Runs the validation function provided in the config.
     * @returns {Promise<boolean>} Whether the form is valid
     */
    validate(): Promise<boolean>;
    /**
     * Handles form submission.
     * @returns {Promise<void>}
     */
    submit(): Promise<void>;
    /**
     * Resets the form to its initial state.
     */
    reset(): void;
}
type FormConfig = {
    /**
     * - The starting values of the form fields
     */
    initialValues?: Record<string, any>;
    /**
     * - Validation function returning an errors object
     */
    validate?: (values: Record<string, any>) => Promise<Record<string, string>> | Record<string, string>;
    /**
     * - Function called upon successful submission
     */
    onSubmit?: (values: Record<string, any>) => Promise<any>;
};
type FormState = {
    /**
     * - Current field values
     */
    values: Record<string, any>;
    /**
     * - Validation errors
     */
    errors: Record<string, string>;
    /**
     * - Fields the user has interacted with
     */
    touched: Record<string, boolean>;
    /**
     * - Has the form changed from initial values?
     */
    isDirty: boolean;
    /**
     * - Is the form currently valid?
     */
    isValid: boolean;
    /**
     * - Is a submission in progress?
     */
    isSubmitting: boolean;
    /**
     * - Number of submission attempts
     */
    submitCount: number;
};

type index$1_FormConfig = FormConfig;
type index$1_FormManager = FormManager;
declare const index$1_FormManager: typeof FormManager;
type index$1_FormState = FormState;
declare const index$1_createForm: typeof createForm;
declare namespace index$1 {
  export { index$1_FormManager as FormManager, index$1_createForm as createForm };
  export type { index$1_FormConfig as FormConfig, index$1_FormState as FormState };
}

/**
 * (V6 Feature) Manages internationalization (i18n) and localization.
 * Supports lazy-loading language files and caching translations.
 */
declare class I18nService extends Emitter {
    /**
     * @param {{ defaultLanguage?: string, loader?: (lang: string) => Promise<object> }} [options] - Configuration options.
     */
    constructor(options?: {
        defaultLanguage?: string;
        loader?: (lang: string) => Promise<object>;
    });
    defaultLanguage: string;
    loader: (lang: string) => Promise<object>;
    currentLanguage: string;
    translations: Map<any, any>;
    cache: LRUCache;
    /**
     * Loads a language file asynchronously using the provided loader.
     * @param {string} lang - The language code to load.
     * @returns {Promise<void>}
     */
    loadLanguage(lang: string): Promise<void>;
    /**
     * Sets the current active language.
     * @param {string} lang - The language code to set as current.
     */
    setLanguage(lang: string): void;
    /**
     * Translates a key using the current language.
     * @param {string} key - The translation key (e.g., 'errors.notFound').
     * @param {object} interpolations - Values to substitute into the translation string.
     */
    translate(key: string, interpolations?: object): any;
    /**
     * Helper to look up nested keys in the translation object.
     * @param {string} lang - The language code.
     * @param {string} key - The translation key to lookup.
     * @returns {any} The translation value or undefined.
     */
    lookupKey(lang: string, key: string): any;
    /**
     * Helper for string interpolation (e.g., "Hello {name}").
     * @param {any} template - The template string to interpolate.
     * @param {Record<string, any>} values - The values to interpolate into the template.
     * @returns {any} The interpolated string or the original template if not a string.
     */
    interpolate(template: any, values: Record<string, any>): any;
}

type index_I18nService = I18nService;
declare const index_I18nService: typeof I18nService;
declare namespace index {
  export {
    index_I18nService as I18nService,
  };
}

export { index$1 as a, index as b, index$2 as i };
