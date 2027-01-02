import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { JobSummaryDto } from "@/bindings/JobSummaryDto";
import { resetJobStore, useJobStore } from "@/store/jobStore";

import { RightCanvas } from "./RightCanvas";

// Add menus reach the dialog plugin on interaction; mock it
// so the canvas renders without a native Tauri runtime.
vi.mock("@tauri-apps/plugin-dialog", () => ({ open: vi.fn() }));
vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(() => Promise.resolve("preview.zip")),
}));

const ITEM = { path: "/a.rar", kind: "rar" as const, outputStem: "a" };

const SUMMARY: JobSummaryDto = {
  succeeded: [1],
  skipped: [],
  cancelled: [],
  failed: [],
  results: [],
};

beforeEach(() => {
  resetJobStore();
});

function setItems(count: number) {
  useJobStore.setState({
    draft: {
      items: Array.from({ length: count }, () => ITEM),
      namingTemplate: null,
      startNumber: 1,
      outputDir: "/out",
      outputMode: "zip",
      conflictPolicy: "autoRename",
    },
  });
}

describe("RightCanvas", () => {
  it("is an accessible main landmark labelled as the work area", () => {
    render(<RightCanvas />);
    // The canvas is the <main> landmark; the aria-label names it the work area.
    expect(screen.getByRole("main", { name: /work area/i })).toBeTruthy();
  });

  it("renders the empty drop zone when there are no items", () => {
    render(<RightCanvas />);
    expect(screen.getByTestId("empty-queue")).toBeTruthy();
    expect(screen.getByText(/drag .* drop files or folders/i)).toBeTruthy();
  });

  it("renders the task list (not the drop zone) when items are queued", () => {
    setItems(2);
    render(<RightCanvas />);
    expect(screen.queryByTestId("empty-queue")).toBeNull();
    // The grid from TaskList is present.
    expect(screen.getByRole("grid")).toBeTruthy();
    // setItems(2) queues two identical rows, so the basename appears twice.
    expect(screen.getAllByText("a.rar").length).toBe(2);
  });

  it("places the error between the toolbar and the queue", () => {
    setItems(1);
    useJobStore.setState({ error: "Cannot add items" });
    render(<RightCanvas />);
    const toolbar = screen.getByLabelText("Queue actions");
    const alert = screen.getByRole("alert");
    const queue = screen.getByRole("grid", { name: "Queue" });
    expect(toolbar.nextElementSibling).toBe(alert);
    expect(alert.nextElementSibling?.contains(queue)).toBe(true);
  });

  it("omits the alert when there is no error", () => {
    setItems(1);
    render(<RightCanvas />);
    expect(screen.getByRole("button", { name: "Add" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("offers the Clear action in the queued-phase toolbar", () => {
    // The reset (Clear) action now lives at the left of the queue toolbar, so it
    // must render whenever the queue is populated and idle.
    setItems(2);
    render(<RightCanvas />);
    expect(screen.getByRole("button", { name: /^clear$/i })).toBeTruthy();
  });

  it("does not render the Clear action in the empty phase", () => {
    render(<RightCanvas />);
    expect(
      screen.queryByRole("button", { name: /clear|new batch/i }),
    ).toBeNull();
  });

  it("does not render the Clear action while running", () => {
    setItems(2);
    useJobStore.setState({
      running: true,
      progress: {
        overall: { bytesDone: 5, bytesTotal: 10 },
        perTask: [{ taskId: 1, bytesDone: 5, bytesTotal: 10, etaMs: null }],
        elapsedMs: 1,
        overallEtaMs: null,
      },
    });
    render(<RightCanvas />);
    expect(
      screen.queryByRole("button", { name: /clear|new batch/i }),
    ).toBeNull();
  });

  it("renders overall progress and the task list while running", () => {
    setItems(2);
    useJobStore.setState({
      running: true,
      progress: {
        overall: { bytesDone: 5, bytesTotal: 10 },
        perTask: [{ taskId: 1, bytesDone: 5, bytesTotal: 10, etaMs: null }],
        elapsedMs: 1,
        overallEtaMs: null,
      },
    });
    render(<RightCanvas />);
    expect(
      screen.getByRole("progressbar", { name: /overall progress/i }),
    ).toBeTruthy();
    expect(screen.getByRole("grid")).toBeTruthy();
  });

  it("renders the run summary when a summary is present", () => {
    setItems(1);
    useJobStore.setState({ summary: SUMMARY });
    render(<RightCanvas />);
    expect(screen.getByRole("status", { name: /run summary/i })).toBeTruthy();
    // The drop zone must be gone in the results phase.
    expect(screen.queryByTestId("empty-queue")).toBeNull();
  });

  it("shows the drop zone and the last-batch chip after New batch", () => {
    // New batch folds the Ledger back to the drop zone while pinning the chip.
    useJobStore.setState({
      cleared: true,
      summary: null,
      lastBatch: { summary: SUMMARY, outputDir: "/out", count: 2 },
    });
    render(<RightCanvas />);
    // The drop zone returns.
    expect(screen.getByTestId("empty-queue")).toBeTruthy();
    // The residual chip is pinned above it.
    expect(screen.getByText(/2 items/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /undo/i })).toBeTruthy();
  });

  it("does not render the chip when there is no residual last batch", () => {
    render(<RightCanvas />);
    expect(screen.queryByRole("button", { name: /undo/i })).toBeNull();
  });

  it("prefers the running phase over a stale summary", () => {
    setItems(1);
    useJobStore.setState({
      running: true,
      summary: SUMMARY,
      progress: {
        overall: { bytesDone: 1, bytesTotal: 10 },
        perTask: [{ taskId: 1, bytesDone: 1, bytesTotal: 10, etaMs: null }],
        elapsedMs: 1,
        overallEtaMs: null,
      },
    });
    render(<RightCanvas />);
    expect(
      screen.getByRole("progressbar", { name: /overall progress/i }),
    ).toBeTruthy();
    // The summary panel must not show while a job is still running.
    expect(screen.queryByRole("status", { name: /run summary/i })).toBeNull();
  });
});
