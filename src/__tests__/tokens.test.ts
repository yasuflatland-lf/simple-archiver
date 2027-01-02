import { describe, expect, it } from "vitest";

// Vitest stubs CSS even with ?raw. Load the file directly without Node typings.
const fsModule = "node:fs";
const {
  readFileSync,
}: { readFileSync(path: string, encoding: "utf8"): string } = await import(
  fsModule
);
const css = readFileSync("src/App.css", "utf8");

const roles = [
  "surface-window",
  "surface-canvas",
  "surface-panel",
  "surface-popover",
  "surface-control",
  "surface-selected",
  "surface-menu-hover",
  "surface-row-hover",
  "line-subtle",
  "line-strong",
  "ink",
  "ink-muted",
  "ink-faint",
  "signal",
  "action",
  "action-hover",
  "action-ink",
  "status-success-foreground",
  "status-warning-foreground",
  "status-danger-foreground",
];

describe("App.css role tokens", () => {
  it("loads the stylesheet without legacy palette references", () => {
    expect(css.trim()).not.toBe("");
    expect(css.includes(["--", "asics", "-"].join(""))).toBe(false);
  });

  it.each([":root", ".dark"])("defines every role in %s", (selector) => {
    const block = css.match(
      new RegExp(selector.replace(".", "\\.") + "\\s*\\{([^}]*)\\}"),
    )?.[1];
    expect(block).toBeDefined();
    for (const role of roles) {
      expect(block).toMatch(new RegExp(`--${role}\\s*:\\s*[^;\\s]`));
    }
  });

  it("sets the default transition timing function to the design curve", () => {
    const timing = css.match(
      /--default-transition-timing-function\s*:\s*([^;]+);/,
    )?.[1];
    expect(timing).toBe("cubic-bezier(0.25, 0.46, 0.45, 0.94)");
  });

  it("enables both Inter features", () => {
    const features = css.match(/font-feature-settings\s*:([^;]+)/)?.[1];
    expect(features).toContain('"cv01"');
    expect(features).toContain('"ss03"');
  });
});
