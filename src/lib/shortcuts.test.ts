import { describe, expect, it } from "vitest";

import type { Platform } from "./platform";
import {
  type KeyStroke,
  matchShortcut,
  type ShortcutId,
  shortcutLabel,
} from "./shortcuts";

const enter: KeyStroke = {
  key: "Enter",
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
};
const command = { ...enter, metaKey: true };
const control = { ...enter, ctrlKey: true };

describe("shortcuts", () => {
  const cases: [Platform, KeyStroke, ShortcutId, string][] = [
    ["mac", command, "run", "⌘↵"],
    ["mac", { ...command, key: "o" }, "addFiles", "⌘O"],
    ["mac", { ...command, key: "O", shiftKey: true }, "addFolders", "⌘⇧O"],
    ["other", control, "run", "Ctrl+Enter"],
    ["other", { ...control, key: "O" }, "addFiles", "Ctrl+O"],
    [
      "other",
      { ...control, key: "o", shiftKey: true },
      "addFolders",
      "Ctrl+Shift+O",
    ],
  ];

  it.each(cases)(
    "matches and labels %s %j as %s",
    (platform, stroke, id, label) => {
      expect(matchShortcut(stroke, platform)).toBe(id);
      expect(shortcutLabel(id, platform)).toBe(label);
      expect(matchShortcut({ ...stroke, altKey: true }, platform)).toBeNull();
    },
  );

  it("ignores case for Enter", () => {
    expect(matchShortcut({ ...command, key: "ENTER" }, "mac")).toBe("run");
  });

  it("rejects the other platform's modifier", () => {
    expect(matchShortcut(control, "mac")).toBeNull();
    expect(matchShortcut({ ...command, key: "O" }, "other")).toBeNull();
  });

  it.each(["mac", "other"] as const)(
    "rejects missing or combined modifiers on %s",
    (platform) => {
      expect(matchShortcut(enter, platform)).toBeNull();
      expect(matchShortcut({ ...command, ctrlKey: true }, platform)).toBeNull();
    },
  );

  it("rejects Shift+Enter and unrelated keys", () => {
    expect(matchShortcut({ ...command, shiftKey: true }, "mac")).toBeNull();
    expect(matchShortcut({ ...control, key: "x" }, "other")).toBeNull();
  });
});
