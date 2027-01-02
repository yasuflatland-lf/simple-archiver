import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { resetJobStore } from "@/store/jobStore";

import { EmptyQueue } from "./EmptyQueue";

vi.mock("@tauri-apps/plugin-dialog", () => ({ open: vi.fn() }));

describe("EmptyQueue", () => {
  beforeEach(() => resetJobStore());

  it("prompts for drag-and-drop of files or folders", () => {
    render(<EmptyQueue />);
    expect(screen.getByText(/drag .* drop files or folders/i)).toBeTruthy();
  });

  it("offers one browse menu inside the drop zone", () => {
    render(<EmptyQueue />);
    const trigger = screen.getByRole("button", {
      name: "Add files or folders",
    });
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(screen.getByTestId("empty-queue").contains(trigger)).toBe(true);
  });

  it("shows a decorative drop glyph (aria-hidden svg)", () => {
    render(<EmptyQueue />);
    const zone = screen.getByTestId("empty-queue");
    const svg = zone.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
  });

  it("drop hint mentions both .rar and .zip", () => {
    render(<EmptyQueue />);
    expect(screen.getByText(/Drop \.rar \/ \.zip/i)).toBeTruthy();
  });
});
