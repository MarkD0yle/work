/* Keel — design tokens, formatting, and the MUI theme for Material
 * React Table. One accent colour, neutral surfaces, square corners (repo
 * rule: 0 radius). Colour is reserved for state and for the primary action. */

import { createTheme } from "@mui/material/styles";
import { createElement } from "react";
import { Receipt,
  ArrowDown, Check, ChevronsUpDown, Columns3, Ellipsis, EyeOff, FileSearch, FolderOpen, GripVertical, History, LayoutGrid, ListFilter,
  Maximize2, Minimize2, Minus, Pin, Rows3, ScanSearch, Search, Table2, X,
  type LucideIcon,
} from "lucide-react";
import type { MRT_RowData, MRT_TableOptions } from "material-react-table";
import type { GroupColor, Transaction, ViewKind } from "./types";

/* ── Tokens ───────────────────────────────────────────────────────── */

/** The one accent. Resolved by CSS, so it follows the theme (see keel.css). */
export const ACCENT = "var(--color-keel)";

export const GROUP_COLORS: Record<GroupColor, { dot: string; chip: string; line: string; hex: string }> = {
  blue: { dot: "bg-blue-600", chip: "bg-blue-600 text-[#fff]", line: "bg-blue-600", hex: "#2563eb" },
  green: { dot: "bg-emerald-600", chip: "bg-emerald-600 text-[#fff]", line: "bg-emerald-600", hex: "#059669" },
  amber: { dot: "bg-amber-500", chip: "bg-amber-500 text-neutral-950", line: "bg-amber-500", hex: "#f59e0b" },
  violet: { dot: "bg-violet-600", chip: "bg-violet-600 text-[#fff]", line: "bg-violet-600", hex: "#7c3aed" },
  rose: { dot: "bg-rose-600", chip: "bg-rose-600 text-[#fff]", line: "bg-rose-600", hex: "#e11d48" },
  cyan: { dot: "bg-cyan-600", chip: "bg-cyan-600 text-[#fff]", line: "bg-cyan-600", hex: "#0891b2" },
  grey: { dot: "bg-neutral-500", chip: "bg-neutral-500 text-[#fff]", line: "bg-neutral-500", hex: "#737373" },
};

/* Square check boxes drawn to match the rest of the UI (Material's are
 * heavier and a different shape). */
const box = (on: boolean, mark?: LucideIcon) =>
  createElement(
    "span",
    {
      style: {
        display: "flex", width: 14, height: 14, alignItems: "center", justifyContent: "center",
        border: `1px solid ${on ? ACCENT : "var(--color-neutral-300)"}`, background: on ? ACCENT : "var(--color-white)", color: "var(--k-on-accent)",
      },
    },
    mark ? createElement(mark, { size: 11, strokeWidth: 3 }) : null,
  );

