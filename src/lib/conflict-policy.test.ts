import { describe, expect, it } from "vitest";

import {
  conflictPolicyCopy,
  requiresOverwriteConfirm,
} from "./conflict-policy";

describe("requiresOverwriteConfirm", () => {
  it.each([
    ["overwrite", true],
    ["autoRename", false],
    ["skip", false],
  ] as const)("returns the expected result for %s", (policy, expected) => {
    expect(requiresOverwriteConfirm(policy)).toBe(expected);
  });
});

describe("conflictPolicyCopy", () => {
  it("returns folder labels and confirmation text", () => {
    expect(conflictPolicyCopy("folder")).toEqual({
      railLabel: "If a folder exists",
      groupLabel: "If a folder already exists",
      confirmTitle: "Overwrite existing folders?",
      confirmDescription:
        "Overwrite removes any existing destination folder before extracting. This cannot be undone.",
    });
  });

  it("returns ZIP labels and confirmation text", () => {
    expect(conflictPolicyCopy("zip")).toEqual({
      railLabel: "If a ZIP exists",
      groupLabel: "If a ZIP already exists",
      confirmTitle: "Overwrite existing ZIP files?",
      confirmDescription:
        "Overwrite removes any existing ZIP file with the same name before writing the new one. This cannot be undone.",
    });
  });
});
