import { ArrowDownToLine } from "lucide-react";

import { AddMenu } from "@/components/AddMenu";
import { Button } from "@/components/ui/button";

/**
 * The empty-state shown in the main region when the queue has no items. Makes
 * drag-and-drop the hero (it accepts both files and folders), with a
 * browse menu as the keyboard/no-DnD fallback. `h-full` so it fills the
 * scroll region and centers its content.
 */
export function EmptyQueue() {
  return (
    <div
      data-testid="empty-queue"
      className="flex h-full flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed border-border p-10 text-center text-muted-foreground"
    >
      <ArrowDownToLine aria-hidden="true" className="size-8" />
      <p className="text-base font-medium text-foreground">
        Drag &amp; drop files or folders
      </p>
      <p className="text-sm">
        Drop .rar / .zip files or whole folders here to queue them.
      </p>
      <AddMenu>
        <Button type="button" variant="outline">
          Add files or folders
        </Button>
      </AddMenu>
    </div>
  );
}
