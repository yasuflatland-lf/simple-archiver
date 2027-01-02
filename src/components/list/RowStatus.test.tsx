import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";

import { RunningStatus, OutcomeStatus } from "./RowStatus";

describe("RunningStatus", () => {
  const active = { bytesDone: 25, bytesTotal: 100, etaMs: 3000, showBar: true };
  it("leaves pending rows empty", () => {
    const { container } = render(<RunningStatus {...active} bytesDone={0} />);
    expect(container.textContent).toBe("");
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
  it("shows only the ETA as text and keeps bytes in the tooltip with or without the bar", () => {
    const { container, rerender } = render(<RunningStatus {...active} />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
      "25",
    );
    expect(container.textContent).toBe("3s");
    expect(screen.getByText("3s").title).toBe("25 / 100 B");
    rerender(<RunningStatus {...active} showBar={false} />);
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(container.textContent).toBe("3s");
    expect(screen.getByText("3s").title).toBe("25 / 100 B");
  });
  it("shows only total bytes at completion without implying success", () => {
    const { container } = render(<RunningStatus {...active} bytesDone={101} />);
    expect(container.textContent).toBe("100 / 100 B");
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});

describe("OutcomeStatus", () => {
  it("pairs success with the size when known", () => {
    const { container, rerender } = render(
      <OutcomeStatus outcome="succeeded" size="4.1 MB" reason={null} />,
    );
    expect(container.textContent).toContain("✓");
    expect(container.textContent).toContain("4.1 MB");
    rerender(<OutcomeStatus outcome="succeeded" size={null} reason={null} />);
    expect(container.textContent).toBe("✓");
  });
  it.each([
    ["failed", "✗", "Failed"],
    ["skipped", "—", "No change"],
    ["cancelled", "⚠", "Cancelled"],
  ] as const)(
    "shows the %s icon and reason or fallback label",
    (outcome, icon, label) => {
      const reason = "Full reason for this task";
      const { container, rerender } = render(
        <OutcomeStatus outcome={outcome} size={null} reason={reason} />,
      );
      expect(container.textContent).toContain(icon);
      expect(screen.getByTitle(reason).textContent).toContain(reason);
      rerender(<OutcomeStatus outcome={outcome} size={null} reason={null} />);
      expect(container.textContent).toContain(label);
    },
  );
});
