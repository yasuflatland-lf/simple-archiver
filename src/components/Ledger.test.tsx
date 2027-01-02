import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { JobSummaryDto } from "@/bindings/JobSummaryDto";
import { resetJobStore, useJobStore } from "@/store/jobStore";

import { Ledger } from "./Ledger";

vi.mock("@/lib/archive");
vi.mock("@tauri-apps/plugin-clipboard-manager", () => ({ writeText: vi.fn() }));

const successes: JobSummaryDto = {
  succeeded: [10, 11],
  skipped: [],
  cancelled: [],
  failed: [],
  results: [
    {
      taskId: 10,
      outputName: "one.zip",
      outputPath: "/out/one.zip",
      status: "succeeded",
      reason: null,
    },
    {
      taskId: 11,
      outputName: "two.zip",
      outputPath: "/out/two.zip",
      status: "succeeded",
      reason: null,
    },
  ],
};
const failure = "unrar error: boom";
const mixed: JobSummaryDto = {
  ...successes,
  failed: [{ taskId: 12, reason: failure }],
  results: [
    ...successes.results,
    {
      taskId: 12,
      outputName: "three.zip",
      outputPath: "/out/three.zip",
      status: "failed",
      reason: failure,
    },
  ],
};
const skipReason = "Not an archive — nothing to extract";
const allOutcomes: JobSummaryDto = {
  ...mixed,
  skipped: [13],
  cancelled: [14],
  results: [
    ...mixed.results,
    {
      taskId: 13,
      outputName: "folder",
      outputPath: "",
      status: "skipped",
      reason: skipReason,
    },
    {
      taskId: 14,
      outputName: "five.zip",
      outputPath: "/out/five.zip",
      status: "cancelled",
      reason: null,
    },
  ],
};

beforeEach(() => {
  resetJobStore();
  vi.mocked(writeText).mockReset().mockResolvedValue(undefined);
});

function renderResults(summary = mixed) {
  useJobStore.setState({
    summary,
    draft: {
      ...useJobStore.getState().draft,
      items: (
        [
          { path: "/in/a.rar", kind: "rar", outputStem: "a" },
          { path: "/in/b.zip", kind: "zip", outputStem: "b" },
          { path: "/in/c.rar", kind: "rar", outputStem: "c" },
          { path: "/in/folder", kind: "folder", outputStem: "folder" },
          { path: "/in/e.rar", kind: "rar", outputStem: "e" },
        ] as const
      ).slice(0, summary.results.length),
    },
    progress: {
      overall: { bytesDone: 2048, bytesTotal: 2048 },
      elapsedMs: 0,
      overallEtaMs: null,
      perTask: [{ taskId: 10, bytesDone: 2048, bytesTotal: 2048, etaMs: null }],
    },
  });
  render(<Ledger />);
}

