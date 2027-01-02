import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { App } from "@/App";

it("resolves every in-page link to exactly one target", () => {
  render(<App />);
  const anchors = screen
    .getAllByRole("link")
    .map((link) => link.getAttribute("href")!)
    .filter((url) => url.startsWith("#"));
  expect(new Set(anchors)).toEqual(
    new Set(["#top", "#overview", "#workflow", "#install"]),
  );
  for (const hash of anchors)
    expect(document.querySelectorAll(hash)).toHaveLength(1);
});

it("updates the entire page in place when switching languages", () => {
  render(<App />);
  const video = document.querySelector("video");
  for (const [button, heading, workflow, control, download] of [
    [
      "日本語",
      /RARもフォルダも/,
      /ワンストップで/,
      "並べ替えを再生",
      /Simple Archiver をダウンロード/,
    ],
    [
      "EN",
      /Turn mixed archives/,
      /How Simple Archiver/,
      "Play demo",
      /Get Simple Archiver/,
    ],
  ] as const) {
    fireEvent.click(screen.getByRole("button", { name: button }));
    for (const name of [heading, workflow, download])
      expect(screen.getByRole("heading", { name })).toBeTruthy();
    expect(screen.getByRole("button", { name: control })).toBeTruthy();
    expect(document.querySelector("video")).toBe(video);
    expect(screen.getAllByRole("link", { name: /DMG|EXE/ })).toHaveLength(2);
    expect(screen.getByText("© SENN Project 2027")).toBeTruthy();
  }
});
