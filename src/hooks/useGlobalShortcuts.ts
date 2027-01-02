import { useEffect, useLayoutEffect, useRef } from "react";

import { currentPlatform, type Platform } from "@/lib/platform";
import { matchShortcut, type ShortcutId } from "@/lib/shortcuts";

export interface ShortcutHandlers {
  run: () => void;
  addFiles: () => void;
  addFolders: () => void;
}

export function useGlobalShortcuts(options: {
  handlers: ShortcutHandlers;
  /** Disabled shortcuts leave the default action untouched. */
  enabled: Record<ShortcutId, boolean>;
  platform?: Platform;
}): void {
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  }, [options]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      const {
        handlers,
        enabled,
        platform = currentPlatform(),
      } = latest.current;
      const id = matchShortcut(event, platform);
      if (id === null || !enabled[id]) return;
      event.preventDefault();
      handlers[id]();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
}
