import type { Platform } from "@/lib/platform";

export type ShortcutId = "run" | "addFiles" | "addFolders";

export interface KeyStroke {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

export function matchShortcut(
  stroke: KeyStroke,
  platform: Platform,
): ShortcutId | null {
  const { key, metaKey, ctrlKey, shiftKey, altKey } = stroke;
  if (
    altKey ||
    metaKey !== (platform === "mac") ||
    ctrlKey !== (platform === "other")
  )
    return null;

  switch (key.toLowerCase()) {
    case "enter":
      return shiftKey ? null : "run";
    case "o":
      return shiftKey ? "addFolders" : "addFiles";
    default:
      return null;
  }
}

const LABELS: Record<ShortcutId, Record<Platform, string>> = {
  run: { mac: "⌘↵", other: "Ctrl+Enter" },
  addFiles: { mac: "⌘O", other: "Ctrl+O" },
  addFolders: { mac: "⌘⇧O", other: "Ctrl+Shift+O" },
};

export function shortcutLabel(id: ShortcutId, platform: Platform): string {
  return LABELS[id][platform];
}
