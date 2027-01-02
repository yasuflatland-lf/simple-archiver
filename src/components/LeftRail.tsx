import type { ReactNode } from "react";

import { ConflictPolicySelect } from "@/components/ConflictPolicySelect";
import { NamingRuleForm } from "@/components/NamingRuleForm";
import { OutputModeToggle } from "@/components/OutputModeToggle";
import { usePlatform } from "@/components/platform-context";
import { ResultPreview } from "@/components/ResultPreview";
import { StartNumberForm } from "@/components/StartNumberForm";
import { DEFAULT_RAIL_WIDTH } from "@/lib/rail-width";
import { useJobStore } from "@/store/jobStore";

/**
 * The macOS overlay title bar puts the traffic lights over the top of the rail.
 * Keep the empty 36px drag band outside the scroll area so rail content can't
 * slide under them.
 */
function RailFrame({ children }: { children: ReactNode }) {
  const platform = usePlatform();
  return (
    <aside
      aria-label="Output settings"
      className={
        platform === "mac"
          ? "flex min-h-0 w-full flex-col bg-muted/40"
          : "flex min-h-0 w-full overflow-auto bg-muted/40"
      }
    >
      {platform === "mac" ? (
        <>
          <div className="h-9 shrink-0" data-tauri-drag-region="" />
          <div className="flex min-h-0 flex-1 overflow-auto">{children}</div>
        </>
      ) : (
        children
      )}
    </aside>
  );
}

/**
 * The left rail: the fixed column of OUTPUT settings. It is a
 * result-led layout — the mode pill picks the output shape, the ResultPreview
 * card is the visual anchor ("where + what will I get"), and the mode-specific
 * controls (zip: naming + start number; folder: collision policy) feed it.
 *
 * The rail fills its resizable pane (width owned by AppShell). On a viewport too
 * short to fit, it scrolls internally; its content wrapper never collapses below
 * {@link DEFAULT_RAIL_WIDTH}, so a narrower pane scrolls horizontally rather than
 * clipping. It is a labelled complementary landmark (an <aside>).
 */
export function LeftRail() {
  const outputMode = useJobStore((s) => s.draft.outputMode);

  return (
    <RailFrame>
      <div
        data-testid="rail-content"
        className="flex min-h-full w-full flex-col gap-4 px-5 py-4"
        style={{ minWidth: `${DEFAULT_RAIL_WIDTH}px` }}
      >
        {/* Primary "what do you want to do?" choice. */}
        <OutputModeToggle />

        {/* Result-led hero: destination + landing preview in one card. */}
        <ResultPreview />

        {/* Mode-specific controls feed the preview above. */}
        {outputMode === "folder" ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              If a folder exists
            </span>
            <ConflictPolicySelect />
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium uppercase tracking-[0.96px] text-muted-foreground">
              Naming
            </span>
            <div className="flex items-start gap-2">
              <div className="flex-1">
                <NamingRuleForm hideLabel />
              </div>
              <div className="w-20">
                <StartNumberForm hideLabel />
              </div>
            </div>
          </div>
        )}
      </div>
    </RailFrame>
  );
}
