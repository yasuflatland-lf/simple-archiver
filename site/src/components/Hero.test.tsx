import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { App } from "@/App";

describe("Hero", () => {
  it("renders both hero screenshots by their alt text", () => {
    render(<App />);
    expect(
      screen.getByAltText("Simple Archiver folders mode screenshot"),
    ).toBeTruthy();
    expect(screen.getByAltText(/zip files mode/i)).toBeTruthy();
  });
});
