import type { ReactNode } from "react";

import { PaneSeparator } from "@/components/PaneSeparator";
import { PlatformContext } from "@/components/platform-context";
import { usePaneResize } from "@/hooks/usePaneResize";
import { currentPlatform, type Platform } from "@/lib/platform";
import { cn } from "@/lib/utils";

interface AppShellProps {
  /** Overrides the detected platform, mainly for tests. Defaults to `currentPlatform()`. */
  platform?: Platform;
  /** Content of the resizable left rail. */
  rail: ReactNode;
  /** Content of the canvas panel. */
  children: ReactNode;
}

/**
 * The canvas panel holds the toolbar, optional alert and scrolling work area.
 * The rail pane is user-resizable: a {@link PaneSeparator} between the two panes
 * drives {@link usePaneResize}, which owns the rail width (drag, double-click
 * reset, and persistence). While dragging, the body suppresses text selection
 * and shows the col-resize cursor across both panes.
 */
export function AppShell({
  rail,
  children,
  platform = currentPlatform(),
}: AppShellProps) {
  const { railWidth, isDragging, containerRef, separatorProps } =
    usePaneResize();
  return (
    <PlatformContext.Provider value={platform}>
      <div
        data-platform={platform}
        data-testid="app-shell"
        className="flex h-screen flex-col bg-surface-window text-ink"
      >
        <div
          ref={containerRef}
          data-testid="app-body"
          className={cn(
            "flex min-h-0 flex-1 flex-row overflow-hidden",
            isDragging && "cursor-col-resize select-none",
          )}
        >
          <div
            data-testid="rail-pane"
            className="flex min-h-0 shrink-0"
            style={{ width: `${railWidth}px` }}
          >
            {rail}
          </div>
          <PaneSeparator isDragging={isDragging} {...separatorProps} />
          <div className="my-2 mr-2 flex min-w-0 flex-1 overflow-hidden rounded-lg border border-line-subtle bg-surface-canvas">
            {children}
          </div>
        </div>
      </div>
    </PlatformContext.Provider>
  );
}
