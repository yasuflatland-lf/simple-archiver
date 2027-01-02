import type { PaneSeparatorProps } from "@/hooks/usePaneResize";
import { cn } from "@/lib/utils";

interface Props extends PaneSeparatorProps {
  /** True while a drag is in progress — renders the active highlight. */
  isDragging: boolean;
}

/**
 * The draggable divider between the left rail and the right canvas. A centered
 * hairline appears on hover and stays highlighted throughout a drag.
 *
 * Keyboard interaction is intentionally omitted: the separator is not focusable.
 * It is a non-focusable structural divider (role=separator + aria-orientation +
 * aria-label), so it carries no aria-value* properties — those would imply an
 * operable window-splitter widget the user cannot focus or adjust.
 */
export function PaneSeparator({ isDragging, ...separatorProps }: Props) {
  return (
    <div
      {...separatorProps}
      data-testid="pane-separator"
      data-dragging={isDragging ? "true" : undefined}
      className={cn(
        "relative w-1.5 shrink-0 cursor-col-resize touch-none select-none after:absolute after:inset-y-0 after:left-1/2 after:w-px after:-translate-x-1/2 after:transition-colors after:duration-150 motion-reduce:after:transition-none",
        isDragging ? "after:bg-signal" : "hover:after:bg-line-strong",
      )}
    />
  );
}
