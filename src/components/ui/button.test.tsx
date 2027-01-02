import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./button";

describe("Button variants", () => {
  it("exposes the requested outline variant", () => {
    render(<Button variant="outline">Compress</Button>);
    const btn = screen.getByRole("button", { name: /compress/i });
    expect(btn.getAttribute("data-variant")).toBe("outline");
  });

  it("exposes the default variant when omitted", () => {
    render(<Button>Select folder</Button>);
    const btn = screen.getByRole("button", { name: /select folder/i });
    expect(btn.getAttribute("data-variant")).toBe("default");
  });

  it("lets the caller guard clicks on an aria-disabled button", () => {
    const action = vi.fn();
    const onClick = vi.fn((event: React.MouseEvent<HTMLButtonElement>) => {
      if (event.currentTarget.getAttribute("aria-disabled") === "true") return;
      action();
    });
    render(
      <Button aria-disabled="true" onClick={onClick}>
        Run
      </Button>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Run" }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(action).not.toHaveBeenCalled();
  });
});
