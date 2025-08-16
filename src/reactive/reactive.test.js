import { describe, expect, test, vi } from "vitest";
import * as reactiveIndex from "./index.js";
import { Observable } from "./observable.js";

describe("Reactive Programming", () => {
  describe("Observable", () => {
    test("creates and subscribes to observable", async () => {
      const observable = new Observable((observer) => {
        setTimeout(() => {
          observer.next(1);
          observer.next(2);
          observer.complete();
        }, 10);
      });

      const values = [];
      let completed = false;

      await new Promise((resolve) => {
        observable.subscribe({
          next: (value) => values.push(value),
          complete: () => {
            completed = true;
            resolve();
          },
        });
      });

      expect(values).toEqual([1, 2]);
      expect(completed).toBe(true);
    });

    test("handles errors in observable", async () => {
      const observable = new Observable((observer) => {
        setTimeout(() => {
          observer.next(1);
          observer.error(new Error("Test error"));
        }, 10);
      });

      const values = [];
      let error = null;

      await new Promise((resolve) => {
        observable.subscribe({
          next: (value) => values.push(value),
          error: (err) => {
            error = err;
            resolve();
          },
        });
      });

      expect(values).toEqual([1]);
      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe("Test error");
    });

    test("supports unsubscription", async () => {
      const cleanup = vi.fn();
      const observable = new Observable((observer) => {
        const interval = setInterval(() => observer.next(Math.random()), 100);
        return () => {
          clearInterval(interval);
          cleanup();
        };
      });

      const subscription = observable.subscribe(() => {});

      // Wait a bit for the subscription to be established
      await new Promise((resolve) => setTimeout(resolve, 10));

      subscription.unsubscribe();

      expect(cleanup).toHaveBeenCalled();
    });

    test("creates observable from array", async () => {
      const values = [];

      await new Promise((resolve) => {
        Observable.from([1, 2, 3]).subscribe({
          next: (value) => values.push(value),
          complete: () => {
            resolve();
          },
        });
      });

      expect(values).toEqual([1, 2, 3]);
    });

    test("creates observable from single value", async () => {
      let receivedValue;

      await new Promise((resolve) => {
        Observable.of(42).subscribe({
          next: (value) => {
            receivedValue = value;
            resolve();
          },
        });
      });

      expect(receivedValue).toBe(42);
    });

    test("maps values with map operator", async () => {
      const values = [];

      await new Promise((resolve) => {
        Observable.from([1, 2, 3])
          .map((x) => x * 2)
          .subscribe({
            next: (value) => values.push(value),
            complete: () => {
              resolve();
            },
          });
      });

      expect(values).toEqual([2, 4, 6]);
    });

    test("filters values with filter operator", async () => {
      const values = [];

      await new Promise((resolve) => {
        Observable.from([1, 2, 3, 4])
          .filter((x) => x % 2 === 0)
          .subscribe({
            next: (value) => values.push(value),
            complete: () => {
              resolve();
            },
          });
      });

      expect(values).toEqual([2, 4]);
    });

    test("takes limited values with take operator", async () => {
      const values = [];

      await new Promise((resolve) => {
        Observable.from([1, 2, 3, 4, 5])
          .take(3)
          .subscribe({
            next: (value) => values.push(value),
            complete: () => {
              resolve();
            },
          });
      });

      expect(values).toEqual([1, 2, 3]);
    });
  });

  test("index exports all reactive modules", () => {
    expect(reactiveIndex).toBeDefined();
    expect(reactiveIndex.Observable).toBeDefined();
  });
});
