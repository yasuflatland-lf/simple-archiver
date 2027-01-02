import { Plus } from "lucide-react";
import { Fragment, type KeyboardEvent, useState } from "react";

import { AddMenu } from "@/components/AddMenu";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Progress } from "@/components/ui/progress";
import { useGlobalShortcuts } from "@/hooks/useGlobalShortcuts";
import { useRunAction } from "@/hooks/useRunAction";
import { canvasPhase } from "@/lib/canvas-phase";
import {
  canvasToolbar,
  tallyOutcomes,
  type ToolbarActionId,
} from "@/lib/canvas-toolbar";
import { conflictPolicyCopy } from "@/lib/conflict-policy";
import { progressPercent } from "@/lib/format";
import { currentPlatform } from "@/lib/platform";
import { matchShortcut, shortcutLabel } from "@/lib/shortcuts";
import {
  addFilesViaDialog,
  addFoldersViaDialog,
  openDirectory,
  runOrReportError,
} from "@/store/job-actions";
import { useJobStore } from "@/store/jobStore";

const CLEAR_CONFIG = {
  title: "Clear the queue?",
  description:
    "This removes all queued items. Your destination and naming are kept.",
  confirmLabel: "Clear",
  cancelLabel: "Cancel",
};

const variants = {
  primary: "default",
  default: "outline",
  quiet: "ghost",
} as const;
const labels: Record<ToolbarActionId, string> = {
  clear: "Clear",
  add: "Add",
  run: "Run",
  cancel: "Cancel",
  newBatch: "New batch",
  openFolder: "Open folder",
};
const RUN_REASON_ID = "run-disabled-reason";

export function CanvasToolbar({ draggable }: { draggable?: boolean }) {
  const { items, outputMode, outputDir } = useJobStore((s) => s.draft);
  const running = useJobStore((s) => s.running);
  const cleared = useJobStore((s) => s.cleared);
  const summary = useJobStore((s) => s.summary);
  const progress = useJobStore((s) => s.progress);
  const reset = useJobStore((s) => s.reset);
  const clearResults = useJobStore((s) => s.clearResults);
  const run = useRunAction();
  const { confirmTitle, confirmDescription } = conflictPolicyCopy(outputMode);
  const [clearOpen, setClearOpen] = useState(false);

  const itemCount = items.length;
  const phase = canvasPhase({
    itemCount,
    running,
    hasSummary: summary !== null,
    cleared,
  });
  const platform = currentPlatform();
  const runEnabled = phase === "queued" && run.canRun;
  useGlobalShortcuts({
    platform,
    handlers: {
      run: () => {
        // The modal Add menu traps focus and blocks the overwrite dialog.
        if (document.querySelector('[role="menu"]')) return;
        run.requestRun();
      },
      addFiles: addFilesViaDialog,
      addFolders: addFoldersViaDialog,
    },
    enabled: {
      run: runEnabled,
      addFiles: phase !== "running",
      addFolders: phase !== "running",
    },
  });
  function onAddKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (
      !runEnabled ||
      event.defaultPrevented ||
      matchShortcut(event, platform) !== "run"
    )
      return;
    // Radix consumes modified Enter before the document shortcut can handle it.
    event.preventDefault();
    if (event.repeat || event.nativeEvent.isComposing) return;
    if (document.querySelector('[aria-modal="true"]')) return;
    run.requestRun();
  }

  const runTitle =
    run.disabledReason || `Run (${shortcutLabel("run", platform)})`;
  const overallPercent =
    progress === null
      ? null
      : progressPercent(
          progress.overall.bytesDone,
          progress.overall.bytesTotal,
        );
  const { title, detail, hint, actions, showOverallProgress } = canvasToolbar({
    phase,
    itemCount,
    outputMode,
    readiness: run.readiness,
    hasOutputDir: outputDir !== null,
    overallPercent,
    overallEtaMs: progress?.overallEtaMs ?? null,
    tally: summary ? tallyOutcomes(summary.results) : null,
  });

  const handlers = {
    clear: () => setClearOpen(true),
    run: run.requestRun,
    cancel: run.cancel,
    newBatch: () => runOrReportError(clearResults),
    openFolder: () => openDirectory(outputDir),
  };

  // Bare data-tauri-drag-region only reacts to direct hits, so the title box
  // that fills the bar's free space needs it too. Leave buttons and text unmarked.
  return (
    <>
      <header
        data-tauri-drag-region={draggable ? "" : undefined}
        aria-label="Queue actions"
        className="relative flex h-11 shrink-0 items-center gap-2 border-b border-line-subtle px-3"
      >
        <div
          data-tauri-drag-region={draggable ? "" : undefined}
          className="flex min-w-0 flex-auto items-center gap-2 whitespace-nowrap"
        >
          <span className="truncate text-[13px] font-ui">{title}</span>
          {detail && (
            <span className="truncate text-xs text-ink-muted">{detail}</span>
          )}
        </div>
        <span
          className="sr-only"
          aria-live="polite"
        >{`${title} ${detail ?? ""}`}</span>
        {hint && (
          <span
            id={RUN_REASON_ID}
            className="min-w-0 shrink-[999] truncate text-xs text-ink-muted"
          >
            {hint}
          </span>
        )}
        {actions.map(({ id, emphasis, disabled }, index) => {
          const button = (
            <Button
              type="button"
              variant={variants[emphasis]}
              size="sm"
              aria-disabled={disabled || undefined}
              aria-describedby={disabled ? RUN_REASON_ID : undefined}
              title={id === "run" ? runTitle : undefined}
              onKeyDown={id === "add" ? onAddKeyDown : undefined}
              onClick={disabled || id === "add" ? undefined : handlers[id]}
            >
              {id === "add" && <Plus aria-hidden="true" />}
              {labels[id]}
            </Button>
          );
          return (
            <Fragment key={id}>
              {actions[index - 1]?.emphasis === "quiet" &&
                emphasis !== "quiet" && (
                  <span
                    aria-hidden="true"
                    className="h-4 w-px shrink-0 bg-line-strong"
                  />
                )}
              {id === "add" ? <AddMenu>{button}</AddMenu> : button}
            </Fragment>
          );
        })}
        {showOverallProgress && (
          <Progress
            aria-label="Overall progress"
            value={overallPercent}
            className="absolute inset-x-0 bottom-0"
          />
        )}
      </header>
      <ConfirmDialog
        {...CLEAR_CONFIG}
        open={clearOpen}
        onConfirm={() => {
          setClearOpen(false);
          void reset();
        }}
        onCancel={() => setClearOpen(false)}
      />
      <ConfirmDialog
        open={run.confirmOpen}
        title={confirmTitle}
        description={confirmDescription}
        confirmLabel="Overwrite and run"
        cancelLabel="Cancel"
        onConfirm={run.confirmOverwrite}
        onCancel={run.dismissOverwrite}
      />
    </>
  );
}
