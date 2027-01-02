import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import type { ReactElement } from "react";

import { currentPlatform } from "@/lib/platform";
import { shortcutLabel } from "@/lib/shortcuts";
import { addFilesViaDialog, addFoldersViaDialog } from "@/store/job-actions";

const items = [
  { label: "Add files…", shortcut: "addFiles", select: addFilesViaDialog },
  { label: "Add folder…", shortcut: "addFolders", select: addFoldersViaDialog },
] as const;

export function AddMenu({
  children,
}: {
  children: ReactElement;
}): ReactElement {
  const platform = currentPlatform();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="z-50 min-w-[200px] rounded-[10px] border border-line-strong bg-surface-popover p-1 text-[13px] text-ink shadow-[0_8px_24px_rgba(0,0,0,0.3)]"
        >
          {items.map(({ label, shortcut, select }) => (
            <DropdownMenu.Item
              key={shortcut}
              onSelect={select}
              className="flex h-7 cursor-default items-center justify-between gap-3 rounded-md px-2 outline-none select-none data-[highlighted]:bg-surface-menu-hover"
            >
              {label}
              <span className="font-mono text-xs text-ink-muted">
                {shortcutLabel(shortcut, platform)}
              </span>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
