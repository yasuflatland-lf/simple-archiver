import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { resetJobStore, useJobStore } from "@/store/jobStore";

import { RunControls } from "./RunControls";

// Mock the archive lib so the store never hits the real Tauri backend.
vi.mock("@/lib/archive", () => ({
  addItems: vi.fn(),
  reorder: vi.fn(),
  setNamingRule: vi.fn(),
  setOutputDir: vi.fn(),
  runJob: vi.fn(),
  cancelJob: vi.fn(),
  previewOutputName: vi.fn(),
  subscribeProgress: vi.fn(),
}));

beforeEach(() => {
  resetJobStore();
});

// Minimal DraftItemDto stub.
const ITEM = { path: "/a.rar", kind: "rar" as const, outputStem: "a" };

// The reason node is referenced by the Run button via aria-describedby.
function runReasonText(run: HTMLElement): string | null {
  const id = run.getAttribute("aria-describedby");
  if (!id) return null;
  return document.getElementById(id)?.textContent ?? null;
}

describe("RunControls – button visibility", () => {
  it("shows only Run when not running", () => {
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    expect(screen.getByRole("button", { name: /run/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /cancel/i })).toBeNull();
  });

  it("shows only Cancel when running", () => {
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: true,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    expect(screen.getByRole("button", { name: /cancel/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /run/i })).toBeNull();
  });
});

describe("RunControls – Run disabled reasons (accessible)", () => {
  it("marks Run aria-disabled and describes the no-items reason", () => {
    useJobStore.setState({
      draft: {
        items: [],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    const run = screen.getByRole("button", { name: /run/i });
    expect(run.getAttribute("aria-disabled")).toBe("true");
    expect(runReasonText(run)).toMatch(/add at least one item/i);
    expect(run.getAttribute("title")).toMatch(/add at least one item/i);
  });

  it("describes the no-output-dir reason when items present but outputDir null", () => {
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    const run = screen.getByRole("button", { name: /run/i });
    expect(run.getAttribute("aria-disabled")).toBe("true");
    expect(runReasonText(run)).toMatch(/choose an output directory/i);
    expect(run.getAttribute("aria-describedby")).toBe("run-disabled-reason");
    expect(run.getAttribute("title")).toMatch(/choose an output directory/i);
  });

  it("marks Run aria-disabled with the template reason in Zip mode", () => {
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    const run = screen.getByRole("button", { name: /run/i });
    expect(run.getAttribute("aria-disabled")).toBe("true");
    expect(runReasonText(run)).toMatch(/set a naming template/i);
    expect(run.getAttribute("title")).toMatch(/set a naming template/i);
  });

  it("is not aria-disabled and has no reason when ready", () => {
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: "photo_{n}",
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    const run = screen.getByRole("button", { name: /run/i });
    expect(run.getAttribute("aria-disabled")).toBeNull();
    expect(run.getAttribute("aria-describedby")).toBeNull();
    expect(run.getAttribute("title")).toBeNull();
  });
});

describe("RunControls – Run action guard", () => {
  it("does NOT call runJob when Run is clicked while disabled (no items)", async () => {
    const runJob = vi.fn();
    useJobStore.setState({
      draft: {
        items: [],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
      runJob,
    });
    const user = userEvent.setup();
    render(<RunControls />);
    await user.click(screen.getByRole("button", { name: /run/i }));
    expect(runJob).not.toHaveBeenCalled();
  });

  it("calls runJob when ready", async () => {
    const runJob = vi.fn();
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: "photo_{n}",
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
      runJob,
    });
    const user = userEvent.setup();
    render(<RunControls />);
    await user.click(screen.getByRole("button", { name: /run/i }));
    expect(runJob).toHaveBeenCalledTimes(1);
  });

  it("does NOT call runJob when Enter is pressed while Run is disabled", async () => {
    const runJob = vi.fn();
    useJobStore.setState({
      draft: {
        items: [],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
      runJob,
    });
    const user = userEvent.setup();
    render(<RunControls />);
    const run = screen.getByRole("button", { name: /run/i });
    run.focus();
    await user.keyboard("{Enter}");
    expect(runJob).not.toHaveBeenCalled();
  });

  it("keeps Run focusable while disabled (aria-disabled, not native disabled)", () => {
    useJobStore.setState({
      draft: {
        items: [],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    const run = screen.getByRole("button", {
      name: /run/i,
    }) as HTMLButtonElement;
    expect(run.disabled).toBe(false);
  });

  it("does NOT call runJob when disabled for the no-output-dir reason", async () => {
    const runJob = vi.fn();
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
      runJob,
    });
    const user = userEvent.setup();
    render(<RunControls />);
    await user.click(screen.getByRole("button", { name: /run/i }));
    expect(runJob).not.toHaveBeenCalled();
  });

  it("does NOT call runJob when items are empty even if outputDir is set", async () => {
    // items === 0 is checked before outputDir in runUnavailableReason; this test
    // targets that guard path directly (outputDir present so only the item count
    // condition fires).
    const runJob = vi.fn();
    useJobStore.setState({
      draft: {
        items: [],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
      runJob,
    });
    const user = userEvent.setup();
    render(<RunControls />);
    await user.click(screen.getByRole("button", { name: /run/i }));
    expect(runJob).not.toHaveBeenCalled();
  });
});

describe("RunControls – ReadinessChip", () => {
  it("shows 'Add files' chip when idle with no items", () => {
    useJobStore.setState({
      draft: {
        items: [],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    expect(screen.getByText("Add files")).toBeTruthy();
  });

  it("shows 'Choose a destination' chip when idle with items but no outputDir", () => {
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    expect(screen.getByText("Choose a destination")).toBeTruthy();
  });

  it("shows 'Ready' chip with an enabled Run button when idle and ready", () => {
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: "photo_{n}",
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    const chip = screen.getByText("Ready");
    expect(chip).toBeTruthy();
    const run = screen.getByRole("button", { name: /^run$/i });
    expect(run.hasAttribute("aria-disabled")).toBe(false);
    expect(run.hasAttribute("disabled")).toBe(false);
  });

  it("does NOT render the readiness chip when running (Cancel state)", () => {
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: true,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    expect(screen.queryByText("Ready")).toBeNull();
    expect(screen.queryByText("Add files")).toBeNull();
    expect(screen.queryByText("Choose a destination")).toBeNull();
  });
});

describe("RunControls – overwrite confirmation", () => {
  it("shows a confirm dialog instead of running when Folder+overwrite", async () => {
    const runJob = vi.fn();
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "folder",
        conflictPolicy: "overwrite",
      },
      running: false,
      error: null,
      summary: null,
      runJob,
    });
    const user = userEvent.setup();
    render(<RunControls />);
    await user.click(screen.getByRole("button", { name: /^run$/i }));
    // The job must not start until the user confirms.
    expect(runJob).not.toHaveBeenCalled();
    expect(screen.getByText(/overwrite existing folders\?/i)).toBeTruthy();
  });

  it("runs the job after confirming the overwrite", async () => {
    const runJob = vi.fn();
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "folder",
        conflictPolicy: "overwrite",
      },
      running: false,
      error: null,
      summary: null,
      runJob,
    });
    const user = userEvent.setup();
    render(<RunControls />);
    await user.click(screen.getByRole("button", { name: /^run$/i }));
    await user.click(
      screen.getByRole("button", { name: /overwrite and run/i }),
    );
    expect(runJob).toHaveBeenCalledTimes(1);
  });

  it("does not run the job when the overwrite confirmation is cancelled", async () => {
    const runJob = vi.fn();
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "folder",
        conflictPolicy: "overwrite",
      },
      running: false,
      error: null,
      summary: null,
      runJob,
    });
    const user = userEvent.setup();
    render(<RunControls />);
    await user.click(screen.getByRole("button", { name: /^run$/i }));
    await user.click(screen.getByRole("button", { name: /^cancel$/i }));
    expect(runJob).not.toHaveBeenCalled();
  });

  it("runs immediately without a dialog for non-overwrite policies", async () => {
    const runJob = vi.fn();
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "folder",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
      runJob,
    });
    const user = userEvent.setup();
    render(<RunControls />);
    await user.click(screen.getByRole("button", { name: /^run$/i }));
    expect(runJob).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/overwrite existing folders\?/i)).toBeNull();
  });

  it("does not confirm overwrite in zip mode even if policy is overwrite", async () => {
    const runJob = vi.fn();
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: "photo_{n}",
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "overwrite",
      },
      running: false,
      error: null,
      summary: null,
      runJob,
    });
    const user = userEvent.setup();
    render(<RunControls />);
    await user.click(screen.getByRole("button", { name: /^run$/i }));
    expect(runJob).toHaveBeenCalledTimes(1);
  });
});

