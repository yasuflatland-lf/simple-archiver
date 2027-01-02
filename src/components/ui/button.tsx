import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const actionClasses =
  "rounded-full bg-action text-action-ink hover:bg-action-hover";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-ui text-[13px] transition-colors duration-150 focus-visible:focus-ring disabled:pointer-events-none disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: actionClasses,
        brand: actionClasses,
        destructive: "rounded-full bg-status-danger-foreground text-white",
        outline:
          "rounded-full border border-line-strong bg-surface-control text-ink hover:bg-surface-selected",
        secondary: "rounded-full bg-surface-selected text-ink",
        ghost:
          "rounded-md text-ink-muted hover:bg-surface-row-hover hover:text-ink",
        link: "text-ink underline underline-offset-4",
      },
      size: {
        default: "h-7 px-3",
        sm: "h-6 gap-1.5 px-2 text-[12px]",
        lg: "h-8 px-4",
        icon: "size-7",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
      data-variant={variant ?? "default"}
    />
  );
}

export { Button, buttonVariants };
