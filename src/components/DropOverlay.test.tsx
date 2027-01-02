import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DropOverlay } from "./DropOverlay";

describe("DropOverlay", () => {
  it("renders nothing when not visible", () => {
    render(<DropOverlay visible={false} />);
    expect(screen.queryByTestId("drop-overlay")).toBeNull();
  });

  it("renders a decorative overlay when visible", () => {
    render(<DropOverlay visible={true} />);
    const overlay = screen.getByTestId("drop-overlay");
    expect(overlay.getAttribute("aria-hidden")).toBe("true");
    expect(overlay.textContent).toMatch(/drop to add/i);
  });
});
