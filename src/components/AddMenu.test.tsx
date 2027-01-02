import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { Button } from "@/components/ui/button";
import { pickFiles, pickFolders } from "@/lib/dialog";
import { currentPlatform } from "@/lib/platform";
import { shortcutLabel } from "@/lib/shortcuts";
import { resetJobStore, useJobStore } from "@/store/jobStore";

import { AddMenu } from "./AddMenu";

vi.mock("@/lib/dialog", () => ({ pickFiles: vi.fn(), pickFolders: vi.fn() }));

beforeEach(() => {
  resetJobStore();
  useJobStore.setState({ addItems: vi.fn() });
  render(
    <AddMenu>
      <Button>Add</Button>
    </AddMenu>,
  );
});

it.each([
  ["Add files…", pickFiles, ["/a.rar", "/b.zip"]],
  ["Add folder…", pickFolders, ["/a", "/b"]],
] as const)("queues both paths from %s", async (name, pick, paths) => {
  vi.mocked(pick).mockResolvedValue([...paths]);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Add" }));
  expect(screen.getAllByRole("menuitem")).toHaveLength(2);
  await user.click(screen.getByRole("menuitem", { name: new RegExp(name) }));
  expect(pick).toHaveBeenCalledOnce();
  await waitFor(() =>
    expect(useJobStore.getState().addItems).toHaveBeenCalledWith(paths),
  );
});

it("shows the platform shortcut for each menu item", async () => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Add" }));
  const files = screen.getByRole("menuitem", { name: /Add files…/ });
  const folders = screen.getByRole("menuitem", { name: /Add folder…/ });
  const platform = currentPlatform();
  expect(
    within(files).getByText(shortcutLabel("addFiles", platform)),
  ).toBeTruthy();
  expect(
    within(folders).getByText(shortcutLabel("addFolders", platform)),
  ).toBeTruthy();
});

it("returns focus to the trigger on Escape", async () => {
  const user = userEvent.setup();
  const trigger = screen.getByRole("button", { name: "Add" });
  await user.click(trigger);
  expect(screen.getByRole("menu")).toBeTruthy();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("menu")).toBeNull();
  await waitFor(() => expect(document.activeElement).toBe(trigger));
});
