import type { OutputMode } from "@/bindings/OutputMode";
import type { CanvasPhase } from "@/lib/canvas-phase";
import { formatEta } from "@/lib/format";
import { type Readiness, readinessHint } from "@/lib/readiness";
import { type TaskOutcome, statusVisual } from "@/lib/status";

export type ToolbarActionId =
  | "clear"
  | "add"
  | "run"
  | "cancel"
  | "newBatch"
  | "openFolder";

export type ToolbarEmphasis = "primary" | "default" | "quiet";

export interface ToolbarAction {
  id: ToolbarActionId;
  emphasis: ToolbarEmphasis;
  disabled: boolean;
}

export type OutcomeTally = Record<TaskOutcome, number>;

export interface ToolbarInput {
  phase: CanvasPhase;
  itemCount: number;
  readiness: Readiness;
  outputMode: OutputMode;
  hasOutputDir: boolean;
  /** 0-100, or null before the first progress event. */
  overallPercent: number | null;
  overallEtaMs: number | null;
  /** Null unless phase is "results". */
  tally: OutcomeTally | null;
}

export interface ToolbarModel {
  title: string;
  /** Secondary text right after the title. Null when there is none. */
  detail: string | null;
  /** Why Run is unavailable. Null when Run is available or not shown. */
  hint: string | null;
  /** Left to right. The last action is the right-most button. */
  actions: ToolbarAction[];
  showOverallProgress: boolean;
}

export function tallyOutcomes(
  results: readonly { status: TaskOutcome }[],
): OutcomeTally {
  const tally: OutcomeTally = {
    succeeded: 0,
    skipped: 0,
    cancelled: 0,
    failed: 0,
  };
  for (const { status } of results) tally[status]++;
  return tally;
}

const OUTCOME_ORDER: TaskOutcome[] = [
  "succeeded",
  "skipped",
  "cancelled",
  "failed",
];

export function canvasToolbar(input: ToolbarInput): ToolbarModel {
  const {
    phase,
    itemCount,
    readiness,
    outputMode,
    overallPercent,
    overallEtaMs,
  } = input;
  switch (phase) {
    case "empty":
    case "queued": {
      const actions: ToolbarAction[] = [];
      if (phase === "queued") {
        actions.push({ id: "clear", emphasis: "quiet", disabled: false });
      }
      actions.push(
        { id: "add", emphasis: "default", disabled: false },
        {
          id: "run",
          emphasis: "primary",
          disabled: phase === "empty" || readiness !== "ready",
        },
      );
      return {
        title: "Queue",
        detail: phase === "empty" ? "0" : String(itemCount),
        hint: readinessHint(readiness) || null,
        actions,
        showOverallProgress: false,
      };
    }
    case "running": {
      const itemLabel = `${itemCount} ${itemCount === 1 ? "item" : "items"}`;
      return {
        title: outputMode === "zip" ? "Archiving" : "Extracting",
        detail:
          overallPercent === null
            ? itemLabel
            : `${itemLabel} · ${overallPercent}% · ETA ${formatEta(overallEtaMs)}`,
        hint: null,
        actions: [{ id: "cancel", emphasis: "default", disabled: false }],
        showOverallProgress: true,
      };
    }
    case "results": {
      const tally = input.tally ?? tallyOutcomes([]);
      const total = OUTCOME_ORDER.reduce(
        (sum, status) => sum + tally[status],
        0,
      );
      const detail = OUTCOME_ORDER.filter((status) => tally[status] > 0)
        .map(
          (status) =>
            `${tally[status]} ${statusVisual(status).label.toLowerCase()}`,
        )
        .join(" · ");
      const actions: ToolbarAction[] = [
        { id: "newBatch", emphasis: "quiet", disabled: false },
      ];
      if (input.hasOutputDir) {
        actions.push({
          id: "openFolder",
          emphasis: "primary",
          disabled: false,
        });
      }
      return {
        title: `${total} archives`,
        detail: detail || null,
        hint: null,
        actions,
        showOverallProgress: false,
      };
    }
  }
}
