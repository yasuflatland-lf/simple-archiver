import * as React from "react";

import {
  clampColumnWidth,
  defaultColumnWidths,
  fitColumnWidths,
  gridTemplate,
  type ColumnWidths,
  type ResizableColumn,
} from "@/lib/list-columns";

import { domListMeasurer, type ListColumnMeasurer } from "./list-measure";

export interface BoundaryProps {
  role: "separator";
  "aria-orientation": "vertical";
  "aria-label": string;
  onPointerDown: (e: React.PointerEvent) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: (e: React.PointerEvent) => void;
  onPointerCancel: (e: React.PointerEvent) => void;
  onLostPointerCapture: (e: React.PointerEvent) => void;
  onDoubleClick: () => void;
}

export interface ListColumns {
  widths: ColumnWidths;
  template: string;
  showInlineProgress: boolean;
  dragging: ResizableColumn | null;
  getBoundaryProps: (column: ResizableColumn) => BoundaryProps;
  fitAll: () => void;
}

export function useListColumns({
  containerRef,
  measurer = domListMeasurer,
}: {
  containerRef: React.RefObject<HTMLElement | null>;
  measurer?: ListColumnMeasurer;
}): ListColumns {
  const [wanted, setWanted] = React.useState(defaultColumnWidths);
  const [available, setAvailable] = React.useState(0);
  const [dragging, setDragging] = React.useState<ResizableColumn | null>(null);
  const pinned = React.useRef(new Set<ResizableColumn>());
  const origin = React.useRef<{
    column: ResizableColumn;
    x: number;
    width: number;
  } | null>(null);

  React.useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) =>
      setAvailable(entry.contentRect.width),
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef]);

  const { widths, showInlineProgress } =
    available > 0
      ? fitColumnWidths(available, wanted)
      : { widths: wanted, showInlineProgress: true };

  const fitColumn = React.useCallback(
    (column: ResizableColumn) => {
      const container = containerRef.current;
      if (!container) return;
      const measured = measurer.measure(container, column);
      if (measured === null) return;
      const width = clampColumnWidth(column, measured + 8);
      pinned.current.delete(column);
      setWanted((prev) =>
        prev[column] === width ? prev : { ...prev, [column]: width },
      );
    },
    [containerRef, measurer],
  );

  const fitAll = React.useCallback(() => {
    for (const column of ["output", "status"] as const) {
      if (!pinned.current.has(column)) fitColumn(column);
    }
  }, [fitColumn]);

  function endDrag() {
    origin.current = null;
    setDragging(null);
  }

  function getBoundaryProps(column: ResizableColumn): BoundaryProps {
    return {
      role: "separator",
      "aria-orientation": "vertical",
      "aria-label": `Resize ${column} column`,
      onPointerDown(event) {
        event.preventDefault();
        origin.current = { column, x: event.clientX, width: widths[column] };
        setDragging(column);
        try {
          event.currentTarget.setPointerCapture?.(event.pointerId);
        } catch {
          // Origin-relative dragging still works without capture.
        }
      },
      onPointerMove(event) {
        const start = origin.current;
        if (start?.column !== column) return;
        if (event.buttons === 0) return endDrag();
        const width = clampColumnWidth(
          column,
          start.width - (event.clientX - start.x),
        );
        pinned.current.add(column);
        setWanted((prev) => ({ ...prev, [column]: width }));
      },
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onLostPointerCapture: endDrag,
      onDoubleClick: () => fitColumn(column),
    };
  }
  return {
    widths,
    template: gridTemplate(widths),
    showInlineProgress,
    dragging,
    getBoundaryProps,
    fitAll,
  };
}
