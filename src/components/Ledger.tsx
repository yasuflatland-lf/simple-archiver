import { Check, Copy } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";

import type { ProgressEvent } from "@/bindings/ProgressEvent";
import type { TaskResultDto } from "@/bindings/TaskResultDto";
import { ListBoundaries } from "@/components/list/ListBoundaries";
import { ListRow, type RowKind } from "@/components/list/ListRow";
import { OutcomeStatus } from "@/components/list/RowStatus";
import { useListColumns } from "@/components/list/useListColumns";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";
import { ROW_PADDING_LEFT } from "@/lib/list-columns";
import { basename } from "@/lib/path";
import { copyText } from "@/lib/reveal";
import { statusVisual, type TaskOutcome } from "@/lib/status";
import { runOrReportError } from "@/store/job-actions";
import { useJobStore } from "@/store/jobStore";

// How long the "Copied" popup stays before it fades out and is removed. Mirrors
// the copied-pop animation duration in App.css so the node is dropped just as the
// fade completes.
const COPIED_HINT_MS = 1500;

// Outcome groups render in action-first order: failures first so the rows a user
// must act on lead; successes last.
const GROUP_ORDER: TaskOutcome[] = [
  "failed",
  "cancelled",
  "skipped",
  "succeeded",
];

/**
 * Look up a finished task's total byte size from the last progress snapshot,
 * keyed by task id. Returns null when no matching per-task entry is available
 * so the row can omit the size gracefully (size is best-effort, never blocking).
 */
function sizeForTask(
  taskId: number,
  progress: ProgressEvent | null,
): string | null {
  const entry = progress?.perTask.find((t) => t.taskId === taskId);
  if (entry === undefined) return null;
  // The terminal total is the produced file size; render it on its own scale.
  return formatBytes(entry.bytesTotal, entry.bytesTotal);
}

interface LedgerEntry {
  index: number;
  result: TaskResultDto;
  kind: RowKind;
  source: string;
  sourceTitle: string;
  output: string | null;
  size: string | null;
}

interface LedgerRowProps {
  entry: LedgerEntry;
  template: string;
  copiedNonce: number | null;
  onCopy: (taskId: number, outputPath: string) => void;
}

/** A read-only result can still offer Copy when a failed task has a target path. */
function LedgerRow({ entry, template, copiedNonce, onCopy }: LedgerRowProps) {
  const { index, result, kind, source, sourceTitle, output, size } = entry;
  return (
    <ListRow
      template={template}
      ordinal={String(index + 1).padStart(2, "0")}
      kind={kind}
      source={source}
      sourceTitle={sourceTitle}
      output={output}
      status={
        <OutcomeStatus
          outcome={result.status}
          size={size}
          reason={result.reason}
        />
      }
      // WebKit may leave the button unfocused after a click. Keep the popup visible.
      className={
        copiedNonce !== null ? "[&>:last-child]:opacity-100" : undefined
      }
      actions={
        output !== null && (
          <div className="relative flex">
            <Button
              variant="ghost"
              size="icon"
              className="size-[18px]"
              aria-label={`Copy path of ${result.outputName}`}
              onClick={() => onCopy(result.taskId, result.outputPath)}
            >
              <Copy aria-hidden="true" className="size-3.5" />
            </Button>
            {copiedNonce !== null && (
              <span
                key={copiedNonce}
                aria-hidden="true"
                className="copied-popup pointer-events-none absolute right-full top-1/2 z-20 mr-1 flex -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-[6px] border border-line-strong bg-surface-popover px-2 py-1 text-[12px] font-ui text-ink"
              >
                <Check
                  aria-hidden="true"
                  className="size-3.5 text-status-success-foreground"
                />
                Copied
              </span>
            )}
          </div>
        )
      }
    />
  );
}

/** Group completed tasks by outcome, keeping the original job order within each group. */
export function Ledger() {
  const summary = useJobStore((s) => s.summary);
  const progress = useJobStore((s) => s.progress);
  const items = useJobStore((s) => s.draft.items);
  const containerRef = useRef<HTMLDivElement>(null);
  const columns = useListColumns({ containerRef });
  const { fitAll } = columns;
  useEffect(() => {
    fitAll();
  }, [fitAll]);

  // The task id whose row currently shows "Copied". `nonce` re-arms the dismiss
  // timer and re-announces on a repeat copy even when the same row is copied.
  const [copied, setCopied] = useState<{
    taskId: number;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    if (copied === null) return;
    const timer = setTimeout(() => setCopied(null), COPIED_HINT_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  if (summary === null) return null;

  const entries = summary.results.map((result, index): LedgerEntry => {
    const item = items[index];
    const sourceTitle = item?.path ?? "";
    return {
      index,
      result,
      kind: !item || item.kind === "folder" ? "folder" : "archive",
      source: basename(sourceTitle),
      sourceTitle,
      output: result.outputPath === "" ? null : result.outputName,
      size: sizeForTask(result.taskId, progress),
    };
  });
  const groups = GROUP_ORDER.map((outcome) => ({
    outcome,
    visual: statusVisual(outcome),
    rows: entries.filter((entry) => entry.result.status === outcome),
  })).filter((group) => group.rows.length > 0);

  const handleCopy = (taskId: number, outputPath: string) =>
    runOrReportError(async () => {
      await copyText(outputPath);
      setCopied((prev) => ({ taskId, nonce: (prev?.nonce ?? 0) + 1 }));
    });

  return (
    <>
      <div
        ref={containerRef}
        role="grid"
        aria-label="Results"
        className="relative"
      >
        <ListBoundaries columns={columns} />
        {/* Native row groups and cells require a table parent outside this ARIA grid. */}
        {/* oxlint-disable jsx-a11y/prefer-tag-over-role */}
        {groups.map(({ outcome, visual, rows }) => (
          <div key={outcome} role="rowgroup" aria-label={visual.label}>
            {groups.length > 1 && (
              <div
                role="row"
                className="flex h-[28px] items-center text-[12px] text-ink-muted"
                style={{ paddingLeft: ROW_PADDING_LEFT }}
              >
                <div role="gridcell">
                  {visual.label} {rows.length}
                </div>
              </div>
            )}
            {rows.map((entry) => (
              <LedgerRow
                key={entry.result.taskId}
                entry={entry}
                template={columns.template}
                copiedNonce={
                  copied?.taskId === entry.result.taskId ? copied.nonce : null
                }
                onCopy={handleCopy}
              />
            ))}
          </div>
        ))}
        {/* oxlint-enable jsx-a11y/prefer-tag-over-role */}
      </div>

      {/* Preserve the original announcement even when the grid omits a heading. */}
      <output aria-live="polite" aria-label="Run summary" className="sr-only">
        {groups.map(({ outcome, visual, rows }) => (
          <Fragment key={outcome}>
            <span aria-hidden="true">{visual.icon}</span>
            <span>{` ${visual.label} · ${rows.length}`}</span>
            {rows.map(({ index, source, output, result, size }) => (
              <Fragment key={result.taskId}>
                <span>{index + 1}</span>
                <span>{source}</span>
                <span aria-hidden="true">→</span>
                <span>{output ?? "—"}</span>
                <span>
                  {outcome === "failed" || outcome === "skipped"
                    ? result.reason
                    : size}
                </span>
              </Fragment>
            ))}
          </Fragment>
        ))}
      </output>

      {/* Visually-hidden, polite announcement of a successful copy. Keyed by nonce
          so a repeat copy re-announces even though the text is unchanged. */}
      {copied !== null && (
        <output key={copied.nonce} aria-live="polite" className="sr-only">
          Path was copied
        </output>
      )}
    </>
  );
}
