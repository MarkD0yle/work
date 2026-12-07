import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownWideNarrow,
  ArrowLeftRight,
  ArrowUpNarrowWide,
  ChartArea,
  ChartColumn,
  ChartLine,
  ChartPie,
  Check,
  CircleSlash,
  ClipboardPaste,
  Copy,
  Database,
  DecimalsArrowLeft,
  DecimalsArrowRight,
  DollarSign,
  Download,
  Eye,
  EyeOff,
  Flag,
  Grid3x3,
  Hash,
  Highlighter,
  History,
  Image,
  Italic,
  Layers,
  Link,
  List,
  ListFilter,
  Lock,
  MessageSquare,
  Paintbrush,
  Palette,
  Percent,
  RefreshCw,
  Rows3,
  Scissors,
  Search,
  Send,
  ShieldCheck,
  Sigma,
  Snowflake,
  SpellCheck,
  Split,
  Strikethrough,
  Table,
  Tag,
  Trash2,
  Underline,
  UserPlus,
  Wand2,
  WrapText,
  Bold,
  ZoomIn,
} from "lucide-react";
import type { RibbonCommand, RibbonContext, RibbonTab } from "./model";

/* Tab definitions for the Positions workbook.
 *
 * Commands that appear on more than one tab (Sort, Currency, Freeze…) share
 * one definition and one id, so they always show the same state and do the
 * same thing wherever the user finds them.
 */

const c = {
  bold: { id: "font.bold", label: "Bold", icon: Bold, iconOnly: true, shortcut: "⌘B" },
  italic: { id: "font.italic", label: "Italic", icon: Italic, iconOnly: true, shortcut: "⌘I" },
  underline: { id: "font.underline", label: "Underline", icon: Underline, iconOnly: true, shortcut: "⌘U" },
  strike: { id: "font.strike", label: "Strikethrough", icon: Strikethrough, iconOnly: true },
  highlight: {
    id: "font.highlight",
    label: "Highlight",
    icon: Highlighter,
    iconOnly: true,
    menu: [
      { id: "none", label: "No highlight" },
      { id: "yellow", label: "Yellow" },
      { id: "green", label: "Green" },
      { id: "red", label: "Red" },
    ],
  },
  alignLeft: { id: "align.left", label: "Align left", icon: AlignLeft, iconOnly: true },
  alignCenter: { id: "align.center", label: "Center", icon: AlignCenter, iconOnly: true },
  alignRight: { id: "align.right", label: "Align right", icon: AlignRight, iconOnly: true },
  wrap: { id: "align.wrap", label: "Wrap text", icon: WrapText },
  currency: { id: "num.currency", label: "Currency", icon: DollarSign, description: "Uses each row's own currency." },
  percent: { id: "num.percent", label: "Percent", icon: Percent },
  number: { id: "num.number", label: "Number", icon: Hash },
  decInc: { id: "dec.inc", label: "More decimals", icon: DecimalsArrowRight },
  decDec: { id: "dec.dec", label: "Fewer decimals", icon: DecimalsArrowLeft },
  sortAsc: { id: "sort.asc", label: "Sort ascending", icon: ArrowUpNarrowWide },
  sortDesc: { id: "sort.desc", label: "Sort descending", icon: ArrowDownWideNarrow },
  filter: { id: "data.filter", label: "Filter", icon: ListFilter, shortcut: "⇧⌘L" },
  freeze: { id: "col.freeze", label: "Freeze first column", icon: Snowflake, description: "Keeps Instrument in view while you scroll across." },
} satisfies Record<string, RibbonCommand>;

