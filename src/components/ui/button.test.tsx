import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "./button";

describe("Button variants", () => {
  it("exposes the requested brand variant", () => {
    render(<Button variant="brand">Compress</Button>);
    const btn = screen.getByRole("button", { name: /compress/i });
    expect(btn.getAttribute("data-variant")).toBe("brand");
  });

  it("exposes the default variant when omitted", () => {
    render(<Button>Select folder</Button>);
    const btn = screen.getByRole("button", { name: /select folder/i });
    expect(btn.getAttribute("data-variant")).toBe("default");
  });
});
