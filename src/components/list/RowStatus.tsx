import type * as React from "react";

import { TONE_TEXT_CLASS } from "@/components/status-tone";
import { Progress } from "@/components/ui/progress";
import { formatBytes, formatEta, progressPercent } from "@/lib/format";
import { rowRunState } from "@/lib/row-run-state";
import { statusVisual, type TaskOutcome } from "@/lib/status";

export function RunningStatus(props: {
  bytesDone: number;
  bytesTotal: number;
  etaMs: number | null;
  showBar: boolean;
}): React.ReactElement {
  const { bytesDone, bytesTotal, etaMs, showBar } = props;
  switch (rowRunState(bytesDone, bytesTotal)) {
    case "pending":
      return <></>;
    case "finished":
      return (
        <span className="font-mono text-[12px] text-ink-muted">
          {formatBytes(bytesTotal, bytesTotal)}
        </span>
      );
    case "active":
      return (
        <span
          className="font-mono text-[12px]"
          title={formatBytes(bytesDone, bytesTotal).trimStart()}
        >
          {showBar && (
            <span className="mr-2 inline-block w-[48px] align-middle">
              <Progress
                aria-label="Task progress"
                value={progressPercent(bytesDone, bytesTotal)}
              />
            </span>
          )}
          {formatEta(etaMs)}
        </span>
      );
  }
}

export function OutcomeStatus(props: {
  outcome: TaskOutcome;
  size: string | null;
  reason: string | null;
}): React.ReactElement {
  const { outcome, size, reason } = props;
  const visual = statusVisual(outcome);
  return (
    <span className={TONE_TEXT_CLASS[visual.tone]}>
      {visual.icon}
      {outcome === "succeeded" ? (
        size !== null && (
          <span className="ml-1 font-mono text-[12px] text-ink-muted">
            {size}
          </span>
        )
      ) : (
        <span className="ml-1" title={reason ?? undefined}>
          {reason ?? visual.label}
        </span>
      )}
    </span>
  );
}
