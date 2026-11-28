import { describe, it, expect } from "vitest";
import { isDuplicateSelfie } from "./duplicateCheck";

describe("Duplicate Selfie Detection", () => {
  it("should identify a new selfie", () => {
    expect(isDuplicateSelfie("selfie-test-123")).toBe(false);
  });

  it("should detect the same selfie twice", () => {
    const hash = "duplicate-test-456";

    expect(isDuplicateSelfie(hash)).toBe(false);
    expect(isDuplicateSelfie(hash)).toBe(true);
  });

  it("should allow a different selfie", () => {
    expect(isDuplicateSelfie("different-test-789")).toBe(false);
  });
});