/* Keel — options for the small tables inside forms and panels: no toolbars, sorting or paging. */

import type { MRT_RowData } from "material-react-table";
import type { ReactNode } from "react";
import { mrtDefaults } from "./tokens";

export function subGridOptions<T extends MRT_RowData>(empty: ReactNode) {
  return {
    ...mrtDefaults<T>(),
    enableTopToolbar: false,
    enableBottomToolbar: false,
    enableColumnActions: false,
    enableSorting: false,
    enablePagination: false,
    enableColumnResizing: false,
    layoutMode: "grid" as const,
    renderEmptyRowsFallback: () => <div className="px-4 py-6 text-center text-[12px] text-neutral-500">{empty}</div>,
  };
}
