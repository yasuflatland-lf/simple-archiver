import { afterEach, describe, expect, it, vi } from "vitest";

import { currentPlatform, detectPlatform } from "./platform";

describe("detectPlatform", () => {
  it("matches Mac anywhere in the user agent with exact case", () => {
    expect(detectPlatform("Mozilla/5.0 (Macintosh; ...)")).toBe("mac");
    expect(detectPlatform("Mozilla/5.0 (Windows NT 10.0)")).toBe("other");
    expect(detectPlatform("macintosh")).toBe("other");
  });
});

describe("currentPlatform", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads the current user agent", () => {
    vi.stubGlobal("navigator", { userAgent: "Mac" });
    expect(currentPlatform()).toBe("mac");
  });

  it("falls back to other without a navigator", () => {
    vi.stubGlobal("navigator", undefined);
    expect(currentPlatform()).toBe("other");
  });
});
