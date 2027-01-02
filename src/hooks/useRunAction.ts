import * as React from "react";

import { requiresOverwriteConfirm } from "@/lib/conflict-policy";
import {
  type Readiness,
  readinessFor,
  runUnavailableReason,
} from "@/lib/readiness";
import { useJobStore } from "@/store/jobStore";

export interface RunAction {
  readiness: Readiness;
  /** Empty string when Run is available. */
  disabledReason: string;
  canRun: boolean;
  /** Starts the job, or opens the overwrite confirmation first when it is required. No-op when !canRun. */
  requestRun: () => void;
  /** True while the overwrite confirmation is open. */
  confirmOpen: boolean;
  confirmOverwrite: () => void;
  dismissOverwrite: () => void;
  cancel: () => void;
}

export function useRunAction(): RunAction {
  const itemCount = useJobStore((s) => s.draft.items.length);
  const outputDir = useJobStore((s) => s.draft.outputDir);
  const namingTemplate = useJobStore((s) => s.draft.namingTemplate);
  const outputMode = useJobStore((s) => s.draft.outputMode);
  const conflictPolicy = useJobStore((s) => s.draft.conflictPolicy);

  const [confirmOpen, setConfirmOpen] = React.useState(false);

  // Compute readiness once; derive the reason string from it so both the
  // Run button's accessible-disabled semantics and the ReadinessChip share
  // the same Readiness value without calling readinessFor twice.
  const readiness = readinessFor(
    itemCount,
    outputDir,
    outputMode,
    namingTemplate,
  );
  const disabledReason = runUnavailableReason(readiness);
  const canRun = disabledReason === "";

  function startRun() {
    useJobStore.getState().runJob();
  }

  function requestRun() {
    // Run uses aria-disabled instead of the native disabled attribute so it stays
    // focusable and AT can announce the reason. Guard clicks explicitly because
    // aria-disabled does not suppress them.
    if (!canRun) return;
    if (requiresOverwriteConfirm(outputMode, conflictPolicy)) {
      setConfirmOpen(true);
      return;
    }
    startRun();
  }

  function confirmOverwrite() {
    setConfirmOpen(false);
    startRun();
  }

  function dismissOverwrite() {
    setConfirmOpen(false);
  }

  function cancel() {
    useJobStore.getState().cancelJob();
  }

  return {
    readiness,
    disabledReason,
    canRun,
    requestRun,
    confirmOpen,
    confirmOverwrite,
    dismissOverwrite,
    cancel,
  };
}
