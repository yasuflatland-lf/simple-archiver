import { act, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { resetJobStore, useJobStore } from "@/store/jobStore";

import { ErrorBanner } from "./ErrorBanner";

it("shows the store error verbatim until cleared", () => {
  resetJobStore();
  useJobStore.setState({ error: "Cannot open folder" });
  render(<ErrorBanner />);
  expect(screen.getByRole("alert").textContent).toBe("Cannot open folder");
  act(() => useJobStore.setState({ error: null }));
  expect(screen.queryByRole("alert")).toBeNull();
});
