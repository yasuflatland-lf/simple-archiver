import {
  useCallback,
  useEffect,
  useRef,
  type KeyboardEvent,
  type RefObject,
} from "react";

import { ListBoundaries } from "@/components/list/ListBoundaries";
import {
  type ListColumns,
  useListColumns,
} from "@/components/list/useListColumns";
import {
  ReorderAnimationProvider,
  useReorderAnimation,
} from "@/components/reorder-animation";
import {
  ReorderDndProvider,
  useIsReorderDragging,
} from "@/components/reorder-dnd";
import { TaskRow } from "@/components/TaskRow";
import { useQueueReorderKeys } from "@/hooks/useQueueReorderKeys";
import { useQueueSelectionKeys } from "@/hooks/useQueueSelectionKeys";
import { useScrollRowIntoView } from "@/hooks/useScrollRowIntoView";
import { useSelectedRowVisibility } from "@/hooks/useSelectedRowVisibility";
import { useJobStore } from "@/store/jobStore";

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function QueueBoundaries({ columns }: { columns: ListColumns }) {
  const dragging = useIsReorderDragging();
  return (
    <div style={dragging ? { pointerEvents: "none" } : undefined}>
      <ListBoundaries columns={columns} />
    </div>
  );
}

interface TaskListProps {
  /** The vertical scroller wrapping the queue; enables drag edge auto-scroll. */
  scrollContainerRef?: RefObject<HTMLElement | null>;
}

/** Rows subscribe to their own progress so ticks leave other rows alone. */
export function TaskList({ scrollContainerRef }: TaskListProps = {}) {
  const items = useJobStore((s) => s.draft.items);
  // The list ref is shared by the reorder animation (which measures rows for the
  // FLIP slide) and the column sizing (which measures cell content to auto-fit).
  const listRef = useRef<HTMLDivElement>(null);
  // Column widths are owned here so the hook state survives the empty-state
  // toggle below (the hook must run before any early return).
  const columns = useListColumns({ containerRef: listRef });
  const { fitAll } = columns;
  // Queue-scoped keyboard shortcuts (select all / delete / clear). Stable across
  // renders, so it is safe to call before the early return below.
  const onSelectionKeys = useQueueSelectionKeys();
  // Scrolls a given row into view. Declared before the two hooks below so both
  // can take it, and stable for stable refs so neither effect re-fires.
  const scrollRowIntoView = useScrollRowIntoView({
    listRef,
    scrollContainerRef,
  });
  const {
    animatedReorder,
    animatedMoveSelected,
    animatedMoveSelectedTo,
    justMovedIndex,
    liveMessage,
  } = useReorderAnimation(listRef, scrollRowIntoView);
  // Kept after useReorderAnimation, which React runs first because it runs
  // layout effects in declaration order. The two no longer compete: this hook
  // ignores every change that also swapped draft.items, which is exactly what a
  // move does, so a move's landing scroll is the only one that happens. The
  // order stays as the defensive arrangement — should both ever fire for one
  // render, the move's landing row (measured against the settled layout) is the
  // one that should win, and minimum-distance scrolling makes the loser a no-op.
  useSelectedRowVisibility(scrollRowIntoView);
  // Arrow keys move the selected row(s): a single selection routes through the
  // single animated reorder, a multi-row selection through the grouped shift, so
  // the slide/settle/announce match drag and the buttons either way.
  const onReorderKeys = useQueueReorderKeys(
    animatedReorder,
    animatedMoveSelected,
  );
  // One handler for the grid: the two hooks own disjoint keys (arrows vs
  // select-all/delete/clear), so the order is immaterial.
  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      onReorderKeys(event);
      onSelectionKeys(event);
    },
    [onReorderKeys, onSelectionKeys],
  );

  // Auto-fit columns to their content after the rows render, and again whenever
  // the item set changes (add / remove). Columns the user has manually resized
  // are left pinned by the hook; in environments without layout (jsdom) the
  // measurer reports nothing and this is a no-op, so widths stay at their default.
  useEffect(() => {
    fitAll();
  }, [items.length, fitAll]);

  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4 text-center">
        No items yet — add files or folders to begin.
      </p>
    );
  }

  return (
    <ReorderAnimationProvider
      animatedReorder={animatedReorder}
      animatedMoveSelected={animatedMoveSelected}
      animatedMoveSelectedTo={animatedMoveSelectedTo}
      justMovedIndex={justMovedIndex}
    >
      <ReorderDndProvider scrollContainerRef={scrollContainerRef}>
        {/* The selectable queue: role="grid" + aria-multiselectable + per-row
          aria-selected is the ARIA pattern for row selection, and makes this an
          interactive element so tabIndex/onKeyDown are valid. tabIndex makes it
          focusable — clicking a non-focusable row focuses this nearest focusable
          ancestor — which scopes the shortcuts here so they never hijack Cmd+A /
          Delete inside text inputs. */}
        <div
          ref={listRef}
          className="relative outline-none"
          role="grid"
          aria-label="Queue"
          aria-multiselectable
          aria-keyshortcuts="Control+A Meta+A Delete Backspace"
          tabIndex={0}
          data-testid="queue-region"
          onKeyDown={onKeyDown}
        >
          <QueueBoundaries columns={columns} />
          {items.map((_item, i) => (
            // rows are a positional, backend-ordered list with no per-row local state;
            // item paths may legitimately duplicate, so index keys are correct here.
            <TaskRow
              // oxlint-disable-next-line react/no-array-index-key
              key={i}
              index={i}
              template={columns.template}
              showBar={columns.showInlineProgress}
            />
          ))}
        </div>
      </ReorderDndProvider>
      {/* Polite, visually-hidden announcement of the last reorder. `output` has
          an implicit status (polite live) role; aria-live is kept explicit. */}
      <output data-testid="reorder-live" aria-live="polite" className="sr-only">
        {liveMessage}
      </output>
    </ReorderAnimationProvider>
  );
}