export function makeMuiTheme(dark: boolean) {
  return createTheme({
  shape: { borderRadius: 0 },
  palette: dark
    ? { mode: "dark", primary: { main: "#3ddbc0" }, text: { primary: "#f0f3f6", secondary: "#a6b2c0" }, divider: "#242e3a", background: { default: "#11161d", paper: "#11161d" } }
    : { mode: "light", primary: { main: "#0a7d6c" }, text: { primary: "#141a21", secondary: "#4b5560" }, divider: "#e3e6ea", background: { default: "#ffffff", paper: "#ffffff" } },
  typography: {
    fontFamily: '"IBM Plex Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    fontSize: 13,
  },
  components: {
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiTooltip: {
      defaultProps: { arrow: false, enterDelay: 400 },
      styleOverrides: { tooltip: { backgroundColor: "#05080b", border: "1px solid #242e3a", fontSize: 11.5, fontWeight: 400, padding: "4px 8px", borderRadius: 0 } },
    },
    MuiCheckbox: {
      defaultProps: { icon: box(false), checkedIcon: box(true, Check), indeterminateIcon: box(true, Minus) },
      styleOverrides: { root: { padding: 5, borderRadius: 0, "&.Mui-focusVisible": { outline: `2px solid ${ACCENT}`, outlineOffset: -2 } } },
    },
    MuiIconButton: {
      styleOverrides: { root: { borderRadius: 0, color: "var(--color-neutral-600)", "&:hover": { backgroundColor: "var(--color-neutral-100)", color: "var(--color-neutral-900)" } } },
    },
    // Menus (row actions, column list) get the same look as the app's own menus.
    MuiMenu: { styleOverrides: { paper: { border: "1px solid var(--color-neutral-200)", boxShadow: "0 16px 40px rgba(0,0,0,0.22)", backgroundImage: "none", marginTop: 4 }, list: { padding: "4px 0" } } },
    MuiMenuItem: { styleOverrides: { root: { fontSize: 13, minHeight: 30, paddingTop: 2, paddingBottom: 2, "&:hover": { backgroundColor: "var(--color-neutral-100)" } } } },
    // Column picker: small switches, sentence-case buttons.
    MuiSwitch: { defaultProps: { size: "small" } },
    MuiButton: { styleOverrides: { root: { textTransform: "none", fontSize: 12, fontWeight: 500, minWidth: 0, padding: "2px 8px" } } },
    MuiFormControlLabel: { styleOverrides: { label: { fontSize: 13 } } },
    MuiListItemIcon: { styleOverrides: { root: { minWidth: "26px !important", color: "var(--color-neutral-500)" } } },
    MuiOutlinedInput: {
      styleOverrides: {
        notchedOutline: { borderColor: "var(--color-neutral-200)" },
        root: { "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderWidth: 1 } },
      },
    },
  },
  });
}

/* Tables read the mode when they render. The shell sets it before its screens draw. */
let tableDark = false;
export const setTableMode = (dark: boolean) => void (tableDark = dark);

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
  SearchIcon: () => createElement(Search, { size: 14, strokeWidth: 1.7, style: { marginRight: 6, color: "var(--color-neutral-500)" } }),
  CloseIcon: mrtIcon(X, 14),
  MoreHorizIcon: mrtIcon(Ellipsis),
  ArrowDownwardIcon: mrtIcon(ArrowDown, 14, true),
  SyncAltIcon: mrtIcon(ChevronsUpDown, 13, true),
  PushPinIcon: mrtIcon(Pin, 14),
  DragHandleIcon: mrtIcon(GripVertical, 14),
  VisibilityOffIcon: mrtIcon(EyeOff, 15),
};

