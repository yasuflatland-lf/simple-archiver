import { Folder, Package } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useChooseOutputDir } from "@/hooks/useChooseOutputDir";
import { selectFirstPreview, useJobStore } from "@/store/jobStore";

/**
 * The result-led hero of the OUTPUT rail. One card answers "where + what will I
 * get", folding the destination (with a Change action) and the landing preview
 * into a single block — replacing the old standalone Destination summary and the
 * separate hero path (and their duplicate directory line).
 *
 * State precedence: no destination -> empty/Required; else (zip) preview error
 * -> alert; else loading (firstPreview === null) -> placeholder; else ready.
 */
export function ResultPreview() {
  const outputDir = useJobStore((s) => s.draft.outputDir);
  const outputMode = useJobStore((s) => s.draft.outputMode);
  const items = useJobStore((s) => s.draft.items);
  const firstPreview = useJobStore(selectFirstPreview);
  const previewError = useJobStore((s) => s.previewError);
  const choose = useChooseOutputDir();

  const count = items.length;

  if (outputDir === null) {
    return (
      <div
        data-testid="result-preview"
        className="flex flex-col gap-2 rounded-lg border border-line-subtle bg-surface-panel p-4"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-ui text-ink-muted">Result preview</span>
          <span className="text-xs text-status-warning-foreground">
            Required
          </span>
        </div>
        <div className="flex flex-col items-center gap-2 py-2 text-center">
          <p className="text-ink-muted">
            Choose a destination to preview the result
          </p>
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={() => void choose()}
          >
            Choose folder…
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="result-preview"
      className="flex flex-col gap-2 rounded-lg border border-line-subtle bg-surface-panel p-4"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-ui text-ink-muted">Result preview</span>
        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={() => void choose()}
        >
          Change…
        </Button>
      </div>

      {outputMode === "folder" ? (
        <div className="flex items-center gap-2">
          <Folder
            aria-hidden="true"
            className="size-5 shrink-0 text-ink-muted"
          />
          <span className="font-mono text-xs text-ink wrap-anywhere">
            {count > 0 ? `${items[0].outputStem}/` : "<archive name>/"}
          </span>
          {count > 0 ? (
            <span className="ml-auto shrink-0 text-xs text-ink-muted">
              {count} {count === 1 ? "archive" : "archives"}
            </span>
          ) : null}
        </div>
      ) : previewError ? (
        <p
          role="alert"
          className="text-xs text-status-danger-foreground wrap-anywhere"
        >
          {previewError}
        </p>
      ) : (
        // Folder mode is handled above, so the trailing else is the zip ready/loading state.
        <div className="flex items-center gap-2">
          <Package
            aria-hidden="true"
            className="size-5 shrink-0 text-ink-muted"
          />
          {firstPreview ? (
            <span className="font-mono text-xs text-ink wrap-anywhere">
              {firstPreview}
            </span>
          ) : (
            <span className="text-ink-muted">Preparing preview…</span>
          )}
          {count > 0 ? (
            <span className="ml-auto shrink-0 text-xs text-ink-muted">
              {count} {count === 1 ? "file" : "files"}
            </span>
          ) : null}
        </div>
      )}

      <p className="truncate font-mono text-xs text-ink" title={outputDir}>
        {outputDir}
      </p>
    </div>
  );
}
