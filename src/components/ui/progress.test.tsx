import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { Progress } from "./progress";

it("exposes the current progress value", () => {
  render(<Progress value={46} />);
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
    "46",
  );
});
