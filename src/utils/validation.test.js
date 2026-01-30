import { describe, expect, test } from "vitest";
import {
  validateArray,
  validateFunction,
  validateInstanceOf,
  validateNonEmptyString,
  validateNumber,
  validateObject,
  validatePositiveNumber,
  validateRequired,
  validateString,
} from "./validation.js";

describe("Validation Utilities", () => {
  describe("validateObject", () => {
    test("accepts valid objects", () => {
      const obj = { key: "value" };
      expect(validateObject(obj)).toBe(obj);
      expect(validateObject({})).toEqual({});
      expect(validateObject([])).toEqual([]);
    });

    test("rejects null", () => {
      expect(() => validateObject(null)).toThrow(TypeError);
      expect(() => validateObject(null)).toThrow("parameter must be an object");
    });

    test("rejects non-objects", () => {
      expect(() => validateObject("string")).toThrow(TypeError);
      expect(() => validateObject(123)).toThrow(TypeError);
      expect(() => validateObject(true)).toThrow(TypeError);
      expect(() => validateObject(undefined)).toThrow(TypeError);
    });

    test("uses custom parameter name in error", () => {
      expect(() => validateObject(null, "config")).toThrow(
        "config must be an object",
      );
    });
  });

  describe("validateString", () => {
    test("accepts valid strings", () => {
      expect(validateString("test")).toBe("test");
      expect(validateString("")).toBe("");
      expect(validateString("123")).toBe("123");
    });

    test("rejects non-strings", () => {
      expect(() => validateString(123)).toThrow(TypeError);
      expect(() => validateString({})).toThrow(TypeError);
      expect(() => validateString(null)).toThrow(TypeError);
      expect(() => validateString(undefined)).toThrow(TypeError);
      expect(() => validateString(true)).toThrow(TypeError);
    });

    test("uses custom parameter name in error", () => {
      expect(() => validateString(123, "name")).toThrow(
        "name must be a string",
      );
    });
  });

  describe("validateFunction", () => {
    test("accepts valid functions", () => {
      const fn = () => {};
      const arrowFn = () => "test";
      const namedFn = function namedFunction() {};

      expect(validateFunction(fn)).toBe(fn);
      expect(validateFunction(arrowFn)).toBe(arrowFn);
      expect(validateFunction(namedFn)).toBe(namedFn);
    });

    test("rejects non-functions", () => {
      expect(() => validateFunction("string")).toThrow(TypeError);
      expect(() => validateFunction(123)).toThrow(TypeError);
      expect(() => validateFunction({})).toThrow(TypeError);
      expect(() => validateFunction(null)).toThrow(TypeError);
      expect(() => validateFunction(undefined)).toThrow(TypeError);
    });

    test("uses custom parameter name in error", () => {
      expect(() => validateFunction("string", "callback")).toThrow(
        "callback must be a function",
      );
    });
  });

  describe("validateNumber", () => {
    test("accepts valid numbers", () => {
      expect(validateNumber(123)).toBe(123);
      expect(validateNumber(0)).toBe(0);
      expect(validateNumber(-456)).toBe(-456);
      expect(validateNumber(3.14)).toBe(3.14);
    });

    test("rejects non-numbers", () => {
      expect(() => validateNumber("123")).toThrow(TypeError);
      expect(() => validateNumber({})).toThrow(TypeError);
      expect(() => validateNumber(null)).toThrow(TypeError);
      expect(() => validateNumber(undefined)).toThrow(TypeError);
    });

    test("rejects NaN", () => {
      expect(() => validateNumber(NaN)).toThrow(TypeError);
      expect(() => validateNumber(NaN)).toThrow("must be a valid number");
    });

    test("validates integer option", () => {
      expect(validateNumber(123, "num", { integer: true })).toBe(123);
      expect(() => validateNumber(3.14, "num", { integer: true })).toThrow(
        TypeError,
      );
      expect(() => validateNumber(3.14, "num", { integer: true })).toThrow(
        "must be an integer",
      );
    });

    test("validates min option", () => {
      expect(validateNumber(10, "num", { min: 5 })).toBe(10);
      expect(() => validateNumber(3, "num", { min: 5 })).toThrow(RangeError);
      expect(() => validateNumber(3, "num", { min: 5 })).toThrow(
        "must be at least 5",
      );
    });

    test("validates max option", () => {
      expect(validateNumber(8, "num", { max: 10 })).toBe(8);
      expect(() => validateNumber(15, "num", { max: 10 })).toThrow(RangeError);
      expect(() => validateNumber(15, "num", { max: 10 })).toThrow(
        "must be at most 10",
      );
    });

    test("validates combined options", () => {
      expect(validateNumber(7, "num", { min: 5, max: 10, integer: true })).toBe(
        7,
      );
      expect(() =>
        validateNumber(3.5, "num", { min: 5, max: 10, integer: true }),
      ).toThrow(TypeError);
      expect(() =>
        validateNumber(3, "num", { min: 5, max: 10, integer: true }),
      ).toThrow(RangeError);
      expect(() =>
        validateNumber(15, "num", { min: 5, max: 10, integer: true }),
      ).toThrow(RangeError);
    });

    test("uses custom parameter name in error", () => {
      expect(() => validateNumber("invalid", "count")).toThrow(
        "count must be a valid number",
      );
    });
  });

  describe("validateRequired", () => {
    test("accepts non-null/undefined values", () => {
      expect(validateRequired("test")).toBe("test");
      expect(validateRequired(0)).toBe(0);
      expect(validateRequired(false)).toBe(false);
      expect(validateRequired({})).toEqual({});
      expect(validateRequired([])).toEqual([]);
    });

    test("rejects null", () => {
      expect(() => validateRequired(null)).toThrow(TypeError);
      expect(() => validateRequired(null)).toThrow("is required");
    });

    test("rejects undefined", () => {
      expect(() => validateRequired(undefined)).toThrow(TypeError);
      expect(() => validateRequired(undefined)).toThrow("is required");
    });

    test("uses custom parameter name in error", () => {
      expect(() => validateRequired(null, "config")).toThrow(
        "config is required",
      );
    });
  });

  describe("validateInstanceOf", () => {
    class TestClass {}
    class AnotherClass {}

    test("accepts valid instances", () => {
      const instance = new TestClass();
      expect(validateInstanceOf(instance, TestClass)).toBe(instance);

      const date = new Date();
      expect(validateInstanceOf(date, Date)).toBe(date);

      const array = [];
      expect(validateInstanceOf(array, Array)).toBe(array);
    });

    test("rejects invalid instances", () => {
      const instance = new TestClass();
      expect(() => validateInstanceOf(instance, AnotherClass)).toThrow(
        TypeError,
      );
      expect(() => validateInstanceOf("string", TestClass)).toThrow(TypeError);
      expect(() => validateInstanceOf({}, TestClass)).toThrow(TypeError);
    });

    test("includes class name in error message", () => {
      expect(() => validateInstanceOf("string", TestClass)).toThrow(
        "must be an instance of TestClass",
      );
    });

    test("uses custom parameter name in error", () => {
      expect(() => validateInstanceOf("string", TestClass, "instance")).toThrow(
        "instance must be an instance of TestClass",
      );
    });
  });

  describe("validatePositiveNumber", () => {
    test("accepts positive numbers", () => {
      expect(validatePositiveNumber(1)).toBe(1);
      expect(validatePositiveNumber(0.1)).toBe(0.1);
      expect(validatePositiveNumber(1000)).toBe(1000);
    });

    test("rejects zero", () => {
      expect(() => validatePositiveNumber(0)).toThrow(RangeError);
      expect(() => validatePositiveNumber(0)).toThrow("must be greater than 0");
    });

    test("rejects negative numbers", () => {
      expect(() => validatePositiveNumber(-1)).toThrow(RangeError);
      expect(() => validatePositiveNumber(-0.1)).toThrow(RangeError);
    });

    test("rejects non-numbers", () => {
      expect(() => validatePositiveNumber("5")).toThrow(TypeError);
      expect(() => validatePositiveNumber({})).toThrow(TypeError);
    });

    test("uses custom parameter name in error", () => {
      expect(() => validatePositiveNumber(-1, "count")).toThrow(
        "count must be greater than 0",
      );
    });
  });

  describe("validateNonEmptyString", () => {
    test("accepts non-empty strings", () => {
      expect(validateNonEmptyString("test")).toBe("test");
      expect(validateNonEmptyString("hello world")).toBe("hello world");
      expect(validateNonEmptyString("123")).toBe("123");
    });

    test("rejects empty strings", () => {
      expect(() => validateNonEmptyString("")).toThrow(RangeError);
      expect(() => validateNonEmptyString("")).toThrow("cannot be empty");
    });

    test("rejects whitespace-only strings", () => {
      expect(() => validateNonEmptyString("   ")).toThrow(RangeError);
      expect(() => validateNonEmptyString("\t\n")).toThrow(RangeError);
    });

    test("rejects non-strings", () => {
      expect(() => validateNonEmptyString(123)).toThrow(TypeError);
      expect(() => validateNonEmptyString({})).toThrow(TypeError);
    });

    test("uses custom parameter name in error", () => {
      expect(() => validateNonEmptyString("", "name")).toThrow(
        "name cannot be empty",
      );
    });
  });

  describe("validateArray", () => {
    test("accepts valid arrays", () => {
      const arr = [1, 2, 3];
      expect(validateArray(arr)).toBe(arr);
      expect(validateArray([])).toEqual([]);
    });

    test("rejects non-arrays", () => {
      expect(() => validateArray("string")).toThrow(TypeError);
      expect(() => validateArray({})).toThrow(TypeError);
      expect(() => validateArray(123)).toThrow(TypeError);
      expect(() => validateArray(null)).toThrow(TypeError);
    });

    test("validates minLength option", () => {
      expect(validateArray([1, 2, 3], "arr", { minLength: 2 })).toEqual([
        1, 2, 3,
      ]);
      expect(() => validateArray([1], "arr", { minLength: 2 })).toThrow(
        RangeError,
      );
      expect(() => validateArray([1], "arr", { minLength: 2 })).toThrow(
        "must have at least 2 elements",
      );
    });

    test("validates maxLength option", () => {
      expect(validateArray([1, 2], "arr", { maxLength: 3 })).toEqual([1, 2]);
      expect(() =>
        validateArray([1, 2, 3, 4], "arr", { maxLength: 3 }),
      ).toThrow(RangeError);
      expect(() =>
        validateArray([1, 2, 3, 4], "arr", { maxLength: 3 }),
      ).toThrow("must have at most 3 elements");
    });

    test("validates elements with elementValidator", () => {
      const stringValidator = (value, name) => validateString(value, name);

      expect(
        validateArray(["a", "b", "c"], "arr", {
          elementValidator: stringValidator,
        }),
      ).toEqual(["a", "b", "c"]);

      expect(() =>
        validateArray(["a", 123, "c"], "arr", {
          elementValidator: stringValidator,
        }),
      ).toThrow(TypeError);
      expect(() =>
        validateArray(["a", 123, "c"], "arr", {
          elementValidator: stringValidator,
        }),
      ).toThrow("arr[1]:");
    });

    test("validates combined options", () => {
      const numberValidator = (value, name) => validateNumber(value, name);

      expect(
        validateArray([1, 2, 3], "arr", {
          minLength: 2,
          maxLength: 5,
          elementValidator: numberValidator,
        }),
      ).toEqual([1, 2, 3]);

      expect(() =>
        validateArray([1], "arr", {
          minLength: 2,
          maxLength: 5,
          elementValidator: numberValidator,
        }),
      ).toThrow("must have at least 2 elements");

      expect(() =>
        validateArray([1, 2, 3, 4, 5, 6], "arr", {
          minLength: 2,
          maxLength: 5,
          elementValidator: numberValidator,
        }),
      ).toThrow("must have at most 5 elements");

      expect(() =>
        validateArray([1, "invalid", 3], "arr", {
          minLength: 2,
          maxLength: 5,
          elementValidator: numberValidator,
        }),
      ).toThrow("arr[1]:");
    });

    test("handles elementValidator errors properly", () => {
      const throwingValidator = () => {
        throw new Error("Custom validation error");
      };

      expect(() =>
        validateArray([1, 2], "arr", { elementValidator: throwingValidator }),
      ).toThrow("arr[0]: Custom validation error");
    });

    test("handles non-Error exceptions in elementValidator", () => {
      const throwingValidator = () => {
        throw "String error";
      };

      expect(() =>
        validateArray([1], "arr", { elementValidator: throwingValidator }),
      ).toThrow("arr[0]: String error");
    });

    test("uses custom parameter name in error", () => {
      expect(() => validateArray("invalid", "items")).toThrow(
        "items must be an array",
      );
    });
  });
});
