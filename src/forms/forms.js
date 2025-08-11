// src/forms/forms.js
import { Emitter } from '../core/helpers.js';
import { createReactiveState } from '../state/state.js';

/**
 * (V6 Feature) Manages complex form state, validation, and submission.
 * Built on top of createReactiveState for reactivity.
 */
export class FormManager extends Emitter {
  /**
   * @param {object} config
   * @param {object} config.initialValues - The starting values of the form fields.
   * @param {(values: object) => Promise<object> | object} config.validate - Validation function returning an errors object.
   * @param {(values: object) => Promise<any>} config.onSubmit - Function called upon successful submission.
   */
  constructor(config) {
    super();
    this.config = config;
    this.initialValues = config.initialValues || {};

    // Initialize the reactive state
    const { state, updates, subscribe } = createReactiveState({
      values: { ...this.initialValues },
      errors: {},
      touched: {}, // Fields the user has interacted with
      isDirty: false, // Has the form changed from initial values?
      isValid: true,
      isSubmitting: false,
      submitCount: 0,
    });

    this.state = state;
    this.updates = updates;
    this.subscribe = subscribe;

    // Run initial validation
    this.validate();
  }

  /**
   * Updates a specific field value.
   */
  setField(name, value) {
    // Use the reactive proxy to update the state immutably
    if (this.state.values[name] !== value) {
        this.state.values = { ...this.state.values, [name]: value };
        this.updateMetadata();
        this.validate();
        this.emit('change', { field: name, value });
    }
  }

  /**
   * Marks a field as touched (e.g., on blur event).
   */
  touchField(name) {
    if (!this.state.touched[name]) {
        this.state.touched = { ...this.state.touched, [name]: true };
        // Re-validate as error visibility might depend on touch status
        this.validate();
    }
  }

  /**
   * Updates internal metadata like isDirty.
   */
  updateMetadata() {
    // Simple comparison using JSON.stringify is often sufficient for forms.
    const isDirty = JSON.stringify(this.state.values) !== JSON.stringify(this.initialValues);
    this.state.isDirty = isDirty;
  }

  /**
   * Runs the validation function provided in the config.
   */
  async validate() {
    if (!this.config.validate) return true;

    try {
      // Support both sync and async validation
      const errors = await this.config.validate(this.state.values);
      this.state.errors = errors || {};
      const isValid = Object.keys(this.state.errors).length === 0;
      this.state.isValid = isValid;
      return isValid;
    } catch (error) {
      console.error("Form validation threw an error:", error);
      // Handle errors during validation execution itself
      this.state.errors = { _form: 'Validation failed unexpectedly.' };
      this.state.isValid = false;
      return false;
    }
  }

  /**
   * Handles form submission.
   */
  async submit() {
    this.state.submitCount += 1;
    this.state.isSubmitting = true;

    // Touch all fields on submit attempt to reveal all errors
    const allTouched = Object.keys(this.state.values).reduce((acc, key) => {
        acc[key] = true;
        return acc;
    }, {});
    this.state.touched = allTouched;

    const isValid = await this.validate();

    if (!isValid) {
      this.state.isSubmitting = false;
      this.emit('submitFailed', { errors: this.state.errors });
      return;
    }

    if (this.config.onSubmit) {
        try {
            const result = await this.config.onSubmit(this.state.values);
            this.state.isSubmitting = false;
            this.emit('submitSuccess', { result });
            // Optional: Reset form after successful submission
        } catch (error) {
            this.state.isSubmitting = false;
            // Handle submission errors (e.g., API failures)
            this.state.errors = { ...this.state.errors, _form: error.message || 'Submission failed.' };
            this.emit('submitFailed', { errors: this.state.errors, error });
        }
    } else {
        this.state.isSubmitting = false;
    }
  }

  /**
   * Resets the form to its initial state.
   */
  reset() {
    this.state.values = { ...this.initialValues };
    this.state.errors = {};
    this.state.touched = {};
    this.state.isDirty = false;
    this.state.isSubmitting = false;
    this.validate();
    this.emit('reset');
  }
}

/**
 * Helper function to create a FormManager instance.
 */
export function createForm(config) {
    return new FormManager(config);
}
