/**
 * The single source of truth for "can the user run a job yet?", derived purely
 * from draft state. The backend still owns the real validation; this is only
 * the UI's pre-run readiness gate.
 *
 * The toolbar hint and the Run tooltip use the same readiness value so
 * they explain the same blocker when several prerequisites are missing.
 */

import type { OutputMode } from "@/bindings/OutputMode";

import { isValidOutputDir } from "./output-dir-default";

/**
 * What the user still needs to do before a run is possible. `"ready"` is the
 * only state in which Run is enabled.
 */
export type Readiness =
  | "add-files"
  | "choose-destination"
  | "set-naming-template"
  | "ready";

/**
 * Mirror of JobDraft::build()'s preconditions. Checks run in the order the user
 * would fix them: items, then destination, then (Zip mode only) the template.
 * Folder mode names its output after the source, so it needs no template.
 */
export function readinessFor(
  itemCount: number,
  outputDir: string | null,
  outputMode: OutputMode,
  namingTemplate: string | null,
): Readiness {
  if (itemCount === 0) return "add-files";
  if (!isValidOutputDir(outputDir)) return "choose-destination";
  if (outputMode === "zip" && namingTemplate === null)
    return "set-naming-template";
  return "ready";
}

/**
 * Human-readable reason Run is unavailable, shown on hover and to assistive
 * technology. Empty string when ready (Run is enabled, so there is no reason).
 */
const RUN_UNAVAILABLE_REASON: Record<Readiness, string> = {
  "add-files": "Add at least one item",
  "choose-destination": "Choose an output directory",
  "set-naming-template": "Set a naming template",
  ready: "",
};

export function runUnavailableReason(readiness: Readiness): string {
  return RUN_UNAVAILABLE_REASON[readiness];
}

const READINESS_HINT: Record<Readiness, string> = {
  "add-files": "Add files",
  "choose-destination": "Choose a destination",
  "set-naming-template": "Set a name template",
  ready: "",
};

/** Short visible hint shown beside Run. Empty string when ready. */
export function readinessHint(readiness: Readiness): string {
  return READINESS_HINT[readiness];
}
