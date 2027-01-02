import { describe, expect, it } from "vitest";

import {
  canvasToolbar,
  tallyOutcomes,
  type OutcomeTally,
  type ToolbarAction,
  type ToolbarActionId,
  type ToolbarEmphasis,
  type ToolbarInput,
  type ToolbarModel,
} from "./canvas-toolbar";

const queued: ToolbarInput = {
  phase: "queued",
  itemCount: 4,
  readiness: "ready",
  outputMode: "zip",
  hasOutputDir: true,
  overallPercent: null,
  overallEtaMs: null,
  tally: null,
};

const zero: OutcomeTally = {
  succeeded: 0,
  skipped: 0,
  cancelled: 0,
  failed: 0,
};

describe("tallyOutcomes", () => {
  it("starts all four counts at zero", () => {
    expect(tallyOutcomes([])).toEqual(zero);
  });

  it("counts repeated outcomes independently of result order", () => {
    expect(
      tallyOutcomes([
        { status: "failed" },
        { status: "skipped" },
        { status: "succeeded" },
        { status: "cancelled" },
        { status: "skipped" },
      ]),
    ).toEqual({ succeeded: 1, skipped: 2, cancelled: 1, failed: 1 });
  });
});

function action(
  id: ToolbarActionId,
  emphasis: ToolbarEmphasis,
  disabled = false,
): ToolbarAction {
  return { id, emphasis, disabled };
}

describe("canvasToolbar", () => {
  it("offers Add and a disabled Run for an empty queue", () => {
    expect(
      canvasToolbar({
        ...queued,
        phase: "empty",
        itemCount: 0,
        readiness: "add-files",
      }),
    ).toEqual({
      title: "Queue",
      detail: "0",
      hint: "Add files",
      actions: [action("add", "default"), action("run", "primary", true)],
      showOverallProgress: false,
    } satisfies ToolbarModel);
  });

  it("shows zero and disables Run after Clear even if the queue still reports ready", () => {
    expect(
      canvasToolbar({
        ...queued,
        phase: "empty",
        itemCount: 4,
        readiness: "ready",
      }),
    ).toEqual({
      title: "Queue",
      detail: "0",
      hint: null,
      actions: [action("add", "default"), action("run", "primary", true)],
      showOverallProgress: false,
    } satisfies ToolbarModel);
  });

  it("enables Run without a hint when ready", () => {
    expect(canvasToolbar(queued)).toEqual({
      title: "Queue",
      detail: "4",
      hint: null,
      actions: [
        action("clear", "quiet"),
        action("add", "default"),
        action("run", "primary"),
      ],
      showOverallProgress: false,
    });
  });

  it("explains why Run is disabled without a destination", () => {
    const model = canvasToolbar({
      ...queued,
      readiness: "choose-destination",
      hasOutputDir: false,
    });
    expect(model.hint).toBe("Choose a destination");
    expect(model.actions).toEqual([
      action("clear", "quiet"),
      action("add", "default"),
      action("run", "primary", true),
    ]);
  });

  it("shows progress, formatted ETA and Cancel for a single zip task", () => {
    expect(
      canvasToolbar({
        ...queued,
        phase: "running",
        itemCount: 1,
        readiness: "choose-destination",
        overallPercent: 46,
        overallEtaMs: 65000,
      }),
    ).toEqual({
      title: "Archiving",
      detail: "1 item · 46% · ETA 1m 5s",
      hint: null,
      actions: [action("cancel", "default")],
      showOverallProgress: true,
    });
  });

  it("shows only the item count before the first extraction event", () => {
    const model = canvasToolbar({
      ...queued,
      phase: "running",
      outputMode: "folder",
    });
    expect(model.title).toBe("Extracting");
    expect(model.detail).toBe("4 items");
  });

  it("shows '1 item' before the first progress event", () => {
    const model = canvasToolbar({
      ...queued,
      phase: "running",
      itemCount: 1,
      overallPercent: null,
    });
    expect(model.detail).toBe("1 item");
  });

  it("distinguishes zero progress from no event", () => {
    expect(
      canvasToolbar({ ...queued, phase: "running", overallPercent: 0 }).detail,
    ).toBe("4 items · 0% · ETA —");
  });

  it("totals the tally and omits zero outcomes", () => {
    expect(
      canvasToolbar({
        ...queued,
        phase: "results",
        readiness: "choose-destination",
        tally: { ...zero, succeeded: 3, failed: 1 },
      }),
    ).toEqual({
      title: "4 archives",
      detail: "3 succeeded · 1 failed",
      hint: null,
      actions: [action("newBatch", "quiet"), action("openFolder", "primary")],
      showOverallProgress: false,
    });
  });

  it("uses ledger order and keeps New batch quiet without an output directory", () => {
    const model = canvasToolbar({
      ...queued,
      phase: "results",
      hasOutputDir: false,
      tally: { succeeded: 3, skipped: 1, cancelled: 1, failed: 1 },
    });
    expect(model.title).toBe("6 archives");
    expect(model.detail).toBe(
      "3 succeeded · 1 no change · 1 cancelled · 1 failed",
    );
    expect(model.actions).toEqual([action("newBatch", "quiet")]);
  });

  it("omits the detail for an empty tally", () => {
    const model = canvasToolbar({ ...queued, phase: "results", tally: zero });
    expect(model.title).toBe("0 archives");
    expect(model.detail).toBeNull();
  });
});
