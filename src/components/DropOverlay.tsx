interface DropOverlayProps {
  /** Whether a drag is currently over the window. */
  visible: boolean;
}

/**
 * A full-window overlay shown while the user drags files/folders over the app.
 * Purely presentational and non-interactive (`pointer-events-none`) so it never
 * intercepts the OS drop; the drop itself is handled by `useFileDrop` at the
 * app root.
 */
export function DropOverlay({ visible }: DropOverlayProps) {
  if (!visible) return null;
  return (
    <div
      data-testid="drop-overlay"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 bg-[color-mix(in_srgb,var(--surface-window)_80%,transparent)] transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none"
    >
      <div className="absolute inset-2 flex items-center justify-center rounded-lg border border-dashed border-signal">
        <p className="text-[0.9375rem] font-ui text-ink">Drop to add</p>
      </div>
    </div>
  );
}
