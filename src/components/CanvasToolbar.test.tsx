import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { pickFiles, pickFolders } from "@/lib/dialog";
import { openPath } from "@/lib/reveal";
import { resetJobStore, useJobStore } from "@/store/jobStore";

import { CanvasToolbar } from "./CanvasToolbar";
import { PlatformContext } from "./platform-context";
import { RightCanvas } from "./RightCanvas";

vi.mock("@/lib/platform", () => ({ currentPlatform: () => "mac" }));
vi.mock("@/lib/dialog", () => ({
  pickFiles: vi.fn().mockResolvedValue(["/b.zip"]),
  pickFolders: vi.fn().mockResolvedValue(["/folder"]),
}));
vi.mock("@/lib/reveal", () => ({ openPath: vi.fn() }));

const pressMeta = (key: string, shiftKey = false) =>
  fireEvent.keyDown(document, { key, metaKey: true, shiftKey });

const button = (name: string) => screen.getByRole("button", { name });
const labels = () => screen.getAllByRole("button").map((b) => b.textContent);
const announcement = () =>
  screen.getByLabelText("Queue actions").querySelector('[aria-live="polite"]')
    ?.textContent;
const summary = {
  succeeded: [1],
  skipped: [],
  cancelled: [],
  failed: [],
  results: [
    {
      taskId: 1,
      status: "succeeded" as const,
      outputName: "a.zip",
      outputPath: "/out/a.zip",
      reason: null,
    },
  ],
};

beforeEach(() => {
  resetJobStore();
  vi.clearAllMocks();
  useJobStore.setState({
    draft: {
      ...useJobStore.getState().draft,
      items: [{ path: "/a.rar", kind: "rar", outputStem: "a" }],
      namingTemplate: "photo",
      outputDir: "/out",
    },
    runJob: vi.fn(),
    cancelJob: vi.fn(),
    reset: vi.fn(),
    clearResults: vi.fn(),
  });
});

it.each(["mac", "other"] as const)(
  "uses the %s platform context for toolbar drag regions",
  (platform) => {
    const { container } = render(
      <PlatformContext.Provider value={platform}>
        <RightCanvas />
      </PlatformContext.Provider>,
    );
    const header = screen.getByLabelText("Queue actions");
    expect(header.tagName).toBe("HEADER");
    expect(header.hasAttribute("data-tauri-drag-region")).toBe(
      platform === "mac",
    );
    expect(
      container.querySelector("button[data-tauri-drag-region]"),
    ).toBeNull();
    if (platform === "other") {
      expect(container.querySelector("[data-tauri-drag-region]")).toBeNull();
    }
  },
);

it("makes only the header and title layout box draggable", () => {
  const { container } = render(<CanvasToolbar draggable />);
  const header = screen.getByLabelText("Queue actions");
  const titleBox = within(header).getByText("Queue").parentElement;
  expect(header.tagName).toBe("HEADER");
  expect(titleBox?.tagName).toBe("DIV");
  expect(header.getAttribute("data-tauri-drag-region")).toBe("");
  expect(titleBox?.getAttribute("data-tauri-drag-region")).toBe("");
  expect(container.querySelectorAll("[data-tauri-drag-region]")).toHaveLength(
    2,
  );
});

it("omits drag regions by default", () => {
  const { container } = render(<CanvasToolbar />);
  expect(container.querySelector("[data-tauri-drag-region]")).toBeNull();
});

function expectSeparatorBetween(left: string, right: string) {
  const separator = button(left).nextElementSibling;
  expect(separator).toBeInstanceOf(HTMLSpanElement);
  expect(separator?.getAttribute("aria-hidden")).toBe("true");
  expect(separator?.nextElementSibling).toBe(button(right));
}

function expectBlocked(reason: string, tooltip: string) {
  const run = button("Run");
  expect(run.title).toBe(tooltip);
  expect(run.hasAttribute("disabled")).toBe(false);
  expect(run.getAttribute("aria-disabled")).toBe("true");
  expect(run.getAttribute("aria-describedby")).toBe("run-disabled-reason");
  expect(document.getElementById("run-disabled-reason")?.textContent).toBe(
    reason,
  );
  fireEvent.click(run);
  expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
}

