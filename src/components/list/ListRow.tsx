import { FileArchive, Folder } from "lucide-react";
import * as React from "react";

import {
  COLUMN_GAP,
  ROW_PADDING_LEFT,
  ROW_PADDING_RIGHT,
} from "@/lib/list-columns";
import { cn } from "@/lib/utils";

export type RowKind = "archive" | "folder";

export interface ListRowProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  ordinal: string;
  kind: RowKind;
  source: string;
  sourceTitle: string;
  output: string | null;
  status?: React.ReactNode;
  actions?: React.ReactNode;
  selected?: boolean;
  template: string;
}

export const ListRow: React.ForwardRefExoticComponent<
  ListRowProps & React.RefAttributes<HTMLDivElement>
> = React.memo(
  React.forwardRef<HTMLDivElement, ListRowProps>(function ListRow(
    {
      ordinal,
      kind,
      source,
      sourceTitle,
      output,
      status,
      actions,
      selected,
      template,
      className,
      style,
      ...props
    },
    ref,
  ) {
    const Icon = kind === "archive" ? FileArchive : Folder;
    // These rows belong to an ARIA grid. Native tr and td require a table.
    /* oxlint-disable jsx-a11y/prefer-tag-over-role */
    return (
      <div
        aria-selected={selected}
        {...props}
        ref={ref}
        role="row"
        className={cn(
          "group grid h-[36px] items-center border-b border-line-subtle text-[12px] text-ink-muted",
          selected ? "bg-surface-selected" : "hover:bg-surface-row-hover",
          className,
        )}
        style={{
          gridTemplateColumns: template,
          columnGap: COLUMN_GAP,
          paddingLeft: ROW_PADDING_LEFT,
          paddingRight: ROW_PADDING_RIGHT,
          ...style,
        }}
      >
        <div role="gridcell" className="font-mono text-ink-faint">
          {ordinal}
        </div>
        <div role="gridcell">
          <Icon
            size={14}
            aria-label={kind === "archive" ? "Archive" : "Folder"}
          />
        </div>
        <div
          role="gridcell"
          className="min-w-0 truncate text-[13px] text-ink"
          title={sourceTitle}
        >
          {source}
        </div>
        <div
          role="gridcell"
          className="min-w-0 truncate font-mono"
          title={output ?? undefined}
        >
          <span className="inline whitespace-nowrap" data-list-measure="output">
            {output}
          </span>
        </div>
        <div role="gridcell" className="min-w-0 truncate">
          <span className="inline whitespace-nowrap" data-list-measure="status">
            {status}
          </span>
        </div>
        <div
          role="gridcell"
          className="flex items-center justify-end opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
        >
          {actions}
        </div>
      </div>
    );
    /* oxlint-enable jsx-a11y/prefer-tag-over-role */
  }),
);
