/* Keel — design tokens, formatting, and the MUI theme for Material
 * React Table. One accent colour, neutral surfaces, square corners (repo
 * rule: 0 radius). Colour is reserved for state and for the primary action. */

import { createTheme } from "@mui/material/styles";
import { createElement } from "react";
import {
  Columns3, Ellipsis, FileSearch, FolderOpen, History, LayoutGrid, ListFilter, Maximize2, Minimize2, Rows3, ScanSearch, Search, Table2, X,
  type LucideIcon,
} from "lucide-react";
import type { MRT_RowData, MRT_TableOptions } from "material-react-table";
import type { GroupColor, ViewKind } from "./types";

/* ── Tokens ───────────────────────────────────────────────────────── */

export const ACCENT = "#5e6ad2"; // Linear-style indigo: primary actions, focus, selection

export const GROUP_COLORS: Record<GroupColor, { dot: string; chip: string; line: string; hex: string }> = {
  blue: { dot: "bg-blue-600", chip: "bg-blue-600 text-white", line: "bg-blue-600", hex: "#2563eb" },
  green: { dot: "bg-emerald-600", chip: "bg-emerald-600 text-white", line: "bg-emerald-600", hex: "#059669" },
  amber: { dot: "bg-amber-500", chip: "bg-amber-500 text-neutral-950", line: "bg-amber-500", hex: "#f59e0b" },
  violet: { dot: "bg-violet-600", chip: "bg-violet-600 text-white", line: "bg-violet-600", hex: "#7c3aed" },
  rose: { dot: "bg-rose-600", chip: "bg-rose-600 text-white", line: "bg-rose-600", hex: "#e11d48" },
  cyan: { dot: "bg-cyan-600", chip: "bg-cyan-600 text-white", line: "bg-cyan-600", hex: "#0891b2" },
  grey: { dot: "bg-neutral-500", chip: "bg-neutral-500 text-white", line: "bg-neutral-500", hex: "#737373" },
};

export const muiTheme = createTheme({
  shape: { borderRadius: 0 },
  palette: {
    primary: { main: ACCENT },
    text: { primary: "#171717", secondary: "#525252" },
    divider: "#e5e5e5",
    background: { default: "#ffffff", paper: "#ffffff" },
  },
  typography: {
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Inter, sans-serif',
    fontSize: 13,
  },
  components: {
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiTooltip: { defaultProps: { arrow: false, enterDelay: 400 } },
  },
});

/* Material React Table ships Material icons. These swap the toolbar ones for
 * the same thin-stroke set used everywhere else. MRT's own props are dropped. */
const mrtIcon = (Icon: LucideIcon) => () => createElement(Icon, { size: 16, strokeWidth: 1.7 });
const MRT_ICONS = {
  FilterListIcon: mrtIcon(ListFilter),
  FilterListOffIcon: mrtIcon(ListFilter),
  ViewColumnIcon: mrtIcon(Columns3),
  DensityLargeIcon: mrtIcon(Rows3),
  DensityMediumIcon: mrtIcon(Rows3),
  DensitySmallIcon: mrtIcon(Rows3),
  FullscreenIcon: mrtIcon(Maximize2),
  FullscreenExitIcon: mrtIcon(Minimize2),
  SearchIcon: () => createElement(Search, { size: 15, strokeWidth: 1.7, style: { marginRight: 6 } }),
  CloseIcon: mrtIcon(X),
  MoreHorizIcon: mrtIcon(Ellipsis),
};

/** Shared Material React Table defaults: compact, quiet chrome, numbers that line up. */
export function mrtDefaults<T extends MRT_RowData>(): Partial<MRT_TableOptions<T>> {
  return {
    initialState: { density: "compact" },
    icons: MRT_ICONS,
    enableColumnResizing: true,
    columnResizeMode: "onEnd",
    layoutMode: "grid-no-grow",
    enableStickyHeader: true,
    muiTablePaperProps: { elevation: 0, sx: { border: "none", boxShadow: "none" } },
    muiTableContainerProps: { sx: { maxHeight: "100%" } },
    muiTableHeadCellProps: {
      sx: {
        fontSize: 12,
        fontWeight: 500,
        color: "#737373",
        backgroundColor: "#ffffff",
        borderBottom: "1px solid #e5e5e5",
        py: "6px",
        lineHeight: "18px",
        "& .Mui-TableHeadCell-Content-Wrapper": { whiteSpace: "nowrap" },
        // Column menus and sort arrows appear on hover, so labels get the room.
        "& .MuiIconButton-root, & .MuiTableSortLabel-icon": { opacity: 0, transition: "opacity 120ms" },
        "&:hover .MuiIconButton-root, &:hover .MuiTableSortLabel-icon, & .Mui-active .MuiTableSortLabel-icon": { opacity: 1 },
      },
    },
    muiTableBodyCellProps: {
      sx: {
        fontSize: 13,
        py: "4px",
        lineHeight: "20px",
        borderBottom: "1px solid #f4f4f5",
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
      },
    },
    muiTopToolbarProps: { sx: { minHeight: 44, px: 1, borderBottom: "1px solid #ededed" } },
    muiBottomToolbarProps: { sx: { minHeight: 40, boxShadow: "none", borderTop: "1px solid #ededed" } },
    muiSearchTextFieldProps: {
      size: "small",
      variant: "outlined",
      placeholder: "Search this grid",
      sx: { "& .MuiInputBase-root": { height: 30, fontSize: 13 } },
    },
    // Selection gets its own action bar in the toolbar, so hide MRT's banner.
    positionToolbarAlertBanner: "none",
    muiTableBodyRowProps: { hover: true, sx: { height: 34 } },
  };
}

/* ── Formatting ───────────────────────────────────────────────────── */

export const fmt = (n: number, dp = 2) =>
  n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });

export const fmtUnits = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 6 });

export const inputCls =
  "h-8 w-full border border-neutral-300 bg-white px-2 text-[13px] text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-[#5e6ad2] focus:ring-1 focus:ring-[#5e6ad2]";

/* ── Tabs ─────────────────────────────────────────────────────────── */

export const TAB_MIME = "application/x-keel-tab";

export const KIND_ICON: Record<ViewKind, typeof Table2> = {
  start: LayoutGrid,
  grid: Table2,
  detail: ScanSearch,
  smf: FileSearch,
  history: History,
  portfolio: FolderOpen,
};
