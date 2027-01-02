import * as React from "react";

import { Button } from "@/components/ui/button";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * ConfirmDialog — lightweight self-contained modal for destructive confirmations.
 * Renders nothing when `open` is false. All visible text comes from props; no
 * hard-coded strings are embedded in this component.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps): React.ReactElement | null {
  const titleId = React.useId();
  const descriptionId = React.useId();
  const confirmRef = React.useRef<HTMLButtonElement>(null);

  // Move focus to the Confirm button when the dialog opens.
  React.useEffect(() => {
    if (open) {
      confirmRef.current?.focus();
    }
  }, [open]);

  // Close on Escape key.
  React.useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onCancel();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onCancel]);

  if (!open) {
    return null;
  }

  return (
    <>
      {/* Backdrop — clicking it calls onCancel. Hidden from AT since the dialog panel handles semantics. */}
      <div
        className="fixed inset-0 z-50 bg-black/50"
        onClick={onCancel}
        aria-hidden="true"
      />
      {/*
        Dialog panel — positioned above the backdrop; stop propagation so panel
        clicks do not reach the backdrop. A native <dialog open> defaults to
        `width/height: fit-content` and Tailwind Preflight zeroes its margin,
        which would collapse this flex container to the card and pin it
        top-left. `m-0 h-full w-full` make the dialog fill the viewport so the
        card stays centered on screen.
      */}
      <dialog
        open
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="fixed inset-0 z-[51] m-0 flex h-full w-full items-center justify-center border-0 bg-transparent p-0"
      >
        {/* Stop click propagation on the content card so clicks here do not bubble to the backdrop. */}
        <div
          className="w-full max-w-[400px] rounded-xl border border-line-strong bg-surface-popover p-6 text-ink shadow-[0_16px_48px_rgba(0,0,0,0.3)]"
          onClick={(e) => e.stopPropagation()}
          role="none"
        >
          <h2 id={titleId} className="mb-2 text-[15px] font-ui leading-none">
            {title}
          </h2>
          {description && (
            <p id={descriptionId} className="mb-6 text-[13px] text-ink-muted">
              {description}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              {cancelLabel}
            </Button>
            <Button
              type="button"
              variant="default"
              ref={confirmRef}
              onClick={onConfirm}
            >
              {confirmLabel}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
