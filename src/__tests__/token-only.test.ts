import { describe, expect, it } from "vitest";

// Raw Tailwind palette utilities bypass role tokens.
const RAW_COLOR =
  /\b(?:bg|text|border|ring|from|to|via|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/;

// Read source as text. Only the raw palette check excludes UI primitives.
const sources = import.meta.glob("/src/**/*.{ts,tsx}", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

describe("token-only composition", () => {
  it("no source file uses raw Tailwind palette colors", () => {
    const offenders: string[] = [];
    for (const [path, text] of Object.entries(sources)) {
      if (path.includes("/components/ui/")) continue;
      if (/\.test\.(ts|tsx)$/.test(path)) continue;
      for (const line of text.split("\n")) {
        if (RAW_COLOR.test(line)) offenders.push(`${path}: ${line.trim()}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it.each([
    ["uppercase or heavy type", /uppercase|font-semibold|font-bold/],
    [
      "compatibility colors",
      /(bg|text|border|ring)-(primary|secondary|muted|accent|card|popover|destructive|brand|heading|background|foreground)\b/,
    ],
  ] as const)("no source line uses %s", (_, pattern) => {
    const offenders: string[] = [];
    for (const [path, text] of Object.entries(sources)) {
      if (/\.test\.tsx?$/.test(path)) continue;
      for (const line of text.split("\n")) {
        if (pattern.test(line)) offenders.push(`${path}: ${line.trim()}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
