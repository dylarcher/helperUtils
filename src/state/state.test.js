import { describe, expect, test, vi } from "vitest";
import * as stateIndex from "./index.js";
import { createReactiveState, stateMachine } from "./state.js";

describe("State Management", () => {
  test("stateMachine transitions between states correctly", () => {
    const transitions = {
      idle: { start: "running" },
      running: { stop: "idle", pause: "paused" },
      paused: { resume: "running", stop: "idle" },
    };

    const machine = stateMachine(transitions, "idle");

    expect(machine.next().value).toBe("idle");
    expect(machine.next({ type: "start" }).value).toBe("running");
    expect(machine.next({ type: "pause" }).value).toBe("paused");
    expect(machine.next({ type: "resume" }).value).toBe("running");
    expect(machine.next({ type: "stop" }).value).toBe("idle");
  });

  test("createReactiveState creates a reactive state object", () => {
    const { state, updates, subscribe } = createReactiveState({ count: 0 });

    expect(state.count).toBe(0);
    expect(typeof updates.next).toBe("function");
    expect(typeof subscribe).toBe("function");
  });

  test("createReactiveState updates and notifies listeners on state change", () => {
    const { state, subscribe } = createReactiveState({ count: 0 });
    const listener = vi.fn();

    const unsubscribe = subscribe(listener);
    state.count = 1;

    expect(listener).toHaveBeenCalledWith({ count: 1 });
    expect(state.count).toBe(1);

    unsubscribe();
    state.count = 2;
    expect(listener).toHaveBeenCalledTimes(1); // Should not be called after unsubscribe
  });

  test("createReactiveState updates generator receives new state", () => {
    const { state, updates } = createReactiveState({ value: "initial" });

    // The generator should start with the initial state
    expect(updates.next().value).toEqual({ value: "initial" });

    // Change the state
    state.value = "updated";

    // The generator should receive the new state
    expect(updates.next().value).toEqual({ value: "updated" });
  });

  test("index exports all state modules", () => {
    expect(stateIndex).toBeDefined();
    expect(stateIndex.createReactiveState).toBeDefined();
    expect(stateIndex.stateMachine).toBeDefined();
  });
});
