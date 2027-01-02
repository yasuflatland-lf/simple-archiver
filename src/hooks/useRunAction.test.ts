import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DraftSnapshot } from "@/bindings/DraftSnapshot";
import { resetJobStore, useJobStore } from "@/store/jobStore";

import { useRunAction } from "./useRunAction";

function setup(overrides: Partial<DraftSnapshot> = {}) {
  const runJob = vi.fn();
  const cancelJob = vi.fn();
  useJobStore.setState({
    draft: {
      items: [{ path: "/a.rar", kind: "rar", outputStem: "a" }],
      outputDir: "/out",
      namingTemplate: "archive",
      startNumber: 1,
      outputMode: "zip",
      conflictPolicy: "autoRename",
      ...overrides,
    },
    runJob,
    cancelJob,
  });
  const { result } = renderHook(useRunAction);
  return { result, runJob, cancelJob };
}

describe("useRunAction", () => {
  beforeEach(resetJobStore);

  it("blocks an empty queue even when requestRun is called directly", () => {
    const { result, runJob } = setup({ items: [] });
    expect(result.current.canRun).toBe(false);
    expect(result.current.readiness).toBe("add-files");
    expect(result.current.disabledReason).toBe("Add at least one item");
    act(() => result.current.requestRun());
    expect(runJob).not.toHaveBeenCalled();
  });

  it("waits for confirmation before overwriting ZIP files", () => {
    const { result, runJob } = setup({ conflictPolicy: "overwrite" });
    expect(result.current.canRun).toBe(true);
    expect(result.current.disabledReason).toBe("");
    act(() => result.current.requestRun());
    expect(result.current.confirmOpen).toBe(true);
    expect(runJob).not.toHaveBeenCalled();
    act(() => result.current.confirmOverwrite());
    expect(runJob).toHaveBeenCalledOnce();
    expect(result.current.confirmOpen).toBe(false);
  });

  it.each(["autoRename", "skip"] as const)(
    "starts a Re-archive job immediately with %s",
    (conflictPolicy) => {
      const { result, runJob } = setup({ conflictPolicy });
      act(() => result.current.requestRun());
      expect(result.current.confirmOpen).toBe(false);
      expect(runJob).toHaveBeenCalledOnce();
    },
  );

  it("starts a Folder job immediately with automatic renaming", () => {
    const { result, runJob } = setup({ outputMode: "folder" });
    act(() => result.current.requestRun());
    expect(runJob).toHaveBeenCalledOnce();
  });

  const overwrite = {
    outputMode: "folder",
    conflictPolicy: "overwrite",
    namingTemplate: null,
  } as const;

  it("waits for confirmation before overwriting folders", () => {
    const { result, runJob } = setup(overwrite);
    act(() => result.current.requestRun());
    expect(result.current.confirmOpen).toBe(true);
    expect(runJob).not.toHaveBeenCalled();
    act(() => result.current.confirmOverwrite());
    expect(runJob).toHaveBeenCalledOnce();
    expect(result.current.confirmOpen).toBe(false);
  });

  it("dismisses the confirmation without starting the job", () => {
    const { result, runJob } = setup(overwrite);
    act(() => result.current.requestRun());
    act(() => result.current.dismissOverwrite());
    expect(result.current.confirmOpen).toBe(false);
    expect(runJob).not.toHaveBeenCalled();
  });

  it("forwards cancellation to the store", () => {
    const { result, cancelJob } = setup();
    act(() => result.current.cancel());
    expect(cancelJob).toHaveBeenCalledOnce();
  });
});
