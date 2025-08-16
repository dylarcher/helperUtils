import { createReactiveState } from "../state/state.js";
import { Emitter } from "../utils/events.js";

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
export class FormManager extends Emitter {
  /**
   * @param {FormConfig} config - Configuration object
   */
  constructor(config) {
    super();
    this.config = config;
    this.initialValues = config.initialValues || {};

    const { state, updates, subscribe } = createReactiveState({
      values: { ...this.initialValues },
      errors: {},
      touched: {},
      isDirty: false,
      isValid: true,
      isSubmitting: false,
      submitCount: 0,
    });

    this.state = state;
    this.updates = updates;
    this.subscribe = subscribe;

    this.validate();
  }

  /**
   * Updates a specific field value.
   * @param {string} name - Field name
   * @param {any} value - New field value
   */
  setField(name, value) {
    if (/** @type {any} */ (this.state).values[name] !== value) {
      /** @type {any} */ (this.state).values = {
        .../** @type {any} */ (this.state).values,
        [name]: value,
      };
      this.updateMetadata();
      this.validate();
      this.emit("change", { field: name, value });
    }
  }

  /**
   * Marks a field as touched (e.g., on blur event).
   * @param {string} name - Field name
   */
  touchField(name) {
    if (!(/** @type {any} */ (this.state).touched[name])) {
      /** @type {any} */ (this.state).touched = {
        .../** @type {any} */ (this.state).touched,
        [name]: true,
      };

      this.validate();
    }
  }

  /**
   * Updates internal metadata like isDirty.
   */
  updateMetadata() {
    const isDirty =
      JSON.stringify(/** @type {any} */ (this.state).values) !==
      JSON.stringify(this.initialValues);
    /** @type {any} */ (this.state).isDirty = isDirty;
  }

  /**
   * Runs the validation function provided in the config.
   * @returns {Promise<boolean>} Whether the form is valid
   */
  async validate() {
    if (!this.config.validate) return true;

    try {
      const errors = await this.config.validate(
        /** @type {any} */ (this.state).values,
      );
      /** @type {any} */ (this.state).errors = errors || {};
      const isValid =
        Object.keys(/** @type {any} */ (this.state).errors).length === 0;
      /** @type {any} */ (this.state).isValid = isValid;
      return isValid;
    } catch (error) {
      console.error("Form validation threw an error:", error);

      /** @type {any} */ (this.state).errors = {
        _form: "Validation failed unexpectedly.",
      };
      /** @type {any} */ (this.state).isValid = false;
      return false;
    }
  }

  /**
   * Handles form submission.
   * @returns {Promise<void>}
   */
  async submit() {
    /** @type {any} */ (this.state).submitCount += 1;
    /** @type {any} */ (this.state).isSubmitting = true;

    const allTouched = Object.keys(
      /** @type {any} */ (this.state).values,
    ).reduce(
      (
        /** @type {Record<string, boolean>} */ acc,
        /** @type {string} */ key,
      ) => {
        acc[key] = true;
        return acc;
      },
      /** @type {Record<string, boolean>} */ ({}),
    );
    /** @type {any} */ (this.state).touched = allTouched;

    const isValid = await this.validate();

    if (!isValid) {
      /** @type {any} */ (this.state).isSubmitting = false;
      this.emit("submitFailed", {
        errors: /** @type {any} */ (this.state).errors,
      });
      return;
    }

    if (this.config.onSubmit) {
      try {
        const result = await this.config.onSubmit(
          /** @type {any} */ (this.state).values,
        );
        /** @type {any} */ (this.state).isSubmitting = false;
        this.emit("submitSuccess", { result });
      } catch (/** @type {any} */ error) {
        /** @type {any} */ (this.state).isSubmitting = false;

        /** @type {any} */ (this.state).errors = {
          .../** @type {any} */ (this.state).errors,
          _form: error.message || "Submission failed.",
        };
        this.emit("submitFailed", {
          errors: /** @type {any} */ (this.state).errors,
          error,
        });
      }
    } else {
      /** @type {any} */ (this.state).isSubmitting = false;
    }
  }

  /**
   * Resets the form to its initial state.
   */
  reset() {
    /** @type {any} */ (this.state).values = { ...this.initialValues };
    /** @type {any} */ (this.state).errors = {};
    /** @type {any} */ (this.state).touched = {};
    /** @type {any} */ (this.state).isDirty = false;
    /** @type {any} */ (this.state).isSubmitting = false;
    this.validate();
    this.emit("reset");
  }
}

/**
 * Helper function to create a FormManager instance.
 * @param {FormConfig} config - Form configuration
 * @returns {FormManager} A new FormManager instance
 */
export function createForm(config) {
  return new FormManager(config);
}