describe("RunControls – reset action moved out", () => {
  // The reset action (Clear / New batch) has moved to the queue toolbar in the
  // right canvas, so RunControls must no longer render it in any state.
  it("does not render the Clear action when idle with items", () => {
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    // Run still anchors the row; the reset action is gone.
    expect(screen.getByRole("button", { name: /^run$/i })).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /clear|new batch/i }),
    ).toBeNull();
  });

  it("does not render the New batch action when a summary is present", () => {
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: {
        succeeded: [1],
        skipped: [],
        cancelled: [],
        failed: [],
        results: [],
      },
    });
    render(<RunControls />);
    expect(
      screen.queryByRole("button", { name: /clear|new batch/i }),
    ).toBeNull();
  });

  it("does not render the reset action while running", () => {
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: true,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    expect(
      screen.queryByRole("button", { name: /clear|new batch/i }),
    ).toBeNull();
  });
});

describe("RunControls – Cancel button", () => {
  it("does not render Cancel when not running", () => {
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: false,
      error: null,
      summary: null,
    });
    render(<RunControls />);
    expect(screen.queryByRole("button", { name: /cancel/i })).toBeNull();
  });

  it("renders Cancel and calls cancelJob when running", async () => {
    const cancelJob = vi.fn();
    useJobStore.setState({
      draft: {
        items: [ITEM],
        namingTemplate: null,
        startNumber: 1,
        outputDir: "/out",
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      running: true,
      error: null,
      summary: null,
      cancelJob,
    });
    const user = userEvent.setup();
    render(<RunControls />);
    const cancel = screen.getByRole("button", {
      name: /cancel/i,
    }) as HTMLButtonElement;
    expect(cancel).toBeTruthy();
    await user.click(cancel);
    expect(cancelJob).toHaveBeenCalledTimes(1);
  });
});
