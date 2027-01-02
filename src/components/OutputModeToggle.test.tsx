import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { OutputModeToggle } from "@/components/OutputModeToggle";
import * as archive from "@/lib/archive";
import { resetJobStore, useJobStore } from "@/store/jobStore";

afterEach(() => {
  vi.restoreAllMocks();
  resetJobStore();
});

it("renders the radiogroup with zip selected by default", () => {
  render(<OutputModeToggle />);

  expect(screen.getByRole("radiogroup", { name: /output as/i })).toBeTruthy();
  const zip = screen.getByRole("radio", { name: /re-archive/i });
  const folder = screen.getByRole("radio", { name: /unarchive/i });
  expect(zip.getAttribute("aria-checked")).toBe("true");
  expect(folder.getAttribute("aria-checked")).toBe("false");
  // The sliding thumb is decorative and present for the visual treatment.
  expect(screen.getByTestId("mode-thumb")).toBeTruthy();
});

it.each(["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"])(
  "%s switches the checked radio and wraps focus",
  async (key) => {
    vi.spyOn(archive, "setOutputMode").mockImplementation(
      async (outputMode) => ({
        ...useJobStore.getState().draft,
        outputMode,
      }),
    );
    render(<OutputModeToggle />);
    const zip = screen.getByRole("radio", { name: /re-archive/i });
    const folder = screen.getByRole("radio", { name: /unarchive/i });
    zip.focus();

    for (const [from, to] of [
      [zip, folder],
      [folder, zip],
    ]) {
      expect(fireEvent.keyDown(from, { key })).toBe(false);
      expect(
        await screen.findByRole("radio", {
          name: to.textContent!,
          checked: true,
        }),
      ).toBe(to);
      expect(from.getAttribute("aria-checked")).toBe("false");
      expect(document.activeElement).toBe(to);
    }
  },
);

it("calls setOutputMode('folder') when the Unarchive segment is clicked", () => {
  const spy = vi
    .spyOn(useJobStore.getState(), "setOutputMode")
    .mockResolvedValue();

  render(<OutputModeToggle />);
  fireEvent.click(screen.getByRole("radio", { name: /unarchive/i }));
  expect(spy).toHaveBeenCalledWith("folder");
});
