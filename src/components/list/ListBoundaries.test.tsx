import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { it, expect } from "vitest";

import { ListBoundaries } from "./ListBoundaries";
import { useListColumns } from "./useListColumns";

function Grid() {
  const containerRef = useRef<HTMLDivElement>(null);
  const columns = useListColumns({ containerRef });
  return (
    <div ref={containerRef}>
      <ListBoundaries columns={columns} />
    </div>
  );
}

it("names both vertical separators and marks only the dragged one", () => {
  render(<Grid />);
  expect(screen.getAllByRole("separator")).toHaveLength(2);
  const output = screen.getByRole("separator", {
    name: "Resize output column",
  });
  const status = screen.getByRole("separator", {
    name: "Resize status column",
  });
  for (const handle of [output, status]) {
    expect(handle.getAttribute("aria-orientation")).toBe("vertical");
    expect(handle.hasAttribute("data-dragging")).toBe(false);
  }
  fireEvent.pointerDown(status, { clientX: 300 });
  expect(status.hasAttribute("data-dragging")).toBe(true);
  expect(output.hasAttribute("data-dragging")).toBe(false);
  fireEvent.pointerMove(status, { clientX: 280, buttons: 1 });
  expect(status.style.right).toBe("233px");
  expect(output.style.right).toBe("403px");
  fireEvent.pointerUp(status);
  expect(status.hasAttribute("data-dragging")).toBe(false);
});
