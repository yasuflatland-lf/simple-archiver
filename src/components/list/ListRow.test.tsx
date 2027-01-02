import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { it, expect, vi } from "vitest";

import { defaultColumnWidths, gridTemplate } from "@/lib/list-columns";

import { ListRow, type ListRowProps, type RowKind } from "./ListRow";

function props(kind: RowKind): ListRowProps {
  return {
    ordinal: "01",
    kind,
    source: "input",
    sourceTitle: "/tmp/input",
    output: "out.zip",
    template: gridTemplate(defaultColumnWidths()),
  };
}

it("renders six ordered cells and labels the selected folder", () => {
  render(<ListRow {...props("folder")} selected status="Waiting" />);
  const row = screen.getByRole("row");
  expect(row.getAttribute("aria-selected")).toBe("true");
  const cells = within(row).getAllByRole("gridcell");
  expect(cells.map((cell) => cell.textContent)).toEqual([
    "01",
    "",
    "input",
    "out.zip",
    "Waiting",
    "",
  ]);
  expect(within(cells[1]).getByLabelText("Folder").tagName).toBe("svg");
  expect(cells[3].title).toBe("out.zip");
  expect(screen.getByText("out.zip").dataset.listMeasure).toBe("output");
  expect(screen.getByText("Waiting").dataset.listMeasure).toBe("status");
});

it("keeps an empty output cell, full source path and focusable actions", () => {
  const source = "a".repeat(300);
  const path = "/tmp/" + source;
  render(
    <ListRow
      {...props("archive")}
      source={source}
      sourceTitle={path}
      output={null}
      actions={<button type="button">Copy</button>}
    />,
  );
  expect(screen.getByRole("row").hasAttribute("aria-selected")).toBe(false);
  const cells = screen.getAllByRole("gridcell");
  expect(cells).toHaveLength(6);
  expect(within(cells[1]).getByLabelText("Archive")).toBeTruthy();
  expect(cells[2].title).toBe(path);
  expect(cells[3].textContent).toBe("");
  const button = within(cells[5]).getByRole("button", { name: "Copy" });
  button.focus();
  expect(document.activeElement).toBe(button);
});

it("forwards the ref, attributes, styles and handlers to the grid row", () => {
  const ref = createRef<HTMLDivElement>();
  const click = vi.fn();
  const down = vi.fn();
  const rowProps = props("folder");
  render(
    <ListRow
      {...rowProps}
      ref={ref}
      data-row-index={2}
      aria-roledescription="draggable item"
      style={{ opacity: 0.5 }}
      onClick={click}
      onPointerDown={down}
    />,
  );
  const row = screen.getByRole("row");
  expect(ref.current).toBe(row);
  expect(row.dataset.rowIndex).toBe("2");
  expect(row.getAttribute("aria-roledescription")).toBe("draggable item");
  expect(row.style.opacity).toBe("0.5");
  expect(row.style.gridTemplateColumns).toBe(rowProps.template);
  fireEvent.pointerDown(row);
  fireEvent.click(row);
  expect(down).toHaveBeenCalledOnce();
  expect(click).toHaveBeenCalledOnce();
});