it("announces the empty queue and explains why Run is unavailable", () => {
  useJobStore.setState({ draft: useJobStore.getInitialState().draft });
  render(<CanvasToolbar />);
  expect(screen.getByText("Queue")).toBeTruthy();
  expect(screen.getByText("0")).toBeTruthy();
  expect(announcement()).toBe("Queue 0");
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(labels()).toEqual(["Add", "Run"]);
  const add = button("Add");
  expect(add.nextElementSibling).toBe(button("Run"));
  expect(add.getAttribute("aria-haspopup")).toBe("menu");
  expect(add.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  expectBlocked("Add files", "Add at least one item");
});

it("keeps disabled Run focusable and ignores Enter", async () => {
  const user = userEvent.setup();
  useJobStore.setState((s) => ({ draft: { ...s.draft, items: [] } }));
  render(<CanvasToolbar />);
  button("Add").focus();
  await user.tab();
  expect(document.activeElement).toBe(button("Run"));
  await user.keyboard("{Enter}");
  expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
});

it.each([
  [{ outputDir: null }, "Choose a destination", "Choose an output directory"],
  [{ namingTemplate: null }, "Set a name template", "Set a naming template"],
] as const)("explains blocked Run for %o", (missing, hint, tooltip) => {
  useJobStore.setState((s) => ({ draft: { ...s.draft, ...missing } }));
  render(<CanvasToolbar />);
  expect(labels()).toEqual(["Clear", "Add", "Run"]);
  expectSeparatorBetween("Clear", "Add");
  expectBlocked(hint, tooltip);
});

it("announces the queued item count", () => {
  useJobStore.setState(({ draft }) => ({
    draft: {
      ...draft,
      items: [...draft.items, { path: "/b", kind: "folder", outputStem: "b" }],
    },
  }));
  render(<CanvasToolbar />);
  expect(announcement()).toBe("Queue 2");
});

it("runs once with no hint when ready", () => {
  render(<CanvasToolbar />);
  expect(document.getElementById("run-disabled-reason")).toBeNull();
  const run = button("Run");
  expect(run.title).toBe("Run (⌘↵)");
  for (const attr of ["aria-disabled", "aria-describedby"]) {
    expect(run.hasAttribute(attr)).toBe(false);
  }
  fireEvent.click(run);
  expect(useJobStore.getState().runJob).toHaveBeenCalledOnce();
});

it("runs a ready queue with Meta+Enter", () => {
  render(<CanvasToolbar />);
  pressMeta("Enter");
  expect(useJobStore.getState().runJob).toHaveBeenCalledOnce();
});

function pressEnterOnAdd(options: KeyboardEventInit = {}) {
  const add = button("Add");
  add.focus();
  fireEvent.keyDown(add, { key: "Enter", ...options });
}

it("runs once on Meta+Enter with Add focused without opening the menu", () => {
  render(<CanvasToolbar />);
  pressEnterOnAdd({ metaKey: true });
  expect(useJobStore.getState().runJob).toHaveBeenCalledOnce();
  expect(screen.queryByRole("menu")).toBeNull();
});

it.each([{ repeat: true }, { isComposing: true }])(
  "suppresses both Run and the Add menu on Meta+Enter with %o",
  (options) => {
    render(<CanvasToolbar />);
    pressEnterOnAdd({ metaKey: true, ...options });
    expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
  },
);

it("suppresses Meta+Enter on Add while a modal is open", () => {
  render(<CanvasToolbar />);
  fireEvent.click(button("Clear"));
  pressEnterOnAdd({ metaKey: true });
  expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
  expect(screen.queryByRole("menu")).toBeNull();
});

it("opens the Add menu on plain Enter", () => {
  render(<CanvasToolbar />);
  pressEnterOnAdd();
  expect(screen.getByRole("menu")).toBeTruthy();
  expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
});

it("opens the Add menu on Meta+Enter when Run is disabled", () => {
  useJobStore.setState({ draft: useJobStore.getInitialState().draft });
  render(<CanvasToolbar />);
  pressEnterOnAdd({ metaKey: true });
  expect(screen.getByRole("menu")).toBeTruthy();
  expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
});

it("leaves Meta+Enter unhandled when the queue is not ready", () => {
  useJobStore.setState(({ draft }) => ({
    draft: { ...draft, outputDir: null },
  }));
  render(<CanvasToolbar />);
  expect(pressMeta("Enter")).toBe(true);
  expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
});

it("ignores Run and Add shortcuts while running", () => {
  useJobStore.setState({ running: true });
  render(<CanvasToolbar />);
  pressMeta("Enter");
  pressMeta("o");
  pressMeta("O", true);
  expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
  expect(pickFiles).not.toHaveBeenCalled();
  expect(pickFolders).not.toHaveBeenCalled();
});

it.each(["queued", "results"])(
  "adds files and folders via shortcuts in %s",
  async (phase) => {
    const addItems = vi.fn();
    useJobStore.setState({
      addItems,
      summary: phase === "results" ? summary : null,
    });
    render(<CanvasToolbar />);
    if (phase === "results") {
      pressMeta("Enter");
      expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
    }
    pressMeta("o");
    expect(pickFiles).toHaveBeenCalledOnce();
    await waitFor(() => expect(addItems).toHaveBeenCalledWith(["/b.zip"]));
    pressMeta("O", true);
    expect(pickFolders).toHaveBeenCalledOnce();
    await waitFor(() => expect(addItems).toHaveBeenCalledWith(["/folder"]));
  },
);

it("ignores Meta+Enter while the pointer-opened Add menu is open", () => {
  useJobStore.setState((s) => ({
    draft: { ...s.draft, outputMode: "folder", conflictPolicy: "overwrite" },
  }));
  render(<CanvasToolbar />);
  fireEvent.pointerDown(button("Add"), { button: 0, ctrlKey: false });
  const menu = screen.getByRole("menu");
  expect(document.activeElement).toBe(menu);

  fireEvent.keyDown(document.activeElement!, { key: "Enter", metaKey: true });

  expect(screen.queryByRole("dialog", { hidden: true })).toBeNull();
  expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
  expect(screen.getByRole("menu")).toBe(menu);
});

it("opens overwrite confirmation and ignores a second Meta+Enter", () => {
  useJobStore.setState((s) => ({
    draft: { ...s.draft, outputMode: "folder", conflictPolicy: "overwrite" },
  }));
  render(<CanvasToolbar />);
  pressMeta("Enter");
  expect(
    screen.getByRole("dialog", { name: "Overwrite existing folders?" }),
  ).toBeTruthy();
  expect(pressMeta("Enter")).toBe(true);
  expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
});

it("cancels ZIP overwrite confirmation without starting the job", () => {
  useJobStore.setState((s) => ({
    draft: { ...s.draft, outputMode: "zip", conflictPolicy: "overwrite" },
  }));
  render(<CanvasToolbar />);
  fireEvent.click(button("Run"));
  expect(
    screen.getByRole("dialog", { name: "Overwrite existing ZIP files?" }),
  ).toBeTruthy();
  fireEvent.click(button("Cancel"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
});

it("requires confirmation to overwrite folders", () => {
  useJobStore.setState((s) => ({
    draft: { ...s.draft, outputMode: "folder", conflictPolicy: "overwrite" },
  }));
  render(<CanvasToolbar />);
  fireEvent.click(button("Run"));
  expect(
    screen.getByRole("dialog", { name: "Overwrite existing folders?" }),
  ).toBeTruthy();
  fireEvent.click(button("Cancel"));
  expect(useJobStore.getState().runJob).not.toHaveBeenCalled();
  fireEvent.click(button("Run"));
  fireEvent.click(button("Overwrite and run"));
  expect(useJobStore.getState().runJob).toHaveBeenCalledOnce();
});

it("keeps the queue on dismissal and resets only on confirmation", () => {
  render(<CanvasToolbar />);
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(button("Clear"));
  fireEvent.click(button("Cancel"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(useJobStore.getState().reset).not.toHaveBeenCalled();
  expect(useJobStore.getState().draft.items).toHaveLength(1);
  fireEvent.click(button("Clear"));
  const dialog = screen.getByRole("dialog", { name: "Clear the queue?" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Clear" }));
  expect(useJobStore.getState().reset).toHaveBeenCalledOnce();
  expect(screen.queryByRole("dialog")).toBeNull();
});

it.each([
  ["zip", "Archiving"],
  ["folder", "Extracting"],
] as const)(
  "shows progress and only Cancel in %s mode",
  (outputMode, title) => {
    useJobStore.setState((s) => ({
      draft: { ...s.draft, outputMode },
      running: true,
      progress: {
        overall: { bytesDone: 1, bytesTotal: 4 },
        perTask: [],
        elapsedMs: 1,
        overallEtaMs: 2000,
      },
    }));
    render(<CanvasToolbar />);
    expect(screen.getByText(title)).toBeTruthy();
    const detail = "1 item · 25% · ETA 2s";
    expect(screen.getByText(detail)).toBeTruthy();
    expect(announcement()).toBe(`${title} ${detail}`);
    expect(
      screen
        .getByRole("progressbar", { name: "Overall progress" })
        .getAttribute("aria-valuenow"),
    ).toBe("25");
    expect(labels()).toEqual(["Cancel"]);
    fireEvent.click(button("Cancel"));
    expect(useJobStore.getState().cancelJob).toHaveBeenCalledOnce();
  },
);

it("opens the output folder and starts a new batch without confirmation", () => {
  useJobStore.setState({ summary });
  render(<CanvasToolbar />);
  expect(screen.getByText("1 succeeded")).toBeTruthy();
  expect(labels()).toEqual(["New batch", "Open folder"]);
  expectSeparatorBetween("New batch", "Open folder");
  fireEvent.click(button("Open folder"));
  expect(openPath).toHaveBeenCalledWith("/out");
  fireEvent.click(button("New batch"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(useJobStore.getState().clearResults).toHaveBeenCalledOnce();
});

it("omits Open folder without a destination", () => {
  useJobStore.setState((s) => ({
    summary,
    draft: { ...s.draft, outputDir: null },
  }));
  render(<CanvasToolbar />);
  expect(labels()).toEqual(["New batch"]);
});
