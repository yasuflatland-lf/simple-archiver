import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import { App } from "@/App";

it.each(["ja", "en"])(
  "shows three file pairs and the progress screen in %s",
  (lang) => {
    localStorage.setItem("simple-archiver-language", lang);
    render(<App />);
    const hero = within(document.getElementById("overview")!);
    expect(hero.getByRole("heading", { level: 1 }).textContent).toContain(
      lang === "ja" ? "連番のZIPに。" : "into numbered ZIPs.",
    );
    expect(hero.queryByRole("link")).toBeNull();
    const diagram = hero.getByRole("figure");
    for (const pair of [
      "Kyoto.rar → photo_01.zip",
      "Osaka → photo_02.zip",
      "Tokyo.zip → photo_03.zip",
    ]) {
      expect(diagram.getAttribute("aria-label")).toContain(pair);
    }
    expect(
      screen
        .getByAltText(lang === "ja" ? /10件を処理中/ : /processing ten items/)
        .getAttribute("width"),
    ).toBe("2080");
  },
);
