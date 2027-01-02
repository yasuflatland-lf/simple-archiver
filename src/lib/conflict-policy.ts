import type { ConflictPolicy } from "@/bindings/ConflictPolicy";
import type { OutputMode } from "@/bindings/OutputMode";

// Overwrite removes existing folders or ZIP files before writing new output.
export function requiresOverwriteConfirm(policy: ConflictPolicy): boolean {
  return policy === "overwrite";
}

interface ConflictPolicyCopy {
  // Visible heading above the selector.
  railLabel: string;
  // Accessible name of the radiogroup.
  groupLabel: string;
  confirmTitle: string;
  confirmDescription: string;
}

const copyByMode: Record<OutputMode, ConflictPolicyCopy> = {
  folder: {
    railLabel: "If a folder exists",
    groupLabel: "If a folder already exists",
    confirmTitle: "Overwrite existing folders?",
    confirmDescription:
      "Overwrite removes any existing destination folder before extracting. This cannot be undone.",
  },
  zip: {
    railLabel: "If a ZIP exists",
    groupLabel: "If a ZIP already exists",
    confirmTitle: "Overwrite existing ZIP files?",
    confirmDescription:
      "Overwrite removes any existing ZIP file with the same name before writing the new one. This cannot be undone.",
  },
};

export function conflictPolicyCopy(mode: OutputMode): ConflictPolicyCopy {
  return copyByMode[mode];
}
