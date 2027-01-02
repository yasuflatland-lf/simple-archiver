import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { openPath } from "@/lib/reveal";
import { resetJobStore, useJobStore } from "@/store/jobStore";

import { CanvasToolbar } from "./CanvasToolbar";

vi.mock("@/lib/reveal", () => ({ openPath: vi.fn() }));

const button = (name: string) => screen.getByRole("button", { name });
const labels = () => screen.getAllByRole("button").map((b) => b.textContent);
const summary = {
  succeeded: [1],
  skipped: [],
  cancelled: [],
  failed: [],
  results: [
    {
      taskId: 1,
      status: "succeeded" as const,
      outputName: "a.zip",
      outputPath: "/out/a.zip",
      reason: null,
    },
  ],
};

beforeEach(() => {
  resetJobStore();
  vi.clearAllMocks();
  useJobStore.setState({
    draft: {
      ...useJobStore.getState().draft,
      items: [{ path: "/a.rar", kind: "rar", outputStem: "a" }],
      namingTemplate: "photo",
      outputDir: "/out",
    },
    runJob: vi.fn(),
    cancelJob: vi.fn(),
    reset: vi.fn(),
    clearResults: vi.fn(),
  });
});

function expectBlocked(reason: string) {
  const run = button("Run");
  expect(run.hasAttribute("disabled")).toBe(false);
  expect(run.getAttribute("aria-disabled")).toBe("true");
  expect(run.getAttribute("aria-describedby")).toBe("run-disabled-reason");
  expect(document.getElementById("run-disabled-reason")?.textContent).toBe(
    reason,
  );
  fireEvent.click(run);
  expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
}

it("announces the empty queue and explains why Run is unavailable", () => {
  useJobStore.setState({ draft: useJobStore.getInitialState().draft });
  render(<CanvasToolbar />);
  expect(screen.getByText("Queue")).toBeTruthy();
  expect(screen.getByText("0")).toBeTruthy();
  expect(
    screen.getByLabelText("Queue actions").querySelector('[aria-live="polite"]')
      ?.textContent,
  ).toBe("Queue 0");
  expect(labels()).toEqual(["Add", "Run"]);
  expectBlocked("Add files");
});

it("offers Clear and Add before Run while waiting for a destination", () => {
  useJobStore.setState((s) => ({ draft: { ...s.draft, outputDir: null } }));
  render(<CanvasToolbar />);
  expect(labels()).toEqual(["Clear", "Add", "Run"]);
  expect(button("Add").getAttribute("aria-haspopup")).toBe("menu");
  expectBlocked("Choose a destination");
});

it("runs once with no hint when ready", () => {
  render(<CanvasToolbar />);
  expect(document.getElementById("run-disabled-reason")).toBeNull();
  fireEvent.click(button("Run"));
  expect(useJobStore.getState().runJob).toHaveBeenCalledOnce();
});

it("requires confirmation to overwrite folders", () => {
  useJobStore.setState((s) => ({
    draft: { ...s.draft, outputMode: "folder", conflictPolicy: "overwrite" },
  }));
  render(<CanvasToolbar />);
  fireEvent.click(button("Run"));
  expect(
    screen.getByRole("dialog", { name: "Overwrite existing folders?" }),
  ).toBeTruthy();
  fireEvent.click(button("Cancel"));
  expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
  fireEvent.click(button("Run"));
  fireEvent.click(button("Overwrite and run"));
  expect(useJobStore.getState().runJob).toHaveBeenCalledOnce();
});

it("keeps the queue on dismissal and resets only on confirmation", () => {
  render(<CanvasToolbar />);
  fireEvent.click(button("Clear"));
  fireEvent.click(button("Cancel"));
  expect(useJobStore.getState().reset).not.toHaveBeenCalled();
  expect(useJobStore.getState().draft.items).toHaveLength(1);
  fireEvent.click(button("Clear"));
  const dialog = screen.getByRole("dialog", { name: "Clear the queue?" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Clear" }));
  expect(useJobStore.getState().reset).toHaveBeenCalledOnce();
});

it.each([
  ["zip", "Archiving"],
  ["folder", "Extracting"],
] as const)(
  "shows progress and only Cancel in %s mode",
  (outputMode, title) => {
    useJobStore.setState((s) => ({
      draft: { ...s.draft, outputMode },
      running: true,
      progress: {
        overall: { bytesDone: 1, bytesTotal: 4 },
        perTask: [],
        elapsedMs: 1,
        overallEtaMs: 2000,
      },
    }));
    render(<CanvasToolbar />);
    expect(screen.getByText(title)).toBeTruthy();
    expect(
      screen
        .getByRole("progressbar", { name: "Overall progress" })
        .getAttribute("aria-valuenow"),
    ).toBe("25");
    expect(labels()).toEqual(["Cancel"]);
    fireEvent.click(button("Cancel"));
    expect(useJobStore.getState().cancelJob).toHaveBeenCalledOnce();
  },
);

it("opens the output folder and starts a new batch without confirmation", () => {
  useJobStore.setState({ summary });
  render(<CanvasToolbar />);
  expect(screen.getByText("1 succeeded")).toBeTruthy();
  expect(labels()).toEqual(["New batch", "Open folder"]);
  fireEvent.click(button("Open folder"));
  expect(openPath).toHaveBeenCalledWith("/out");
  fireEvent.click(button("New batch"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(useJobStore.getState().clearResults).toHaveBeenCalledOnce();
});

it("omits Open folder without a destination", () => {
  useJobStore.setState((s) => ({
    summary,
    draft: { ...s.draft, outputDir: null },
  }));
  render(<CanvasToolbar />);
  expect(labels()).toEqual(["New batch"]);
});
