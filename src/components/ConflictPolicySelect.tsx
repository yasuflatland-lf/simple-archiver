import type { ConflictPolicy } from "@/bindings/ConflictPolicy";
import { useRadioGroup } from "@/hooks/useRadioGroup";
import { conflictPolicyCopy } from "@/lib/conflict-policy";
import { cn } from "@/lib/utils";
import { useJobStore } from "@/store/jobStore";

const OPTIONS: { value: ConflictPolicy; label: string }[] = [
  { value: "autoRename", label: "Auto-rename" },
  { value: "skip", label: "Skip" },
  { value: "overwrite", label: "Overwrite" },
];
const VALUES = OPTIONS.map((option) => option.value);

/**
 * Both output modes share the conflict policy stored in the draft.
 * The accessible name identifies whether the policy applies to ZIP files
 * or folders.
 */
export function ConflictPolicySelect() {
  const outputMode = useJobStore((s) => s.draft.outputMode);
  const policy = useJobStore((s) => s.draft.conflictPolicy);
  const radioProps = useRadioGroup(VALUES, policy, (next) => {
    void useJobStore.getState().setConflictPolicy(next);
  });

  return (
    <div
      role="radiogroup"
      aria-label={conflictPolicyCopy(outputMode).groupLabel}
      className="inline-flex h-7 rounded-md border border-line-subtle bg-surface-canvas"
    >
      {OPTIONS.map((opt, index) => {
        const selected = opt.value === policy;
        return (
          <button
            key={opt.value}
            {...radioProps(index)}
            type="button"
            className={cn(
              "grow whitespace-nowrap px-1 first:rounded-l-md last:rounded-r-md focus-visible:focus-ring",
              selected
                ? "bg-surface-selected text-ink font-ui"
                : "text-ink-muted",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
