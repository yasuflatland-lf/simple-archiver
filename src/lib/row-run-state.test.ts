import { describe, expect, it } from "vitest";

import { type RowRunState, rowRunState } from "./row-run-state";

describe("rowRunState", () => {
  it.each<[number, number, RowRunState]>([
    [-1, 100, "pending"],
    [0, 100, "pending"],
    [50, 100, "active"],
    [100, 100, "finished"],
    [120, 100, "finished"],
    [0, 0, "pending"],
    [10, 0, "active"],
    [10, -1, "active"],
  ])("reports %i of %i bytes as %s", (done, total, expected) => {
    expect(rowRunState(done, total)).toBe(expected);
  });
});
