import type { ResizableColumn } from "@/lib/list-columns";

export interface ListColumnMeasurer {
  measure(container: HTMLElement, column: ResizableColumn): number | null;
}

export const domListMeasurer: ListColumnMeasurer = {
  measure(container, column) {
    let widest = 0;
    for (const element of container.querySelectorAll(
      `[data-list-measure="${column}"]`,
    )) {
      widest = Math.max(widest, element.getBoundingClientRect().width);
    }
    return widest === 0 ? null : Math.ceil(widest);
  },
};
