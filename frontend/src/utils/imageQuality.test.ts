
/* @vitest-environment jsdom */

import { describe, it, expect, vi, afterEach } from "vitest";
import { checkImageQuality } from "./imageQuality";

describe("checkImageQuality", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should detect a dark and blurry image", async () => {
    class MockImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;

      set src(value: string) {
        if (value) {
          this.onload?.();
        }
      }
    }

    vi.stubGlobal("Image", MockImage);

    const context = {
      drawImage: vi.fn(),
      getImageData: vi.fn(() => ({
        data: new Uint8ClampedArray(100 * 100 * 4)
      }))
    };

    vi.spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockReturnValue(context as unknown as CanvasRenderingContext2D);

    const result = await checkImageQuality("test-image");

    expect(result.isTooDark).toBe(true);
    expect(result.isBlurry).toBe(true);
    expect(result.messages.length).toBe(2);
  });

  it("should show an error when image cannot load", async () => {
    class MockImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;

      set src(value: string) {
        if (value) {
          this.onerror?.();
        }
      }
    }

    vi.stubGlobal("Image", MockImage);

    await expect(checkImageQuality("invalid-image"))
      .rejects.toThrow("Unable to load image.");
  });
});
