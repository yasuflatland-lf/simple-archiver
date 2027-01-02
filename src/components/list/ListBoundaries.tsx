import type * as React from "react";

import {
  ACTIONS_WIDTH,
  COLUMN_GAP,
  ROW_PADDING_RIGHT,
} from "@/lib/list-columns";

import type { ListColumns } from "./useListColumns";

export function ListBoundaries({
  columns,
}: {
  columns: ListColumns;
}): React.ReactElement {
  const { widths, dragging, getBoundaryProps } = columns;
  const status =
    ROW_PADDING_RIGHT +
    ACTIONS_WIDTH +
    COLUMN_GAP +
    widths.status +
    COLUMN_GAP / 2;
  const output = status + widths.output + COLUMN_GAP;
  return (
    <>
      {(["output", "status"] as const).map((column) => (
        <div
          key={column}
          {...getBoundaryProps(column)}
          data-dragging={dragging === column || undefined}
          className="group absolute inset-y-0 z-10 flex w-[9px] translate-x-1/2 cursor-col-resize touch-none select-none justify-center"
          style={{ right: column === "output" ? output : status }}
        >
          <span
            className={
              dragging === column
                ? "w-px bg-signal"
                : "w-px group-hover:bg-line-strong"
            }
          />
        </div>
      ))}
    </>
  );
}
