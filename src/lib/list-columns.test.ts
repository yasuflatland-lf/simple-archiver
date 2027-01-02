import { describe, expect, it } from "vitest";

import {
  ACTIONS_WIDTH,
  COLUMN_GAP,
  type ColumnSpec,
  type ColumnWidths,
  type FittedColumns,
  ICON_WIDTH,
  INDEX_WIDTH,
  LIST_COLUMNS,
  LIST_FIXED_WIDTH,
  ROW_PADDING_LEFT,
  ROW_PADDING_RIGHT,
  type ResizableColumn,
  SOURCE_MIN_WIDTH,
  clampColumnWidth,
  defaultColumnWidths,
  fitColumnWidths,
  gridTemplate,
} from "./list-columns";

describe("list layout", () => {
  it("reserves fixed tracks, gaps and padding separately from the source", () => {
    expect(INDEX_WIDTH).toBe(16);
    expect(ICON_WIDTH).toBe(14);
    expect(ACTIONS_WIDTH).toBe(56);
    expect(COLUMN_GAP).toBe(10);
    expect(ROW_PADDING_LEFT).toBe(16);
    expect(ROW_PADDING_RIGHT).toBe(10);
    expect(LIST_FIXED_WIDTH).toBe(162);
    expect(SOURCE_MIN_WIDTH).toBe(120);
  });

  it("defines the resize limits and initial widths", () => {
    const specs: Record<ResizableColumn, ColumnSpec> = {
      output: { defaultWidth: 160, minWidth: 80, maxWidth: 800 },
      status: { defaultWidth: 132, minWidth: 72, maxWidth: 800 },
    };
    expect(LIST_COLUMNS).toEqual(specs);
    expect(defaultColumnWidths()).toEqual({ output: 160, status: 132 });
  });

  it("places output and status after the flexible source track", () => {
    expect(gridTemplate({ output: 160, status: 132 })).toBe(
      "16px 14px minmax(120px, 1fr) 160px 132px 56px",
    );
    expect(gridTemplate({ output: 86, status: 99 })).toBe(
      "16px 14px minmax(120px, 1fr) 86px 99px 56px",
    );
  });
});

describe("clampColumnWidth", () => {
  it("rounds to pixels within the column limits", () => {
    expect(clampColumnWidth("output", 10)).toBe(80);
    expect(clampColumnWidth("output", 9999)).toBe(800);
    expect(clampColumnWidth("output", 150.6)).toBe(151);
  });

  it("falls back to the column default for NaN", () => {
    expect(clampColumnWidth("status", NaN)).toBe(132);
    expect(clampColumnWidth("output", NaN)).toBe(160);
  });
});

describe("fitColumnWidths", () => {
  const wanted: ColumnWidths = Object.freeze({ output: 160, status: 132 });

  it.each([800, 574])("keeps the requested widths at %ipx", (available) => {
    expect(fitColumnWidths(available, wanted)).toEqual({
      widths: wanted,
      showInlineProgress: true,
    });
  });

  it.each([500, 500.9])("shrinks output first at %fpx", (available) => {
    expect(fitColumnWidths(available, wanted)).toEqual({
      widths: { output: 86, status: 132 },
      showInlineProgress: true,
    });
  });

  it.each([460, 460.9])(
    "shrinks status after output reaches its minimum at %fpx",
    (available) => {
      expect(fitColumnWidths(available, wanted)).toEqual({
        widths: { output: 80, status: 98 },
        showInlineProgress: true,
      });
    },
  );

  it.each([
    [434, true],
    [430, false],
  ] as const)(
    "hides progress only when the minimum widths exceed %ipx of row space",
    (available, showInlineProgress) => {
      const expected: FittedColumns = {
        widths: { output: 80, status: 72 },
        showInlineProgress,
      };
      expect(fitColumnWidths(available, wanted)).toEqual(expected);
    },
  );

  it("clamps requested widths before allocating space", () => {
    expect(fitColumnWidths(1200, { output: 10, status: 9999 })).toEqual({
      widths: { output: 80, status: 800 },
      showInlineProgress: true,
    });
    expect(fitColumnWidths(1200, { output: 9999, status: 10 })).toEqual({
      widths: { output: 800, status: 72 },
      showInlineProgress: true,
    });
    expect(fitColumnWidths(500, { output: 160, status: 10 })).toEqual({
      widths: { output: 146, status: 72 },
      showInlineProgress: true,
    });
  });
});
