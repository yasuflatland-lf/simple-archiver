import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, it, expect, vi } from "vitest";

import type { ListColumnMeasurer } from "./list-measure";
import { type BoundaryProps, useListColumns } from "./useListColumns";

afterEach(() => {
  vi.unstubAllGlobals();
});

function setup() {
  const measure = vi.fn<ListColumnMeasurer["measure"]>().mockReturnValue(140);
  const measurer = { measure };
  function Harness() {
    const containerRef = useRef<HTMLDivElement>(null);
    const columns = useListColumns({ containerRef, measurer });
    const props: BoundaryProps = columns.getBoundaryProps("output");
    return (
      <div ref={containerRef}>
        <div {...props} data-dragging={columns.dragging} />
        <output data-progress={columns.showInlineProgress}>
          {JSON.stringify(columns.widths)}
        </output>
        <button type="button" onClick={columns.fitAll}>
          Fit
        </button>
      </div>
    );
  }
  render(<Harness />);
  const handle = screen.getByRole("separator");
  const result = screen.getByRole("status");
  function drag(delta: number) {
    fireEvent.pointerDown(handle, { clientX: 300, pointerId: 7 });
    fireEvent.pointerMove(handle, {
      clientX: 300 + delta,
      buttons: 1,
      pointerId: 7,
    });
    fireEvent.pointerUp(handle, { pointerId: 7 });
  }
  return {
    handle,
    measure,
    drag,
    result,
    widths: () => JSON.parse(result.textContent!),
    fit: () => fireEvent.click(screen.getByRole("button")),
  };
}

it("captures the pointer, expands to the left and clamps to the right", () => {
  const { handle, drag, widths, result } = setup();
  expect(widths()).toEqual({ output: 160, status: 132 });
  expect(result.dataset.progress).toBe("true");
  handle.setPointerCapture = vi.fn();
  drag(-40);
  expect(handle.setPointerCapture).toHaveBeenCalledWith(7);
  expect(widths().output).toBe(200);
  expect(handle.dataset.dragging).toBeUndefined();
  drag(200);
  expect(widths().output).toBe(80);
});

it("fits only unpinned columns until double-click measures and unpins", () => {
  const { drag, widths, fit, measure, handle } = setup();
  drag(-40);
  fit();
  expect(widths()).toEqual({ output: 200, status: 148 });
  fireEvent.doubleClick(handle);
  expect(widths().output).toBe(148);
  measure.mockReturnValue(170);
  fit();
  expect(widths().output).toBe(178);
});

it("preserves widths and pins when measurement fails", () => {
  const { drag, widths, fit, measure, handle } = setup();
  drag(-40);
  measure.mockReturnValue(null);
  fireEvent.doubleClick(handle);
  fit();
  expect(widths()).toEqual({ output: 200, status: 132 });
  measure.mockReturnValue(140);
  fit();
  expect(widths().output).toBe(200);
});

it.each(["pointercancel", "lostpointercapture", "pointermove"])(
  "ends a drag on %s without buttons and ignores later moves",
  (event) => {
    const { handle, widths } = setup();
    fireEvent.pointerDown(handle, { clientX: 300 });
    expect(handle.dataset.dragging).toBe("output");
    fireEvent(
      handle,
      new PointerEvent(event, { bubbles: true, clientX: 250, buttons: 0 }),
    );
    expect(handle.dataset.dragging).toBeUndefined();
    fireEvent.pointerMove(handle, { clientX: 200, buttons: 1 });
    expect(widths().output).toBe(160);
  },
);

it("hides progress at 430px and starts dragging from the fitted width", () => {
  let resize: (width: number) => void;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: ResizeObserverCallback) {
        resize = (width) =>
          callback(
            [
              {
                contentRect: new DOMRect(0, 0, width, 100),
              } as ResizeObserverEntry,
            ],
            this,
          );
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  const { result, widths, drag } = setup();
  act(() => resize(430));
  expect(result.dataset.progress).toBe("false");
  act(() => resize(550));
  expect(result.dataset.progress).toBe("true");
  expect(widths().output).toBe(136);
  drag(20);
  expect(widths().output).toBe(116);
});
