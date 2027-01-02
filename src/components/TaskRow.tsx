import { ChevronDown, ChevronUp, X } from "lucide-react";
import { memo, type MouseEvent } from "react";
import { useShallow } from "zustand/react/shallow";

import { ListRow } from "@/components/list/ListRow";
import { RunningStatus } from "@/components/list/RowStatus";
import { useReorderAnimationRow } from "@/components/reorder-animation";
import { useReorderRow } from "@/components/reorder-dnd";
import { Button } from "@/components/ui/button";
import { basename } from "@/lib/path";
import { useJobStore } from "@/store/jobStore";

// Keep disabled buttons as pointer targets so presses cannot select or drag the row.
const ACTION_BUTTON_CLASS =
  "size-[18px] disabled:pointer-events-auto disabled:hover:bg-transparent disabled:hover:text-ink-muted";

interface TaskRowProps {
  index: number;
  template: string;
  showBar: boolean;
}

function TaskRowImpl({ index, template, showBar }: TaskRowProps) {
  // Progress ticks rebuild every perTask entry. Select only scalars and stable
  // actions so unchanged rows compare equal even with fresh object references.
  const row = useJobStore(
    useShallow((s) => {
      const item = s.draft.items[index];
      // While running, this row's own per-task entry drives the live bar.
      // Narrow it to scalars so a tick that does not change this row's bytes
      // leaves the slice value-equal.
      const live = s.running ? (s.progress?.perTask[index] ?? null) : null;
      return {
        // Flatten the row's own item to scalars. `exists` preserves the
        // undefined-item guard without returning the item object itself.
        exists: item !== undefined,
        path: item?.path ?? "",
        kind: item?.kind ?? "folder",
        previewName: s.previewNames[index] ?? "",
        running: s.running,
        hasLive: live !== null,
        liveBytesDone: live?.bytesDone ?? null,
        liveBytesTotal: live?.bytesTotal ?? null,
        liveEtaMs: live?.etaMs ?? null,
        isFirst: index === 0,
        isLast: index === s.draft.items.length - 1,
        // A flat boolean: only this row re-renders when its own selected state
        // flips, leaving the rest of the list untouched.
        isSelected: s.selectedIndices.includes(index),
        // Stable action reference, safe for the shallow compare.
        removeItem: s.removeItem,
        // Stable action reference, safe for the shallow compare.
        selectItem: s.selectItem,
      };
    }),
  );

  // Drag-and-drop reorder wiring. The dragged/drop-target flags re-render this
  // row during an active drag only; a drag never overlaps a running job, so
  // this does not interact with the per-tick render isolation above.
  const dnd = useReorderRow(index);

  // Both reorder paths (these buttons and the drag drop) route through the
  // animated reorder so the slide + settle highlight fire identically;
  // `justMoved` flags this row right after it landed. `animatedMoveSelected`
  // shifts the whole selection when this row is part of a multi-row selection.
  const { animatedReorder, animatedMoveSelected, justMoved } =
    useReorderAnimationRow(index);

  if (!row.exists) return null;

  // Move this row one slot in `direction`, or — when it belongs to a multi-row
  // selection — move the whole selection together. The selection is read at
  // click time so it stays out of the per-tick render-isolation selector above.
  const onMove = (direction: "up" | "down") => {
    const selected = useJobStore.getState().selectedIndices;
    if (selected.length > 1 && selected.includes(index)) {
      void animatedMoveSelected(direction);
    } else {
      void animatedReorder(index, direction === "up" ? index - 1 : index + 1);
    }
  };

  // Select this row on click. The action buttons keep
  // their own behavior, so clicks originating from a control are ignored; only
  // a click on the row body selects. Selection is disabled while running, where
  // the positional progress arrays must stay fixed. A click is distinct from a
  // drag: the row-body drag only arms past a small move threshold, so a plain
  // click still selects.
  const onRowClick = (event: MouseEvent<HTMLDivElement>) => {
    if (row.running) return;
    if ((event.target as HTMLElement).closest("button")) return;
    row.selectItem(index, {
      meta: event.metaKey || event.ctrlKey,
      shift: event.shiftKey,
    });
  };

  const source = basename(row.path);
  const rowClassName = [
    // The whole row is a drag surface; show grab at rest, grabbing mid-drag.
    dnd.enabled && (dnd.isDraggingAny ? "cursor-grabbing" : "cursor-grab"),
    dnd.isDragging && "row-dragging",
    // While a drag is active, suppress text selection and stop touch-scroll from
    // hijacking the gesture. Applied only mid-drag so the list stays scrollable
    // and filenames stay selectable at rest.
    dnd.isDraggingAny && "select-none touch-none",
    // A one-shot accent fade on the row that was just moved, so the eye lands on
    // where it settled. Kept under prefers-reduced-motion (the slide is not).
    justMoved && "row-settle",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <ListRow
      {...dnd.rowProps}
      onClick={onRowClick}
      selected={row.isSelected}
      data-row-index={index}
      data-just-moved={justMoved || undefined}
      data-dragging={dnd.isDragging || undefined}
      data-drop-edge={dnd.dropEdge ?? undefined}
      aria-roledescription="draggable item"
      className={rowClassName}
      template={template}
      ordinal={String(index + 1).padStart(2, "0")}
      kind={row.kind === "folder" ? "folder" : "archive"}
      source={source}
      sourceTitle={row.path}
      output={row.previewName}
      status={
        row.hasLive ? (
          <RunningStatus
            bytesDone={row.liveBytesDone ?? 0}
            bytesTotal={row.liveBytesTotal ?? 0}
            etaMs={row.liveEtaMs}
            showBar={showBar}
          />
        ) : undefined
      }
      actions={
        !row.running ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={ACTION_BUTTON_CLASS}
              aria-label="Move up"
              disabled={row.isFirst}
              onClick={() => onMove("up")}
            >
              <ChevronUp aria-hidden="true" className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={ACTION_BUTTON_CLASS}
              aria-label="Move down"
              disabled={row.isLast}
              onClick={() => onMove("down")}
            >
              <ChevronDown aria-hidden="true" className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={ACTION_BUTTON_CLASS}
              aria-label={`Remove ${source} from queue`}
              onClick={() => row.removeItem(index)}
            >
              <X aria-hidden="true" className="size-3.5" />
            </Button>
          </>
        ) : undefined
      }
    />
  );
}

export const TaskRow = memo(TaskRowImpl);
