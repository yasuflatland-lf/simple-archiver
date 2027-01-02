import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import { App } from "@/App";

it("keeps the language, install jump and GitHub link together in both languages", () => {
  render(<App />);
  const nav = within(screen.getByRole("navigation"));
  for (const [language, download, notice] of [
    ["日本語", "ダウンロード", /未署名/],
    ["EN", "Download", /unsigned/],
  ]) {
    const button = nav.getByRole("button", { name: language });
    fireEvent.click(button);
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(nav.getByRole("link", { name: download }).getAttribute("href")).toBe(
      "#install",
    );
    const github = nav.getByRole("link", { name: "GitHub" });
    const links = nav.getAllByRole("link");
    expect(links[links.length - 1]).toBe(github);
    expect(github.getAttribute("href")).toBe(
      "https://github.com/yasuflatland-lf/simple-archiver",
    );
    const install = within(document.getElementById("install")!);
    expect(install.getByText(notice)).toBeTruthy();
    for (const name of [/macOS.*DMG/, /Windows.*EXE.*MSI/]) {
      expect(install.getByRole("link", { name }).getAttribute("href")).toBe(
        github.getAttribute("href") + "/releases",
      );
    }
  }
  expect(screen.getByRole("contentinfo").lastElementChild?.textContent).toBe(
    "© SENN Project 2027",
  );
});
