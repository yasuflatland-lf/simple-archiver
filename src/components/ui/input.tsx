import type * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "file:text-ink placeholder:text-ink-muted selection:bg-action selection:text-action-ink flex h-7 w-full min-w-0 rounded-md border border-line-subtle bg-surface-canvas px-3 py-1 text-[13px] text-ink transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50",
        "focus:border-signal focus:focus-ring aria-invalid:border-status-danger-foreground focus:aria-invalid:border-status-danger-foreground",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