const EDGE = "var(--color-neutral-200)";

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
    mrtTheme: tableDark
      ? { baseBackgroundColor: "#11161d", selectedRowBackgroundColor: "#15302d", menuBackgroundColor: "#11161d" }
      : { baseBackgroundColor: "#ffffff", selectedRowBackgroundColor: "#e9f5f2", menuBackgroundColor: "#ffffff" },
    muiTablePaperProps: { elevation: 0, sx: { border: "none", boxShadow: "none" } },
    muiTableContainerProps: { sx: { maxHeight: "100%" } },
    muiTableHeadCellProps: ({ column }) => ({
      sx: {
        fontSize: 12,
        fontWeight: 500,
        color: "var(--color-neutral-500)",
        backgroundColor: "var(--color-white)",
        borderBottom: `1px solid ${EDGE}`,
        py: "6px",
        lineHeight: "18px",
        "& .Mui-TableHeadCell-Content-Wrapper": { whiteSpace: "nowrap" },
        "&:hover": { color: "var(--color-neutral-900)" },
        // Sort arrow: hidden until the column is sorted, hinted on hover.
        "& .MuiTableSortLabel-root": { width: 16, ml: "2px" },
        "& .MuiTableSortLabel-icon": { opacity: "1 !important", color: `${ACCENT} !important`, stroke: ACCENT, margin: 0, transition: "opacity 120ms" },
        '&[aria-sort="none"] .MuiTableSortLabel-icon': { opacity: "0 !important", color: "var(--color-neutral-400) !important", stroke: "var(--color-neutral-400)" },
        '&[aria-sort="none"]:hover .MuiTableSortLabel-icon, &[aria-sort="none"]:focus-within .MuiTableSortLabel-icon': { opacity: "1 !important" },
        // Resize handle: only while pointing at the header.
        "& .Mui-TableHeadCell-ResizeHandle-Wrapper": { opacity: 0, transition: "opacity 120ms" },
        "&:hover .Mui-TableHeadCell-ResizeHandle-Wrapper": { opacity: 1 },
        // Filter row inputs.
        "& .MuiCollapse-root .MuiInputBase-root": { height: 26, fontSize: 12, backgroundColor: "var(--color-white)" },
        "& .MuiCollapse-root .MuiInputBase-input": { padding: "0 6px" },
        ...pinEdge(column),
      },
    }),
    muiTableBodyCellProps: ({ column }) => ({
      sx: {
        fontSize: 13,
        py: "4px",
        lineHeight: "20px",
        borderBottom: "1px solid var(--color-neutral-100)",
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
        borderBottom: "1px solid var(--color-neutral-200)",
        // Compact grey search field, as in Linear's list header.
        "& .MuiTextField-root": { width: 200, minWidth: 0 },
        "& .MuiTextField-root .MuiInputBase-root": { height: 28, fontSize: 13, backgroundColor: "var(--color-neutral-100)", paddingLeft: "8px", paddingRight: "2px" },
        "& .MuiTextField-root .MuiOutlinedInput-notchedOutline": { borderColor: "transparent" },
        "& .MuiTextField-root .MuiInputBase-root:hover .MuiOutlinedInput-notchedOutline": { borderColor: EDGE },
        "& .MuiTextField-root .MuiInputBase-root.Mui-focused": { backgroundColor: "var(--color-white)" },
        "& .MuiTextField-root .MuiIconButton-root": { width: 22, height: 22, padding: 0 },
      },
    },
    muiBottomToolbarProps: { sx: { minHeight: 40, boxShadow: "none", borderTop: "1px solid var(--color-neutral-200)" } },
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
    '&[data-pinned="true"]:before': { backgroundColor: "var(--color-white)", boxShadow: edge ? `inset ${pin === "left" ? "-1px" : "1px"} 0 0 ${EDGE}` : "none" },
  };
}

/* ── Formatting ───────────────────────────────────────────────────── */

export const fmt = (n: number, dp = 2) =>
  n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });

export const fmtUnits = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 6 });

/** 1,234,567 → 1.23M. For headline figures where the cents do not matter. */
export const compact = (n: number) =>
  Math.abs(n) >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : Math.abs(n) >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : n.toFixed(0);

/** Posted and waiting counts, ignoring deleted rows. */
export function closeState(rows: Transaction[]) {
  const live = rows.filter((r) => r.status !== "Deleted");
  const waiting = live.filter((r) => r.status === "Not Posted");
  return {
    total: live.length,
    posted: live.length - waiting.length,
    waiting,
    waitingValue: waiting.reduce((a, r) => a + r.principal, 0),
    done: live.length > 0 && waiting.length === 0,
  };
}

export const inputCls =
  "h-8 w-full border border-neutral-300 bg-white px-2 text-[13px] text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-keel focus:ring-1 focus:ring-keel disabled:bg-neutral-50 disabled:text-neutral-400";

/* ── Tabs ─────────────────────────────────────────────────────────── */

export const TAB_MIME = "application/x-keel-tab";
export const GROUP_MIME = "application/x-keel-group";

export const KIND_ICON: Record<ViewKind, typeof Table2> = {
  start: LayoutGrid,
  grid: Table2,
  detail: ScanSearch,
  smf: FileSearch,
  history: History,
  portfolio: FolderOpen,
  ta: Receipt,
};
