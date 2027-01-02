import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { LanguageProvider, useLanguage } from "@/language";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});
const mount = () => renderHook(useLanguage, { wrapper: LanguageProvider });

it.each([
  ["ja-JP", "ja"],
  ["en-US", "en"],
  ["fr", "en"],
])("uses %s when the stored value is invalid", (browser, expected) => {
  vi.spyOn(navigator, "language", "get").mockReturnValue(browser);
  localStorage.setItem("simple-archiver-language", "invalid");
  expect(mount().result.current.lang).toBe(expected);
  expect(document.documentElement.lang).toBe(expected);
});

it("remembers the choice after a reload and updates the tab", () => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("en");
  const page = mount();
  act(() => page.result.current.setLang("ja"));
  expect(document.title).toContain("ファイルを連番のZIPに");
  page.unmount();
  expect(mount().result.current.lang).toBe("ja");
});

it("switches languages even when browser storage is blocked", () => {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Blocked", "SecurityError");
  });
  vi.spyOn(navigator, "language", "get").mockReturnValue("ja");
  const page = mount();
  expect(page.result.current.lang).toBe("ja");
  act(() => page.result.current.setLang("en"));
  expect(document.title).toContain("Batch ZIP archiver");
  expect(document.documentElement.lang).toBe("en");
});
