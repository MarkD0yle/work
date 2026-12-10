/* Keel — design tokens, formatting, and the MUI theme for Material
 * React Table. One accent colour, neutral surfaces, square corners (repo
 * rule: 0 radius). Colour is reserved for state and for the primary action. */

import { createTheme } from "@mui/material/styles";
import { createElement } from "react";
import {
  ArrowDown, Check, ChevronsUpDown, Columns3, Ellipsis, EyeOff, FileSearch, FolderOpen, GripVertical, History, LayoutGrid, ListFilter,
  Maximize2, Minimize2, Minus, Pin, Rows3, ScanSearch, Search, Table2, X,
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

/* Square check boxes drawn to match the rest of the UI (Material's are
 * heavier and a different shape). */
const box = (on: boolean, mark?: LucideIcon) =>
  createElement(
    "span",
    {
      style: {
        display: "flex", width: 14, height: 14, alignItems: "center", justifyContent: "center",
        border: `1px solid ${on ? ACCENT : "#c4c4c8"}`, background: on ? ACCENT : "#ffffff", color: "#ffffff",
      },
    },
    mark ? createElement(mark, { size: 11, strokeWidth: 3 }) : null,
  );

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
    MuiTooltip: {
      defaultProps: { arrow: false, enterDelay: 400 },
      styleOverrides: { tooltip: { backgroundColor: "#262626", fontSize: 11.5, fontWeight: 400, padding: "4px 8px", borderRadius: 0 } },
    },
    MuiCheckbox: {
      defaultProps: { icon: box(false), checkedIcon: box(true, Check), indeterminateIcon: box(true, Minus) },
      styleOverrides: { root: { padding: 5, borderRadius: 0, "&.Mui-focusVisible": { outline: `2px solid ${ACCENT}`, outlineOffset: -2 } } },
    },
    MuiIconButton: {
      styleOverrides: { root: { borderRadius: 0, color: "#525252", "&:hover": { backgroundColor: "#f4f4f5", color: "#171717" } } },
    },
    // Menus (row actions, column list) get the same look as the app's own menus.
    MuiMenu: { styleOverrides: { paper: { border: "1px solid #e5e5e5", boxShadow: "0 12px 28px rgba(23,23,23,0.10)", marginTop: 4 }, list: { padding: "4px 0" } } },
    MuiMenuItem: { styleOverrides: { root: { fontSize: 13, minHeight: 30, paddingTop: 2, paddingBottom: 2, "&:hover": { backgroundColor: "#f4f4f5" } } } },
    // Column picker: small switches, sentence-case buttons.
    MuiSwitch: { defaultProps: { size: "small" } },
    MuiButton: { styleOverrides: { root: { textTransform: "none", fontSize: 12, fontWeight: 500, minWidth: 0, padding: "2px 8px" } } },
    MuiFormControlLabel: { styleOverrides: { label: { fontSize: 13 } } },
    MuiListItemIcon: { styleOverrides: { root: { minWidth: "26px !important", color: "#737373" } } },
    MuiOutlinedInput: {
      styleOverrides: {
        notchedOutline: { borderColor: "#e5e5e5" },
        root: { "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderWidth: 1 } },
      },
    },
  },
});

/* Material React Table ships Material icons. These swap them for the same
 * thin-stroke set used everywhere else. `keep` forwards MRT's class name,
 * which the sort arrow needs to flip direction. */
const mrtIcon = (Icon: LucideIcon, size = 16, keep = false) => (p: { className?: string }) =>
  createElement(Icon, { size, strokeWidth: 1.7, className: keep ? p.className : undefined });
const MRT_ICONS = {
  FilterListIcon: mrtIcon(ListFilter),
  FilterListOffIcon: mrtIcon(ListFilter),
  ViewColumnIcon: mrtIcon(Columns3),
  DensityLargeIcon: mrtIcon(Rows3),
  DensityMediumIcon: mrtIcon(Rows3),
  DensitySmallIcon: mrtIcon(Rows3),
  FullscreenIcon: mrtIcon(Maximize2),
  FullscreenExitIcon: mrtIcon(Minimize2),
  SearchIcon: () => createElement(Search, { size: 14, strokeWidth: 1.7, style: { marginRight: 6, color: "#737373" } }),
  CloseIcon: mrtIcon(X, 14),
  MoreHorizIcon: mrtIcon(Ellipsis),
  ArrowDownwardIcon: mrtIcon(ArrowDown, 14, true),
  SyncAltIcon: mrtIcon(ChevronsUpDown, 13, true),
  PushPinIcon: mrtIcon(Pin, 14),
  DragHandleIcon: mrtIcon(GripVertical, 14),
  VisibilityOffIcon: mrtIcon(EyeOff, 15),
};

const EDGE = "#e5e5e5";

/** Shared Material React Table defaults, styled after Linear's lists:
 *  quiet header, hairline rows, controls that appear when you need them. */
