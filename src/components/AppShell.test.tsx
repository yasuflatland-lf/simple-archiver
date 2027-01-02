import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_RAIL_WIDTH, RAIL_WIDTH_STORAGE_KEY } from "@/lib/rail-width";

import { AppShell } from "./AppShell";
import { LeftRail } from "./LeftRail";
import { RightCanvas } from "./RightCanvas";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(() => Promise.resolve("preview.zip")),
}));
vi.mock("@tauri-apps/plugin-dialog", () => ({ open: vi.fn() }));

/** Override an element's measured width so the canvas-min clamp can be tested. */
function mockWidth(element: Element, width: number) {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
    width,
  } as DOMRect);
}

describe("AppShell", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function renderShell() {
    render(
      <AppShell rail={<div>RAIL</div>}>
        <div>CANVAS</div>
      </AppShell>,
    );
  }

  it.each([
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "mac"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "other"],
  ])("defaults the platform for %s to %s", (userAgent, platform) => {
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(userAgent);
    renderShell();
    expect(screen.getByTestId("app-shell").dataset.platform).toBe(platform);
  });

  it("reserves a separate drag band above the rail content and enables toolbar dragging on macOS", () => {
    render(
      <AppShell platform="mac" rail={<LeftRail />}>
        <RightCanvas />
      </AppShell>,
    );
    expect(screen.getByTestId("app-shell").dataset.platform).toBe("mac");
    const rail = screen.getByRole("complementary");
    const band = rail.firstElementChild;
    expect(band?.getAttribute("data-tauri-drag-region")).toBe("");
    expect(band?.childNodes).toHaveLength(0);
    expect(
      band?.nextElementSibling?.contains(screen.getByTestId("rail-content")),
    ).toBe(true);
    expect(
      screen
        .getByLabelText("Queue actions")
        .hasAttribute("data-tauri-drag-region"),
    ).toBe(true);
  });

  it("keeps the rail content directly inside the rail and omits drag regions on other platforms", () => {
    const { container } = render(
      <AppShell platform="other" rail={<LeftRail />}>
        <RightCanvas />
      </AppShell>,
    );
    expect(screen.getByTestId("app-shell").dataset.platform).toBe("other");
    expect(screen.getByRole("complementary").firstElementChild).toBe(
      screen.getByTestId("rail-content"),
    );
    expect(container.querySelector("[data-tauri-drag-region]")).toBeNull();
  });

  it("omits the status footer", () => {
    renderShell();
    expect(screen.queryByRole("contentinfo")).toBeNull();
  });

  it("places the rail before the canvas inside the body", () => {
    renderShell();
    const body = screen.getByTestId("app-body");
    const rail = screen.getByTestId("rail-pane");
    expect(body.firstElementChild).toBe(rail);
    expect(rail.contains(screen.getByText("RAIL"))).toBe(true);
    expect(body.lastElementChild).toBe(
      screen.getByText("CANVAS").parentElement,
    );
  });

  it("renders a draggable separator between the rail and the canvas", () => {
    renderShell();
    const body = screen.getByTestId("app-body");
    const separator = screen.getByRole("separator");
    expect(body.contains(separator)).toBe(true);
    // DOM order: rail pane, then separator, then canvas.
    const railIndex = body.innerHTML.indexOf("RAIL");
    const separatorIndex = body.innerHTML.indexOf("separator");
    const canvasIndex = body.innerHTML.indexOf("CANVAS");
    expect(railIndex).toBeLessThan(separatorIndex);
    expect(separatorIndex).toBeLessThan(canvasIndex);
  });

  it("sizes the rail pane to the default width", () => {
    renderShell();
    expect(screen.getByTestId("rail-pane").style.width).toBe(
      `${DEFAULT_RAIL_WIDTH}px`,
    );
  });

  it("restores the persisted rail width on mount", () => {
    localStorage.setItem(RAIL_WIDTH_STORAGE_KEY, "440");
    renderShell();
    expect(screen.getByTestId("rail-pane").style.width).toBe("440px");
  });

  it("widens the rail pane as the separator is dragged right", () => {
    renderShell();
    const separator = screen.getByRole("separator");
    fireEvent.pointerDown(separator, { clientX: 100, buttons: 1 });
    fireEvent.pointerMove(separator, { clientX: 180, buttons: 1 });
    expect(screen.getByTestId("rail-pane").style.width).toBe(
      `${DEFAULT_RAIL_WIDTH + 80}px`,
    );
  });

  it("lets the separator drag the rail past the former fixed cap", () => {
    // Regression: the rail used to stop at 560px. With no measured container it
    // now follows the pointer to the right unbounded.
    renderShell();
    const separator = screen.getByRole("separator");
    fireEvent.pointerDown(separator, { clientX: 100, buttons: 1 });
    fireEvent.pointerMove(separator, { clientX: 700, buttons: 1 });
    expect(screen.getByTestId("rail-pane").style.width).toBe(
      `${DEFAULT_RAIL_WIDTH + 600}px`,
    );
  });

  it("stops the rail so the canvas keeps its minimum width", () => {
    renderShell();
    const body = screen.getByTestId("app-body");
    const separator = screen.getByRole("separator");
    mockWidth(body, 1000);
    mockWidth(separator, 6);
    fireEvent.pointerDown(separator, { clientX: 0, buttons: 1 });
    fireEvent.pointerMove(separator, { clientX: 5000, buttons: 1 });
    // 1000 container - 6 separator - 360 canvas-min = 634px.
    expect(screen.getByTestId("rail-pane").style.width).toBe("634px");
  });

  it("re-clamps the rail when the window shrinks below its width", () => {
    localStorage.setItem(RAIL_WIDTH_STORAGE_KEY, "900");
    renderShell();
    // Restored at its persisted width while the shell is still unmeasured.
    expect(screen.getByTestId("rail-pane").style.width).toBe("900px");
    mockWidth(screen.getByTestId("app-body"), 700);
    mockWidth(screen.getByRole("separator"), 6);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    // 700 - 6 - 360 = 334px.
    expect(screen.getByTestId("rail-pane").style.width).toBe("334px");
  });

  it("resets the rail width on double-clicking the separator", () => {
    localStorage.setItem(RAIL_WIDTH_STORAGE_KEY, "500");
    renderShell();
    expect(screen.getByTestId("rail-pane").style.width).toBe("500px");
    fireEvent.doubleClick(screen.getByRole("separator"));
    expect(screen.getByTestId("rail-pane").style.width).toBe(
      `${DEFAULT_RAIL_WIDTH}px`,
    );
  });
});
