import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { App } from "@/App";

describe("Workflow", () => {
  it("renders the usage movie with its accessible label", () => {
    render(<App />);
    expect(
      screen.getByLabelText("Simple Archiver basic usage movie"),
    ).toBeTruthy();
  });
});
