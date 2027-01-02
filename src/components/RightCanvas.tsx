import { useRef } from "react";

import { CanvasToolbar } from "@/components/CanvasToolbar";
import { EmptyQueue } from "@/components/EmptyQueue";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LastBatchChip } from "@/components/LastBatchChip";
import { Ledger } from "@/components/Ledger";
import { usePlatform } from "@/components/platform-context";
import { TaskList } from "@/components/TaskList";
import { canvasPhase } from "@/lib/canvas-phase";
import { useJobStore } from "@/store/jobStore";

/** Keep the toolbar and alert above the scrolling queue or results. */
export function RightCanvas() {
  const platform = usePlatform();
  const itemCount = useJobStore((s) => s.draft.items.length);
  const running = useJobStore((s) => s.running);
  const hasSummary = useJobStore((s) => s.summary !== null);
  const cleared = useJobStore((s) => s.cleared);

  const phase = canvasPhase({ itemCount, running, hasSummary, cleared });
  const showQueue = phase === "queued" || phase === "running";

  // The scroller is handed to the queue so a row drag near the top/bottom edge
  // auto-scrolls this container (see ReorderDndProvider's edge auto-scroll).
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  return (
    <main aria-label="Work area" className="flex min-w-0 flex-1 flex-col">
      <CanvasToolbar draggable={platform === "mac"} />
      <ErrorBanner />
      <div
        ref={scrollContainerRef}
        className={`min-h-0 flex-1 overflow-y-auto py-4${showQueue ? "" : " px-6"}`}
      >
        <LastBatchChip />
        {phase === "empty" && <EmptyQueue />}
        {showQueue && <TaskList scrollContainerRef={scrollContainerRef} />}
        {phase === "results" && <Ledger />}
      </div>
    </main>
  );
}
