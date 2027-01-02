import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Profiler } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { defaultColumnWidths, gridTemplate } from "@/lib/list-columns";
import { resetJobStore, useJobStore } from "@/store/jobStore";

import { TaskRow } from "./TaskRow";

const template = gridTemplate(defaultColumnWidths());

function renderRow(index: number) {
  render(<TaskRow index={index} template={template} showBar />);
}

describe("TaskRow", () => {
  beforeEach(() => resetJobStore());

  it("renders the sequence number, basename, kind, and preview name", () => {
    useJobStore.setState({
      draft: {
        items: [
          {
            path: "/home/user/archive.rar",
            kind: "rar",
            outputStem: "archive",
          },
        ],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      previewNames: ["out_001.zip"],
    });
    renderRow(0);
    expect(screen.getByText("01")).toBeTruthy();
    expect(screen.getByText("archive.rar")).toBeTruthy();
    expect(screen.getByLabelText("Archive")).toBeTruthy();
    expect(screen.getByRole("gridcell", { name: "out_001.zip" })).toBeTruthy();
  });

  it("labels a zip item as an archive", () => {
    useJobStore.setState({
      draft: {
        items: [
          {
            path: "/home/user/archive.zip",
            kind: "zip" as const,
            outputStem: "archive",
          },
        ],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      previewNames: ["out_001.zip"],
    });
    renderRow(0);
    expect(screen.getByLabelText("Archive")).toBeTruthy();
    expect(screen.getByTitle("/home/user/archive.zip").textContent).toBe(
      "archive.zip",
    );
  });

  it("only re-renders the row whose progress changes", () => {
    const progress = (done: number) => ({
      overall: { bytesDone: done + 5, bytesTotal: 20 },
      overallEtaMs: null,
      perTask: [done, 5].map((bytesDone, taskId) => ({
        taskId,
        bytesDone,
        bytesTotal: 10,
        etaMs: null,
      })),
      elapsedMs: 1000,
    });
    useJobStore.setState((state) => ({
      draft: {
        ...state.draft,
        items: ["a", "b"].map((name) => ({
          path: name,
          kind: "folder" as const,
          outputStem: name,
        })),
      },
      running: true,
      progress: progress(2),
    }));
    const onRender = vi.fn();
    render(
      <>
        <Profiler id="a" onRender={onRender}>
          <TaskRow index={0} template={template} showBar />
        </Profiler>
        <Profiler id="b" onRender={onRender}>
          <TaskRow index={1} template={template} showBar />
        </Profiler>
      </>,
    );
    onRender.mockClear();
    act(() => useJobStore.setState({ progress: progress(3) }));
    expect(onRender.mock.calls.map(([id]) => id)).toEqual(["a"]);
  });

  it("shows a live progress bar while running", () => {
    useJobStore.setState({
      draft: {
        items: [{ path: "/a.rar", kind: "rar", outputStem: "a" }],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      previewNames: ["out1.zip"],
      running: true,
      progress: {
        overall: { bytesDone: 5, bytesTotal: 10 },
        overallEtaMs: 12000,
        perTask: [{ taskId: 1, bytesDone: 5, bytesTotal: 10, etaMs: 12000 }],
        elapsedMs: 1000,
      },
    });
    renderRow(0);
    expect(screen.getByRole("progressbar")).toBeTruthy();
  });

  it("renders a delete button labelled with the row's basename", () => {
    useJobStore.setState({
      draft: {
        items: [
          {
            path: "/home/user/archive.rar",
            kind: "rar",
            outputStem: "archive",
          },
        ],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      previewNames: ["out_001.zip"],
    });
    renderRow(0);

    const remove = screen.getByRole("button", {
      name: "Remove archive.rar from queue",
    });
    expect(remove).toBeTruthy();
  });

  it("calls removeItem with the row index when the delete button is clicked", async () => {
    const removeItem = vi.fn().mockResolvedValue(undefined);
    useJobStore.setState({
      draft: {
        items: [
          { path: "/a.rar", kind: "rar", outputStem: "a" },
          {
            path: "/home/user/archive.rar",
            kind: "rar",
            outputStem: "archive",
          },
        ],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      previewNames: ["out_001.zip", "out_002.zip"],
      removeItem,
    });

    const user = userEvent.setup();
    renderRow(1);

    await user.click(
      screen.getByRole("button", { name: "Remove archive.rar from queue" }),
    );

    expect(removeItem).toHaveBeenCalledWith(1);
  });

  it("selects the row when a non-interactive cell is clicked", () => {
    const selectItem = vi.fn();
    useJobStore.setState({
      draft: {
        items: [
          {
            path: "/home/user/archive.rar",
            kind: "rar",
            outputStem: "archive",
          },
        ],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      previewNames: ["out_001.zip"],
      selectItem,
    });
    renderRow(0);

    fireEvent.click(screen.getByText("archive.rar"));

    expect(selectItem).toHaveBeenCalledWith(0, { meta: false, shift: false });
  });

  it("passes the Cmd/Ctrl and Shift modifiers from the click", () => {
    const selectItem = vi.fn();
    useJobStore.setState({
      draft: {
        items: [
          {
            path: "/home/user/archive.rar",
            kind: "rar",
            outputStem: "archive",
          },
        ],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      previewNames: ["out_001.zip"],
      selectItem,
    });
    renderRow(0);

    fireEvent.click(screen.getByText("archive.rar"), {
      ctrlKey: true,
      shiftKey: true,
    });

    expect(selectItem).toHaveBeenCalledWith(0, { meta: true, shift: true });
  });

  it("does not select the row when the delete button is clicked", async () => {
    const selectItem = vi.fn();
    const removeItem = vi.fn().mockResolvedValue(undefined);
    useJobStore.setState({
      draft: {
        items: [
          {
            path: "/home/user/archive.rar",
            kind: "rar",
            outputStem: "archive",
          },
        ],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      previewNames: ["out_001.zip"],
      selectItem,
      removeItem,
    });
    const user = userEvent.setup();
    renderRow(0);

    await user.click(
      screen.getByRole("button", { name: "Remove archive.rar from queue" }),
    );

    expect(removeItem).toHaveBeenCalledWith(0);
    expect(selectItem).not.toHaveBeenCalled();
  });

  it("does not select the row while a job is running", () => {
    const selectItem = vi.fn();
    useJobStore.setState({
      draft: {
        items: [
          {
            path: "/home/user/archive.rar",
            kind: "rar",
            outputStem: "archive",
          },
        ],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      previewNames: ["out_001.zip"],
      running: true,
      progress: {
        overall: { bytesDone: 0, bytesTotal: 0 },
        overallEtaMs: null,
        perTask: [],
        elapsedMs: 0,
      },
      selectItem,
    });
    renderRow(0);

    fireEvent.click(screen.getByText("archive.rar"));

    expect(selectItem).not.toHaveBeenCalled();
  });

  it("marks the row aria-selected when its index is in the selection", () => {
    useJobStore.setState({
      draft: {
        items: [
          {
            path: "/home/user/archive.rar",
            kind: "rar",
            outputStem: "archive",
          },
        ],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      previewNames: ["out_001.zip"],
      selectedIndices: [0],
    });
    renderRow(0);

    expect(screen.getByRole("row").getAttribute("aria-selected")).toBe("true");
  });

  it("is not aria-selected when its index is not in the selection", () => {
    useJobStore.setState({
      draft: {
        items: [
          {
            path: "/home/user/archive.rar",
            kind: "rar",
            outputStem: "archive",
          },
        ],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      previewNames: ["out_001.zip"],
      selectedIndices: [],
    });
    renderRow(0);

    expect(screen.getByRole("row").getAttribute("aria-selected")).toBe("false");
  });

  it("hides the delete button while a job is running", () => {
    useJobStore.setState({
      draft: {
        items: [
          {
            path: "/home/user/archive.rar",
            kind: "rar",
            outputStem: "archive",
          },
        ],
        namingTemplate: null,
        startNumber: 1,
        outputDir: null,
        outputMode: "zip",
        conflictPolicy: "autoRename",
      },
      previewNames: ["out_001.zip"],
      running: true,
      progress: {
        overall: { bytesDone: 0, bytesTotal: 0 },
        overallEtaMs: null,
        perTask: [],
        elapsedMs: 0,
      },
    });
    renderRow(0);

    expect(screen.queryByRole("button")).toBeNull();
  });
});
