import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { App } from "@/App";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

function demo(reduced = false) {
  localStorage.setItem("simple-archiver-language", "en");
  let intersect: (ratio: number) => void;
  const motion = Object.assign(new EventTarget(), { matches: reduced });
  vi.stubGlobal("matchMedia", () => motion);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(
        callback: (entries: Partial<IntersectionObserverEntry>[]) => void,
      ) {
        intersect = (ratio) =>
          act(() =>
            callback([{ intersectionRatio: ratio, isIntersecting: ratio > 0 }]),
          );
      }
      observe() {}
      disconnect() {}
    },
  );
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  const pause = vi
    .spyOn(HTMLMediaElement.prototype, "pause")
    .mockImplementation(() => {});
  render(<App />);
  const video = screen.getByLabelText(/Moving Osaka/) as HTMLVideoElement;
  return { video, play, pause, intersect: intersect!, motion };
}

it("shows the three examples in order and continues from number four", () => {
  localStorage.setItem("simple-archiver-language", "ja");
  render(<App />);
  const workflow = within(document.getElementById("workflow")!);
  expect(
    workflow.getAllByRole("heading", { level: 3 }).map((el) => el.textContent),
  ).toEqual([
    "形式をZIPにそろえる",
    "並べた順に連番を付ける",
    "次も続きの番号から",
  ]);
  expect(document.getElementById("order-copy")?.textContent).toMatch(
    /photo_02.zip.*photo_01.zip/,
  );
  expect(document.getElementById("run")?.textContent).toMatch(
    /photo_03.zip.*New batch.*photo_04.zip/,
  );
});

it("starts only once at 65% and pauses offscreen", () => {
  const { intersect, play, pause, video } = demo();
  intersect(0.64);
  expect(play).not.toHaveBeenCalled();
  intersect(0.65);
  expect(play).toHaveBeenCalledTimes(1);
  fireEvent.play(video);
  intersect(0);
  expect(pause).toHaveBeenCalled();
  intersect(1);
  expect(play).toHaveBeenCalledTimes(1);
});

it("keeps reduced motion manual and preserves playback across language changes", () => {
  const { video, play, pause, intersect } = demo(true);
  intersect(1);
  expect(play).not.toHaveBeenCalled();
  const click = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  click("Play demo");
  fireEvent.play(video);
  video.currentTime = 2;
  click("日本語");
  click("一時停止");
  expect(pause).toHaveBeenCalled();
  fireEvent.pause(video);
  expect(video.currentTime).toBe(2);
  click("再生を続ける");
  fireEvent.ended(video);
  click("もう一度見る");
  expect(video.currentTime).toBe(0);
  expect(play).toHaveBeenCalledTimes(3);
});

it("lets the visitor compare stills if the video fails", () => {
  const { video } = demo();
  fireEvent.error(video);
  const original = screen.getByAltText(/Osaka is second/).getAttribute("src");
  fireEvent.click(
    screen.getByRole("button", { name: "Move Osaka to the top" }),
  );
  expect(screen.getByAltText(/Osaka is first/).getAttribute("src")).not.toBe(
    original,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Move Osaka back to second place" }),
  );
  expect(screen.getByAltText(/Osaka is second/).getAttribute("src")).toBe(
    original,
  );
});
