/// <reference types="node" />
import { readFileSync } from "node:fs";

import { expect, it } from "vitest";

it("bundles variable Inter and supplies Japanese system fallbacks", () => {
  const css = readFileSync("src/styles/base.css", "utf8");
  expect(css).toContain("InterVariable.woff2");
  expect(css).toMatch(/font-weight:\s*100 900/);
  expect(css).toMatch(/"Inter Variable",\s*"Hiragino Sans",\s*"Yu Gothic"/);
});
