import { useRef, type KeyboardEvent } from "react";

export function useRadioGroup<T extends string>(
  values: readonly T[],
  selected: T,
  onSelect: (next: T) => void,
) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function select(next: T) {
    if (next !== selected) onSelect(next);
  }

  return (index: number) => ({
    ref: (node: HTMLButtonElement | null) => {
      buttons.current[index] = node;
    },
    type: "button" as const,
    role: "radio" as const,
    "aria-checked": values[index] === selected,
    onClick: () => select(values[index]),
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
      const backward = event.key === "ArrowLeft" || event.key === "ArrowUp";
      if (!forward && !backward) return;

      event.preventDefault();
      const next = (index + (forward ? 1 : -1) + values.length) % values.length;
      select(values[next]);
      buttons.current[next]?.focus();
    },
  });
}
