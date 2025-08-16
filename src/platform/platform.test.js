import { describe, expect, test, vi } from "vitest";
import { createNodeWorker } from "./index.js";

describe("Platform Tests", () => {
  describe("Node Adapter", () => {
    test("createNodeWorker returns null on non-Node platform", async () => {
      // Mock Platform to simulate non-Node environment
      const mockWorker = vi.fn();
      vi.doMock("../core/featureDetection.js", () => ({
        Platform: { isNode: false },
        features: { isWorkerThreadsSupported: () => Promise.resolve(false) },
      }));

      const result = await createNodeWorker("test-script.js");
      expect(result).toBeNull();
    });

    test("createNodeWorker handles error gracefully", async () => {
      // Test error handling when script path is invalid
      const result = await createNodeWorker("");
      expect(result).toBeNull();
    });
  });
});
