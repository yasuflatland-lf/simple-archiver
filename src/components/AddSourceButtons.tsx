import { FilePlus, FolderPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { addFilesViaDialog, addFoldersViaDialog } from "@/store/job-actions";

interface AddSourceButtonsProps {
  /** Button size; defaults to "sm" for the toolbar. */
  size?: "sm" | "default";
}

/**
 * The two browse fallbacks for adding sources: a rar/zip-filtered file picker and
 * a folder picker. Rendered by EmptyQueue (the empty-state drop zone in the right
 * canvas) as the keyboard / no-drag fallback for adding sources.
 */
export function AddSourceButtons({ size = "sm" }: AddSourceButtonsProps) {
  return (
    <div className="flex gap-2">
      <Button variant="outline" size={size} onClick={addFilesViaDialog}>
        <FilePlus aria-hidden="true" />
        Add files
      </Button>
      <Button variant="outline" size={size} onClick={addFoldersViaDialog}>
        <FolderPlus aria-hidden="true" />
        Add folder
      </Button>
    </div>
  );
}