describe("Ledger", () => {
  it("preserves the exact Run summary text across all outcomes", () => {
    renderResults(allOutcomes);
    const summary = screen.getByRole("status", { name: "Run summary" });
    expect(summary.getAttribute("aria-live")).toBe("polite");
    expect(summary.textContent).toBe(
      "✗ Failed · 13c.rar→three.zipunrar error: boom" +
        "⚠ Cancelled · 15e.rar→five.zip" +
        "— No change · 14folder→—Not an archive — nothing to extract" +
        "✓ Succeeded · 21a.rar→one.zip2.0 / 2.0 KB2b.zip→two.zip",
    );
  });

  it("renders nothing before a job finishes", () => {
    expect(render(<Ledger />).container.firstChild).toBeNull();
  });

  it("groups failures before successes with counts and two resizable boundaries", () => {
    renderResults();
    const grid = within(screen.getByRole("grid", { name: "Results" }));
    const groups = grid.getAllByRole("rowgroup");
    expect(groups.map((group) => group.getAttribute("aria-label"))).toEqual([
      "Failed",
      "Succeeded",
    ]);
    expect(within(groups[0]).getAllByRole("row")[0].textContent).toBe(
      "Failed 1",
    );
    expect(within(groups[1]).getAllByRole("row")[0].textContent).toBe(
      "Succeeded 2",
    );
    expect(grid.queryByRole("columnheader")).toBeNull();
    expect(grid.getAllByRole("separator")).toHaveLength(2);
  });

  it("auto-fits the output and status columns to their content on mount", () => {
    const bounds = vi
      .spyOn(Element.prototype, "getBoundingClientRect")
      .mockReturnValue(new DOMRect(0, 0, 300, 0));
    try {
      renderResults();
      const row = screen.getByRole("row", { name: /a\.rar/ });
      expect(row.style.gridTemplateColumns).toContain("308px 308px");
    } finally {
      bounds.mockRestore();
    }
  });

  it("omits heading rows when all tasks succeeded", () => {
    renderResults(successes);
    const group = screen.getByRole("rowgroup", { name: "Succeeded" });
    expect(within(group).getAllByRole("row")).toHaveLength(2);
    expect(within(group).queryByText("Succeeded 2")).toBeNull();
  });

  it("keeps the original ordinal, separate names and full failure reason", () => {
    renderResults();
    const row = within(screen.getByRole("row", { name: /c\.rar/ }));
    const cells = row.getAllByRole("gridcell");
    expect(cells[0].textContent).toBe("03");
    expect(row.getByLabelText("Archive")).toBeTruthy();
    expect(cells[2].textContent).toBe("c.rar");
    expect(cells[2].title).toBe("/in/c.rar");
    expect(cells[3].textContent).toBe("three.zip");
    expect(within(cells[4]).getByText("✗")).toBeTruthy();
    expect(within(cells[4]).getByText(failure).title).toBe(failure);
  });

  it("shows a success mark and only the size matching each task id", () => {
    renderResults();
    const first = within(screen.getByRole("row", { name: /a\.rar/ }));
    expect(first.getByText("✓")).toBeTruthy();
    expect(first.getByText("2.0 / 2.0 KB")).toBeTruthy();
    const second = within(screen.getByRole("row", { name: /b\.zip/ }));
    expect(second.getByLabelText("Archive")).toBeTruthy();
    expect(second.getAllByRole("gridcell")[4].textContent).toBe("✓");
  });

  it("shows the No change mark and reason without an output or Copy when no path exists", () => {
    renderResults(allOutcomes);
    const group = within(screen.getByRole("rowgroup", { name: "No change" }));
    const row = within(group.getByRole("row", { name: /nothing to extract/ }));
    expect(row.getByLabelText("Folder")).toBeTruthy();
    expect(row.getAllByRole("gridcell")[3].textContent).toBe("");
    expect(row.getByText("—")).toBeTruthy();
    expect(row.getByText(skipReason)).toBeTruthy();
    expect(row.queryByRole("button")).toBeNull();
  });

  it("leaves batch actions to the toolbar and offers only Copy on rows with paths", () => {
    renderResults();
    expect(screen.queryByText(/archives/i)).toBeNull();
    expect(
      screen.queryByRole("button", { name: /open folder|clear|reveal/i }),
    ).toBeNull();
    for (const name of ["one.zip", "two.zip", "three.zip"]) {
      const row = screen.getByRole("row", { name: new RegExp(name) });
      expect(row.hasAttribute("aria-selected")).toBe(false);
      expect(row.hasAttribute("draggable")).toBe(false);
      expect(within(row).getAllByRole("button")).toHaveLength(1);
      expect(
        within(row).getByRole("button", { name: `Copy path of ${name}` }),
      ).toBeTruthy();
    }
  });

  it("copies a failed row's full path and confirms only beside its button for 1500ms", async () => {
    vi.useFakeTimers();
    try {
      renderResults();
      const row = within(screen.getByRole("row", { name: /c\.rar/ }));
      const button = row.getByRole("button", {
        name: "Copy path of three.zip",
      });
      await act(async () => {
        fireEvent.click(button);
      });
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText).toHaveBeenCalledWith("/out/three.zip");
      expect(screen.getByText("Path was copied")).toBeTruthy();
      const popup = screen.getByText("Copied");
      expect(popup.parentElement).toBe(button.parentElement);
      expect(popup.getAttribute("aria-hidden")).toBe("true");
      act(() => {
        vi.advanceTimersByTime(1499);
      });
      expect(row.getByText("Copied")).toBeTruthy();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.queryByText("Copied")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("reports clipboard errors to the store without confirming success", async () => {
    vi.mocked(writeText).mockRejectedValue(new Error("clipboard denied"));
    renderResults();
    await userEvent.click(
      screen.getByRole("button", { name: "Copy path of one.zip" }),
    );
    expect(useJobStore.getState().error).toBe("clipboard denied");
    expect(screen.queryByText("Copied")).toBeNull();
    expect(screen.queryByText("Path was copied")).toBeNull();
  });
});