export function mrtDefaults<T extends MRT_RowData>(): Partial<MRT_TableOptions<T>> {
  return {
    initialState: { density: "compact" },
    icons: MRT_ICONS,
    // Hiding, pinning and filtering live in the toolbar, so headers stay clean.
    enableColumnActions: false,
    enableColumnResizing: true,
    columnResizeMode: "onEnd",
    layoutMode: "grid-no-grow",
    enableStickyHeader: true,
    mrtTheme: { baseBackgroundColor: "#ffffff", selectedRowBackgroundColor: "#f1f2fd", menuBackgroundColor: "#ffffff" },
    muiTablePaperProps: { elevation: 0, sx: { border: "none", boxShadow: "none" } },
    muiTableContainerProps: { sx: { maxHeight: "100%" } },
    muiTableHeadCellProps: ({ column }) => ({
      sx: {
        fontSize: 12,
        fontWeight: 500,
        color: "#737373",
        backgroundColor: "#ffffff",
        borderBottom: `1px solid ${EDGE}`,
        py: "6px",
        lineHeight: "18px",
        "& .Mui-TableHeadCell-Content-Wrapper": { whiteSpace: "nowrap" },
        "&:hover": { color: "#171717" },
        // Sort arrow: hidden until the column is sorted, hinted on hover.
        "& .MuiTableSortLabel-root": { width: 16, ml: "2px" },
        "& .MuiTableSortLabel-icon": { opacity: "1 !important", color: `${ACCENT} !important`, stroke: ACCENT, margin: 0, transition: "opacity 120ms" },
        '&[aria-sort="none"] .MuiTableSortLabel-icon': { opacity: "0 !important", color: "#a3a3a3 !important", stroke: "#a3a3a3" },
        '&[aria-sort="none"]:hover .MuiTableSortLabel-icon, &[aria-sort="none"]:focus-within .MuiTableSortLabel-icon': { opacity: "1 !important" },
        // Resize handle: only while pointing at the header.
        "& .Mui-TableHeadCell-ResizeHandle-Wrapper": { opacity: 0, transition: "opacity 120ms" },
        "&:hover .Mui-TableHeadCell-ResizeHandle-Wrapper": { opacity: 1 },
        // Filter row inputs.
        "& .MuiCollapse-root .MuiInputBase-root": { height: 26, fontSize: 12, backgroundColor: "#ffffff" },
        "& .MuiCollapse-root .MuiInputBase-input": { padding: "0 6px" },
        ...pinEdge(column),
      },
    }),
    muiTableBodyCellProps: ({ column }) => ({
      sx: {
        fontSize: 13,
        py: "4px",
        lineHeight: "20px",
        borderBottom: "1px solid #f4f4f5",
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
        // Row menu button: shown for the row you point at or focus.
        "& .MuiIconButton-root": { opacity: 0, width: 28, height: 28, transition: "opacity 120ms" },
        "tr:hover & .MuiIconButton-root, &:focus-within .MuiIconButton-root, & .MuiIconButton-root[aria-expanded='true']": { opacity: 1 },
        ...pinEdge(column),
      },
    }),
    muiFilterTextFieldProps: { variant: "outlined", size: "small", placeholder: "Filter", sx: { minWidth: 0, width: "100%" } },
    muiTopToolbarProps: {
      sx: {
        minHeight: 44,
        px: 1,
        borderBottom: "1px solid #ededed",
        // Compact grey search field, as in Linear's list header.
        "& .MuiTextField-root": { width: 200, minWidth: 0 },
        "& .MuiTextField-root .MuiInputBase-root": { height: 28, fontSize: 13, backgroundColor: "#f4f4f5", paddingLeft: "8px", paddingRight: "2px" },
        "& .MuiTextField-root .MuiOutlinedInput-notchedOutline": { borderColor: "transparent" },
        "& .MuiTextField-root .MuiInputBase-root:hover .MuiOutlinedInput-notchedOutline": { borderColor: EDGE },
        "& .MuiTextField-root .MuiInputBase-root.Mui-focused": { backgroundColor: "#ffffff" },
        "& .MuiTextField-root .MuiIconButton-root": { width: 22, height: 22, padding: 0 },
      },
    },
    muiBottomToolbarProps: { sx: { minHeight: 40, boxShadow: "none", borderTop: "1px solid #ededed" } },
    muiSearchTextFieldProps: { size: "small", variant: "outlined", placeholder: "Search" },
    // Selection gets its own action bar in the toolbar, so hide MRT's banner.
    positionToolbarAlertBanner: "none",
    muiTableBodyRowProps: { hover: true, sx: { height: 34 } },
  };
}

/* Pinned columns: one hairline on the scrolling edge, not a drop shadow. */
function pinEdge(column: { getIsPinned: () => false | "left" | "right"; getIsLastColumn: (p: "left") => boolean; getIsFirstColumn: (p: "right") => boolean }) {
  const pin = column.getIsPinned();
  if (!pin) return {};
  const edge = pin === "left" ? column.getIsLastColumn("left") : column.getIsFirstColumn("right");
  return {
    // Solid, so scrolled cells never show through a pinned column.
    opacity: 1,
    '&[data-pinned="true"]:before': { backgroundColor: "#ffffff", boxShadow: edge ? `inset ${pin === "left" ? "-1px" : "1px"} 0 0 ${EDGE}` : "none" },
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
