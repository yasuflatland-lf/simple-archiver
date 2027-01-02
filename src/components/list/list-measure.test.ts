import { it, expect, vi } from "vitest";

import { domListMeasurer } from "./list-measure";

it("returns null for missing or zero-width content", () => {
  const container = document.createElement("div");
  expect(domListMeasurer.measure(container, "output")).toBeNull();
  container.innerHTML = '<span data-list-measure="output"></span>';
  expect(domListMeasurer.measure(container, "output")).toBeNull();
});

it("rounds up the widest content in the requested column", () => {
  const container = document.createElement("div");
  for (const [column, width] of [
    ["status", 120.2],
    ["status", 90],
    ["output", 200],
  ] as const) {
    const span = document.createElement("span");
    span.dataset.listMeasure = column;
    vi.spyOn(span, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, width, 10),
    );
    container.append(span);
  }
  expect(domListMeasurer.measure(container, "status")).toBe(121);
});
