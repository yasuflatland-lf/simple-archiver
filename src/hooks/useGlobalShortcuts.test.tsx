import { fireEvent, render, renderHook, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import type { Platform } from "@/lib/platform";

import {
  type ShortcutHandlers,
  useGlobalShortcuts,
} from "./useGlobalShortcuts";

function setup(platform: Platform = "mac", run = true) {
  const handlers = {
    run: vi.fn(),
    addFiles: vi.fn(),
    addFolders: vi.fn(),
  } satisfies ShortcutHandlers;
  const enabled = { run, addFiles: true, addFolders: true };
  const hook = renderHook(useGlobalShortcuts, {
    initialProps: { handlers, enabled, platform },
  });
  return { ...hook, handlers, enabled };
}

function press(key: string, options: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    bubbles: true,
    cancelable: true,
    metaKey: true,
    key,
    ...options,
  });
  fireEvent(document.activeElement ?? document, event);
  return event;
}

it("consumes Meta+Enter and runs once", () => {
  const { handlers } = setup();
  expect(press("Enter").defaultPrevented).toBe(true);
  expect(handlers.run).toHaveBeenCalledOnce();
});

it("adds files with Meta+O and folders with Meta+Shift+O", () => {
  const { handlers } = setup();
  press("o");
  expect(handlers.addFiles).toHaveBeenCalledOnce();
  expect(handlers.addFolders).not.toHaveBeenCalled();
  press("O", { shiftKey: true });
  expect(handlers.addFolders).toHaveBeenCalledOnce();
  expect(handlers.addFiles).toHaveBeenCalledOnce();
});

it("leaves disabled Run to the browser", () => {
  const { handlers } = setup("mac", false);
  expect(press("Enter").defaultPrevented).toBe(false);
  expect(handlers.run).not.toHaveBeenCalled();
});

it("ignores all shortcuts while a modal is open", () => {
  const { handlers } = setup();
  render(<dialog open aria-modal="true" />);
  expect(press("Enter").defaultPrevented).toBe(false);
  expect(press("o").defaultPrevented).toBe(false);
  expect(press("O", { shiftKey: true }).defaultPrevented).toBe(false);
  for (const handler of Object.values(handlers)) {
    expect(handler).not.toHaveBeenCalled();
  }
});

it("adds files with focus in an input", () => {
  const { handlers } = setup();
  render(<input />);
  screen.getByRole("textbox").focus();
  press("o");
  expect(handlers.addFiles).toHaveBeenCalledOnce();
});

it.each([
  ["Enter", { repeat: true }],
  ["Enter", { isComposing: true }],
  ["Enter", { metaKey: false }],
  ["o", { metaKey: false }],
] as const)("ignores %s with %o", (key, options) => {
  const { handlers } = setup();
  expect(press(key, options).defaultPrevented).toBe(false);
  for (const handler of Object.values(handlers)) {
    expect(handler).not.toHaveBeenCalled();
  }
});

it("ignores an already prevented keydown", () => {
  const { handlers } = setup();
  const event = new KeyboardEvent("keydown", {
    key: "Enter",
    metaKey: true,
    cancelable: true,
  });
  event.preventDefault();
  fireEvent(document, event);
  expect(handlers.run).not.toHaveBeenCalled();
});

it("uses Ctrl instead of Meta on other platforms", () => {
  const { handlers } = setup("other");
  press("Enter");
  expect(handlers.run).not.toHaveBeenCalled();
  press("Enter", { metaKey: false, ctrlKey: true });
  expect(handlers.run).toHaveBeenCalledOnce();
});

it("uses updated handlers and flags with one document listener", () => {
  const listen = vi.spyOn(document, "addEventListener");
  try {
    const { handlers, enabled, rerender } = setup();
    const run = vi.fn();
    rerender({
      handlers: { ...handlers, run },
      enabled: { ...enabled, addFiles: false },
      platform: "mac",
    });
    press("Enter");
    expect(run).toHaveBeenCalledOnce();
    expect(handlers.run).not.toHaveBeenCalled();
    expect(press("o").defaultPrevented).toBe(false);
    expect(handlers.addFiles).not.toHaveBeenCalled();
    expect(
      listen.mock.calls.filter(([type]) => type === "keydown"),
    ).toHaveLength(1);
  } finally {
    listen.mockRestore();
  }
});

it("stops handling keydown on unmount", () => {
  const { handlers, unmount } = setup();
  unmount();
  press("Enter");
  expect(handlers.run).not.toHaveBeenCalled();
});
