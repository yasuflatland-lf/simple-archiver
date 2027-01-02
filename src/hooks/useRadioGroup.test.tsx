import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { useRadioGroup } from "@/hooks/useRadioGroup";

const values = ["first", "middle", "last"] as const;

function TestGroup({ onSelect }: { onSelect: (value: string) => void }) {
  const radioProps = useRadioGroup(values, "middle", onSelect);
  return (
    <div role="radiogroup" aria-label="Position">
      {values.map((value, index) => (
        <button key={value} {...radioProps(index)} type="button">
          {value}
        </button>
      ))}
    </div>
  );
}

it("marks the selected radio and keeps every button in the native tab order", () => {
  render(<TestGroup onSelect={vi.fn()} />);
  expect(screen.getByRole("radio", { checked: true }).textContent).toBe(
    "middle",
  );
  expect(screen.getAllByRole("radio", { checked: false })).toHaveLength(2);
  for (const radio of screen.getAllByRole("radio")) {
    expect(radio.hasAttribute("tabindex")).toBe(false);
  }
});

it("only reports clicks on a different value", () => {
  const onSelect = vi.fn();
  render(<TestGroup onSelect={onSelect} />);
  fireEvent.click(screen.getByText("middle"));
  expect(onSelect).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("last"));
  expect(onSelect).toHaveBeenCalledExactlyOnceWith("last");
});

it.each([
  ["ArrowRight", "middle", "last"],
  ["ArrowDown", "last", "first"],
  ["ArrowLeft", "middle", "first"],
  ["ArrowUp", "first", "last"],
])(
  "%s from %s selects and focuses %s and prevents default",
  (key, from, to) => {
    const onSelect = vi.fn();
    render(<TestGroup onSelect={onSelect} />);
    const start = screen.getByText(from);
    start.focus();

    expect(fireEvent.keyDown(start, { key })).toBe(false);
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(to);
    expect(document.activeElement).toBe(screen.getByText(to));
  },
);

it("focuses the selected value without selecting it again", () => {
  const onSelect = vi.fn();
  render(<TestGroup onSelect={onSelect} />);
  const first = screen.getByText("first");
  first.focus();
  expect(fireEvent.keyDown(first, { key: "ArrowRight" })).toBe(false);
  expect(onSelect).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(screen.getByText("middle"));
});

it("leaves other keys and focus alone", () => {
  const onSelect = vi.fn();
  render(<TestGroup onSelect={onSelect} />);
  const middle = screen.getByText("middle");
  middle.focus();
  expect(fireEvent.keyDown(middle, { key: "Tab" })).toBe(true);
  expect(onSelect).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(middle);
});
