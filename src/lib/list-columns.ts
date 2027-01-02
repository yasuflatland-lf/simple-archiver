export type ResizableColumn = "output" | "status";

export interface ColumnSpec {
  defaultWidth: number;
  minWidth: number;
  maxWidth: number;
}

export const LIST_COLUMNS: Record<ResizableColumn, ColumnSpec> = {
  output: { defaultWidth: 160, minWidth: 80, maxWidth: 800 },
  status: { defaultWidth: 132, minWidth: 72, maxWidth: 800 },
};

/** Fixed track widths in px, and the horizontal chrome of a row. */
export const INDEX_WIDTH = 16;
export const ICON_WIDTH = 14;
export const ACTIONS_WIDTH = 56;
export const SOURCE_MIN_WIDTH = 120;
export const COLUMN_GAP = 10;
export const ROW_PADDING_LEFT = 16;
export const ROW_PADDING_RIGHT = 10;

// Six tracks leave five gaps.
/** Sum of every track that is not source, output or status, plus gaps and padding. */
export const LIST_FIXED_WIDTH =
  INDEX_WIDTH +
  ICON_WIDTH +
  ACTIONS_WIDTH +
  COLUMN_GAP * 5 +
  ROW_PADDING_LEFT +
  ROW_PADDING_RIGHT;

export type ColumnWidths = Record<ResizableColumn, number>;

export function defaultColumnWidths(): ColumnWidths {
  return {
    output: LIST_COLUMNS.output.defaultWidth,
    status: LIST_COLUMNS.status.defaultWidth,
  };
}

/** Rounds, then clamps to [minWidth, maxWidth]. NaN falls back to defaultWidth. */
export function clampColumnWidth(
  column: ResizableColumn,
  width: number,
): number {
  const { defaultWidth, minWidth, maxWidth } = LIST_COLUMNS[column];
  if (Number.isNaN(width)) return defaultWidth;
  return Math.max(minWidth, Math.min(maxWidth, Math.round(width)));
}

export interface FittedColumns {
  widths: ColumnWidths;
  /** False when the per-row progress bar must be hidden to make room. */
  showInlineProgress: boolean;
}

export function fitColumnWidths(
  available: number,
  wanted: ColumnWidths,
): FittedColumns {
  const budget = Math.floor(available - LIST_FIXED_WIDTH - SOURCE_MIN_WIDTH);
  let output = clampColumnWidth("output", wanted.output);
  let status = clampColumnWidth("status", wanted.status);

  if (output + status > budget) {
    output = Math.max(LIST_COLUMNS.output.minWidth, budget - status);
  }
  if (output + status > budget) {
    status = Math.max(LIST_COLUMNS.status.minWidth, budget - output);
  }

  return {
    widths: { output, status },
    showInlineProgress: output + status <= budget,
  };
}

/** CSS `grid-template-columns` value for a row. */
export function gridTemplate(widths: ColumnWidths): string {
  return `${INDEX_WIDTH}px ${ICON_WIDTH}px minmax(${SOURCE_MIN_WIDTH}px, 1fr) ${widths.output}px ${widths.status}px ${ACTIONS_WIDTH}px`;
}
