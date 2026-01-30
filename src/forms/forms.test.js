import { describe, expect, test, vi } from "vitest";
import { FormManager, createForm } from "./forms.js";
import * as formsIndex from "./index.js";

describe("Forms", () => {
  test("FormManager initializes with default state", () => {
    const form = new FormManager({
      initialValues: { name: "John", email: "" },
    });

    expect(form.state.values).toEqual({ name: "John", email: "" });
    expect(form.state.errors).toEqual({});
    expect(form.state.touched).toEqual({});
    expect(form.state.isDirty).toBe(false);
    expect(form.state.isValid).toBe(true);
    expect(form.state.isSubmitting).toBe(false);
    expect(form.state.submitCount).toBe(0);
  });

  test("setField updates a field value and dirtiness", () => {
    const form = new FormManager({
      initialValues: { name: "John" },
    });

    form.setField("name", "Jane");

    expect(form.state.values.name).toBe("Jane");
    expect(form.state.isDirty).toBe(true);
  });

  test("touchField marks a field as touched", () => {
    const form = new FormManager({
      initialValues: { name: "John" },
    });

    form.touchField("name");

    expect(form.state.touched.name).toBe(true);
  });

  test("validate function updates errors and isValid state", async () => {
    const form = new FormManager({
      initialValues: { email: "" },
      validate: (values) => {
        const errors = {};
        if (!values.email) errors.email = "Email is required";
        return errors;
      },
    });

    const isValid = await form.validate();

    expect(isValid).toBe(false);
    expect(form.state.errors.email).toBe("Email is required");
    expect(form.state.isValid).toBe(false);
  });

  test("submit calls onSubmit for valid form", async () => {
    const onSubmit = vi.fn();
    const form = new FormManager({
      initialValues: { name: "John" },
      validate: () => ({}),
      onSubmit,
    });

    await form.submit();

    expect(onSubmit).toHaveBeenCalledWith({ name: "John" });
    expect(form.state.submitCount).toBe(1);
  });

  test("submit does not call onSubmit for invalid form", async () => {
    const onSubmit = vi.fn();
    const form = new FormManager({
      initialValues: { email: "" },
      validate: (values) => {
        const errors = {};
        if (!values.email) errors.email = "Email is required";
        return errors;
      },
      onSubmit,
    });

    await form.submit();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(form.state.submitCount).toBe(1);
  });

  test("reset reverts form to initial state", () => {
    const form = new FormManager({
      initialValues: { name: "John" },
    });

    form.setField("name", "Jane");
    form.touchField("name");
    form.reset();

    expect(form.state.values.name).toBe("John");
    expect(form.state.isDirty).toBe(false);
    expect(form.state.touched).toEqual({});
  });

  test("createForm returns a FormManager instance", () => {
    const form = createForm({
      initialValues: { name: "John" },
    });

    expect(form).toBeInstanceOf(FormManager);
  });

  test("index exports all forms modules", () => {
    expect(formsIndex).toBeDefined();
    expect(formsIndex.FormManager).toBeDefined();
    expect(formsIndex.createForm).toBeDefined();
  });
});
