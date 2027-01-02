import { Check, CircleDot, Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useRunAction } from "@/hooks/useRunAction";
import type { Readiness } from "@/lib/readiness";
import { cn } from "@/lib/utils";
import { useJobStore } from "@/store/jobStore";

// Stable id linking the disabled Run button to its reason via aria-describedby.
const RUN_REASON_ID = "run-disabled-reason";

// Chip label for each pending readiness state. "ready" gets its own confirming
// branch in ReadinessChip, so it maps to an empty label here.
const READINESS_CHIP_LABEL: Record<Readiness, string> = {
  "add-files": "Add files",
  "choose-destination": "Choose a destination",
  "set-naming-template": "Set a name template",
  ready: "",
};

// Visual mirror of Run's disabled reason, placed immediately to the left of the
// Run button. Pending states nudge the user toward the next required action;
// "ready" confirms a run is possible. Only rendered in the idle state.
function ReadinessChip({ readiness }: { readiness: Readiness }) {
  if (readiness === "ready") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-status-success-foreground">
        <Check aria-hidden="true" className="size-3.5" />
        Ready
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-muted-foreground">
      <CircleDot aria-hidden="true" className="size-3.5" />
      {READINESS_CHIP_LABEL[readiness]}
    </span>
  );
}

/**
 * RunControls renders the queue's run row for the current state:
 *   - idle  (running === false): the readiness chip + Run grouped at the right
 *     edge.
 *   - active (running === true): Cancel only (Run is not in the DOM), kept at the
 *     right edge so the primary button does not jump when toggling Run↔Cancel.
 *
 * Both states anchor the primary button (Run / Cancel) at the right edge so it
 * never shifts position. The reset action (Clear / New batch) lives in the queue
 * toolbar in the right canvas, not here.
 *
 * Run retains full accessible-disabled semantics (aria-disabled / aria-describedby /
 * sr-only reason span / title / handler guard) so assistive technology can announce
 * why it is unavailable even before the user has filled in all required fields.
 */
export function RunControls() {
  const running = useJobStore((s) => s.running);
  const {
    readiness,
    disabledReason: runReason,
    canRun,
    requestRun: handleRun,
    confirmOpen,
    confirmOverwrite: handleConfirmOverwrite,
    dismissOverwrite: handleCancelOverwrite,
    cancel: handleCancel,
  } = useRunAction();
  const runDisabled = !canRun;

  if (running) {
    // Cancel sits at the right edge, where Run was, so the primary button keeps
    // its position across the Run↔Cancel toggle.
    return (
      <div className="flex items-center justify-end gap-2">
        <Button type="button" variant="outline" onClick={handleCancel}>
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <div className="flex items-center gap-2">
        <ReadinessChip readiness={readiness} />
        <Button
          type="button"
          variant="default"
          aria-disabled={runDisabled || undefined}
          aria-describedby={runDisabled ? RUN_REASON_ID : undefined}
          title={runReason || undefined}
          className={cn(runDisabled && "opacity-50")}
          onClick={handleRun}
        >
          <Play aria-hidden="true" />
          Run
        </Button>
        {runDisabled ? (
          <span id={RUN_REASON_ID} className="sr-only">
            {runReason}
          </span>
        ) : null}
      </div>
      <ConfirmDialog
        open={confirmOpen}
        title="Overwrite existing folders?"
        description="Overwrite removes any existing destination folder before extracting. This cannot be undone."
        confirmLabel="Overwrite and run"
        cancelLabel="Cancel"
        onConfirm={handleConfirmOverwrite}
        onCancel={handleCancelOverwrite}
      />
    </div>
  );
}
