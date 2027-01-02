import { Folder, Package, type LucideIcon } from "lucide-react";
import { useRef } from "react";

import type { OutputMode } from "@/bindings/OutputMode";
import { cn } from "@/lib/utils";
import { useJobStore } from "@/store/jobStore";

const OPTIONS: { value: OutputMode; label: string; Icon: LucideIcon }[] = [
  { value: "zip", label: "Re-archive", Icon: Package },
  { value: "folder", label: "Unarchive", Icon: Folder },
];

/**
 * The radios expose the output mode to assistive technology. The sliding
 * thumb beneath the selected segment is decorative.
 */
export function OutputModeToggle() {
  const radios = useRef<(HTMLButtonElement | null)[]>([]);
  const mode = useJobStore((s) => s.draft.outputMode);

  function choose(next: OutputMode) {
    if (next === mode) return;
    void useJobStore.getState().setOutputMode(next);
  }

  return (
    <div
      role="radiogroup"
      aria-label="Output as"
      className="relative flex h-7 w-full shrink-0 rounded-md border border-line-subtle bg-surface-control p-0.5"
    >
      <span
        aria-hidden="true"
        data-testid="mode-thumb"
        className={cn(
          "absolute inset-y-0.5 rounded-sm bg-surface-selected transition-[left,right] duration-200 motion-reduce:transition-none",
          mode === "zip" ? "left-0.5 right-1/2" : "left-1/2 right-0.5",
        )}
      />
      {OPTIONS.map((opt, index) => {
        const selected = opt.value === mode;
        const Icon = opt.Icon;
        return (
          <button
            key={opt.value}
            ref={(node) => {
              radios.current[index] = node;
            }}
            onKeyDown={(event) => {
              const forward =
                event.key === "ArrowRight" || event.key === "ArrowDown";
              const backward =
                event.key === "ArrowLeft" || event.key === "ArrowUp";
              if (!forward && !backward) return;
              event.preventDefault();
              const next =
                (index + (forward ? 1 : -1) + OPTIONS.length) % OPTIONS.length;
              choose(OPTIONS[next].value);
              radios.current[next]?.focus();
            }}
            type="button"
            // A segmented toggle of buttons in a radiogroup is the intended
            // pattern (a native radio input cannot host the segmented visual).
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
            role="radio"
            aria-checked={selected}
            onClick={() => choose(opt.value)}
            className={cn(
              "relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-sm px-1 transition-colors duration-150 focus-visible:focus-ring motion-reduce:transition-none",
              selected ? "text-ink font-ui" : "text-ink-muted hover:text-ink",
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