export const STANDARD_TABS: RibbonTab[] = [
  {
    id: "home",
    label: "Home",
    keytip: "H",
    groups: [
      {
        id: "clipboard",
        label: "Clipboard",
        priority: 4,
        commands: [
          {
            id: "clip.paste",
            label: "Paste",
            icon: ClipboardPaste,
            size: "large",
            shortcut: "⌘V",
            menu: [
              { id: "all", label: "Paste" },
              { id: "values", label: "Paste values" },
              { id: "formats", label: "Paste formatting" },
              { id: "transpose", label: "Transpose" },
            ],
          },
          { id: "clip.cut", label: "Cut", icon: Scissors, shortcut: "⌘X" },
          { id: "clip.copy", label: "Copy", icon: Copy, shortcut: "⌘C" },
          { id: "clip.painter", label: "Format painter", icon: Paintbrush },
        ],
      },
      { id: "font", label: "Font", priority: 1, rows: 2, commands: [c.bold, c.italic, c.underline, c.strike, c.highlight] },
      { id: "alignment", label: "Alignment", priority: 2, rows: 2, commands: [c.alignLeft, c.alignCenter, c.alignRight, { ...c.wrap, iconOnly: true }] },
      { id: "number", label: "Number", priority: 3, commands: [c.currency, c.percent, c.number, c.decInc, c.decDec] },
      {
        id: "editing",
        label: "Editing",
        priority: 5,
        commands: [
          { id: "edit.sum", label: "AutoSum", icon: Sigma, size: "large", shortcut: "⌥=" },
          c.sortAsc,
          c.sortDesc,
          { id: "edit.find", label: "Find", icon: Search, shortcut: "⌘F" },
        ],
      },
    ],
  },
  {
    id: "insert",
    label: "Insert",
    keytip: "N",
    groups: [
      {
        id: "tables",
        label: "Tables",
        priority: 2,
        commands: [
          { id: "insert.table", label: "Table", icon: Table, size: "large" },
          { id: "insert.pivot", label: "PivotTable", icon: Grid3x3, size: "large" },
        ],
      },
      {
        id: "charts",
        label: "Charts",
        priority: 1,
        commands: [
          { id: "chart.line", label: "Line", icon: ChartLine, size: "large", description: "Sets the chart to a line and selects it." },
          { id: "chart.column", label: "Column", icon: ChartColumn, size: "large" },
          { id: "chart.area", label: "Area", icon: ChartArea, size: "large" },
          { id: "insert.pie", label: "Pie", icon: ChartPie, size: "large" },
        ],
      },
      {
        id: "links",
        label: "Links",
        priority: 3,
        commands: [
          { id: "insert.link", label: "Link", icon: Link, shortcut: "⌘K" },
          { id: "insert.comment", label: "Comment", icon: MessageSquare },
          { id: "insert.image", label: "Picture", icon: Image },
        ],
      },
    ],
  },
  {
    id: "data",
    label: "Data",
    keytip: "A",
    groups: [
      {
        id: "get",
        label: "Queries",
        priority: 3,
        commands: [
          { id: "data.refresh", label: "Refresh all", icon: RefreshCw, size: "large", shortcut: "⌥F5" },
          { id: "data.source", label: "Data source", icon: Database },
        ],
      },
      {
        id: "sortfilter",
        label: "Sort & Filter",
        priority: 1,
        commands: [
          { ...c.sortAsc, size: "large" },
          { ...c.sortDesc, size: "large" },
          c.filter,
          { id: "data.clearFilter", label: "Clear", icon: CircleSlash },
        ],
      },
      {
        id: "tools",
        label: "Data tools",
        priority: 2,
        commands: [
          { id: "data.validate", label: "Validation", icon: ShieldCheck },
          { id: "data.flash", label: "Flash fill", icon: Wand2 },
          { id: "data.split", label: "Text to columns", icon: Split },
        ],
      },
    ],
  },
  {
    id: "review",
    label: "Review",
    keytip: "R",
    groups: [
      { id: "proofing", label: "Proofing", priority: 3, commands: [{ id: "review.spelling", label: "Spelling", icon: SpellCheck, size: "large" }] },
      {
        id: "comments",
        label: "Comments",
        priority: 1,
        commands: [
          { id: "insert.comment", label: "New comment", icon: MessageSquare, size: "large" },
          { id: "review.showComments", label: "Show all", icon: List },
        ],
      },
      { id: "protect", label: "Protect", priority: 2, commands: [{ id: "review.protect", label: "Protect sheet", icon: Lock, size: "large" }] },
      { id: "history", label: "History", priority: 4, commands: [{ id: "review.history", label: "Version history", icon: History, size: "large" }] },
    ],
  },
  {
    id: "view",
    label: "View",
    keytip: "W",
    groups: [
      {
        id: "show",
        label: "Show",
        priority: 1,
        commands: [
          { id: "view.gridlines", label: "Gridlines", icon: Grid3x3 },
          { id: "view.headers", label: "Headings", icon: Rows3, description: "Column letters and row numbers." },
        ],
      },
      {
        id: "zoom",
        label: "Zoom",
        priority: 2,
        commands: [
          {
            id: "view.zoom",
            label: "Zoom",
            icon: ZoomIn,
            size: "large",
            menu: [
              { id: "90", label: "90%" },
              { id: "100", label: "100%" },
              { id: "115", label: "115%" },
            ],
          },
        ],
      },
      { id: "window", label: "Window", priority: 3, commands: [{ ...c.freeze, size: "large", label: "Freeze panes" }] },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Contextual tabs: they appear only while their object is selected.   */
/* ------------------------------------------------------------------ */

export const COLUMN_CONTEXT: RibbonContext = { id: "column", label: "Column tools", tone: "amber" };
export const ROWS_CONTEXT: RibbonContext = { id: "rows", label: "Row tools", tone: "violet" };
export const CHART_CONTEXT: RibbonContext = { id: "chart", label: "Chart tools", tone: "sky" };

export const OWNERS = ["A. Okafor", "J. Lindqvist", "M. Doyle", "R. Patel"];
export const STATUSES = ["Pending", "Approved", "Flagged", "Break"] as const;

export const COLUMN_TAB: RibbonTab = {
  id: "column",
  label: "Column",
  keytip: "C",
  context: COLUMN_CONTEXT,
  groups: [
    { id: "col-sort", label: "Sort", priority: 1, commands: [{ ...c.sortAsc, size: "large" }, { ...c.sortDesc, size: "large" }] },
    { id: "col-format", label: "Number format", priority: 2, commands: [c.currency, c.percent, c.number, c.decInc, c.decDec] },
    {
      id: "col-layout",
      label: "Layout",
      priority: 3,
      commands: [
        { ...c.freeze, label: "Freeze" },
        { id: "col.hide", label: "Hide column", icon: EyeOff },
        { id: "col.unhide", label: "Unhide all", icon: Eye },
      ],
    },
    { id: "col-filter", label: "Filter", priority: 4, commands: [{ ...c.filter, size: "large" }] },
  ],
};

export const ROWS_TAB: RibbonTab = {
  id: "rows",
  label: "Actions",
  keytip: "O",
  context: ROWS_CONTEXT,
  groups: [
    {
      id: "rows-workflow",
      label: "Workflow",
      priority: 1,
      commands: [
        { id: "rows.approve", label: "Approve", icon: Check, size: "large", shortcut: "A" },
        { id: "rows.flag", label: "Flag", icon: Flag, size: "large", shortcut: "F" },
        {
          id: "rows.assign",
          label: "Assign",
          icon: UserPlus,
          size: "large",
          menu: [{ id: "", label: "Unassigned" }, ...OWNERS.map((o) => ({ id: o, label: o }))],
        },
      ],
    },
    {
      id: "rows-status",
      label: "Status",
      priority: 2,
      commands: [{ id: "rows.status", label: "Set status", icon: Tag, size: "large", menu: STATUSES.map((s) => ({ id: s, label: s })) }],
    },
    {
      id: "rows-share",
      label: "Share",
      priority: 3,
      commands: [
        { id: "rows.export", label: "Export CSV", icon: Download },
        { id: "rows.copyLink", label: "Copy link", icon: Link },
        { id: "rows.send", label: "Send to checker", icon: Send },
      ],
    },
    { id: "rows-delete", label: "Delete", priority: 4, commands: [{ id: "rows.delete", label: "Delete rows", icon: Trash2, size: "large", shortcut: "⌫" }] },
  ],
};

export const CHART_TABS: RibbonTab[] = [
  {
    id: "chart-design",
    label: "Design",
    keytip: "J",
    context: CHART_CONTEXT,
    groups: [
      {
        id: "chart-type",
        label: "Type",
        priority: 1,
        commands: [
          { id: "chart.line", label: "Line", icon: ChartLine, size: "large" },
          { id: "chart.column", label: "Column", icon: ChartColumn, size: "large" },
          { id: "chart.area", label: "Area", icon: ChartArea, size: "large" },
        ],
      },
      {
        id: "chart-data",
        label: "Data",
        priority: 2,
        commands: [
          { id: "chart.benchmark", label: "Benchmark", icon: Layers, description: "Show the benchmark series." },
          { id: "chart.switch", label: "Switch row/column", icon: ArrowLeftRight },
        ],
      },
      {
        id: "chart-elements",
        label: "Elements",
        priority: 3,
        commands: [
          { id: "chart.legend", label: "Legend", icon: List },
          { id: "chart.gridlines", label: "Gridlines", icon: Grid3x3 },
        ],
      },
    ],
  },
  {
    id: "chart-format",
    label: "Format",
    keytip: "F",
    context: CHART_CONTEXT,
    groups: [
      {
        id: "chart-style",
        label: "Style",
        priority: 1,
        commands: [
          {
            id: "chart.palette",
            label: "Colours",
            icon: Palette,
            size: "large",
            menu: [
              { id: "mono", label: "Mono" },
              { id: "ocean", label: "Ocean" },
              { id: "ember", label: "Ember" },
            ],
          },
        ],
      },
      {
        id: "chart-arrange",
        label: "Arrange",
        priority: 2,
        commands: [
          { id: "chart.front", label: "Bring forward", icon: Layers },
          { id: "chart.lock", label: "Lock position", icon: Lock },
        ],
      },
      { id: "chart-export", label: "Export", priority: 3, commands: [{ id: "chart.export", label: "Save as image", icon: Download, size: "large" }] },
    ],
  },
];
