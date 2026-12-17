/* Keel — transactions grid (Material React Table), styled after Linear's
 * issue list.
 *
 * - Breadcrumb header, then pill filters that jump to the rows needing
 *   action ("Not posted").
 * - Status is a small circle icon plus text; IDs are quiet mono text.
 * - Selecting rows raises a floating action bar at the bottom. The same
 *   actions are on the ribbon.
 * - The table owns everything about itself: refresh, export, print, columns,
 *   filters and saving the view. These used to be ribbon groups.
 * - Notes open in a side panel beside the grid. A marker on the row shows
 *   how many notes it has, so you can see which rows carry one.
 * - The grid opens as saved in My grids (columns, sort, filters, advanced
 *   filter, status). Save ▾ keeps changes to it; its menu saves a copy to My
 *   grids or the columns as a column layout. Save is disabled, and Reset
 *   hidden, until something differs from the saved grid. The header says
 *   which folder of My grids the grid is in, and "Not saved" while edited.
 * - Txn # and the checkbox column stay pinned while you scroll sideways.
 * - Columns opens a chooser beside the grid: move columns between Available
 *   and Selected, and set their order. It shares the side with Notes.
 * - Advanced filter opens a query builder in the same place: conditions in
 *   AND / OR groups, nested. The applied query shows as a chip by the status
 *   pills, whose counts then count only the rows it leaves.
 * - Double-click a row (or use its menu) to open Detail Analysis. Hold Shift
 *   to open it in split view beside the grid. */

import clsx from "clsx";
import {
  Briefcase, Building2, ChevronRight, CircleCheck, Columns3, Download, ListFilterPlus, Table2, X, Ellipsis, Eye, FilePlus2, FileSearch, GitCompareArrows, History, Layers, Link2, ListChecks,
  Printer, Receipt, RefreshCw, ScanSearch, Search, StickyNote, Trash2, Undo2, User,
} from "lucide-react";
import {
  MaterialReactTable, MRT_ToggleFiltersButton, MRT_ToggleFullScreenButton,
  useMaterialReactTable, type MRT_ColumnDef, type MRT_RowSelectionState, type MRT_RowVirtualizer, type MRT_TableInstance,
} from "material-react-table";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAssist, type AssistTone } from "../assist";
import { ColumnChooser } from "../ColumnChooser";
import { GRID_GROUPS, SHARED_GRIDS, SYSTEM_GRIDS } from "../data";
import { columnsKey, DEFAULT_GRID, FOLDERS, gridKey, isEditable, saveGrid, useSaved, type ColumnState, type GridState } from "../gridStore";
import { SaveGridPopover, type SaveSummary } from "../SaveGrid";
import { QueryBuilder } from "../QueryBuilder";
import { countLive, describe, matches, type Group, type QueryField } from "../query";
import { MessageBar, PanelNote, StatusTag } from "../record";
import type { GridCount } from "../StatusBar";
import type { Note, PostedStatus, Transaction, ViewKind } from "../types";
import { NotesPanel, type NoteDraft } from "./NotesPanel";
import { closeState, compact, fmtUnits, mrtDefaults } from "../tokens";
import { Button, IconButton, Menu, Num, Segmented, SelectionBar, SplitButton, StatusChip, Tile, type MenuItem as MenuEntry } from "../ui";

export type Filter = "all" | PostedStatus;

export type NotesApi = {
  byTa: Record<number, Note[]>;
  /** Transaction whose notes are open in this grid, if any. */
  openTa: number | null;
  open: (ta: number | null) => void;
  save: (ta: number, draft: NoteDraft) => void;
  remove: (ta: number, id: string) => void;
};

/** Side panel layout: a click on a row shows that row in the panel. */
export type GridPreview = {
  isCurrent: (row: Transaction) => boolean;
  onRow: (row: Transaction) => void;
  /** Rows as listed, after sorting and filters, so the panel can step through them. */
  onListed: (rows: Transaction[]) => void;
};

export function TransactionsGrid({
  title,
  gridName,
  onSavedAs,
  rows,
  onSelectionChange,
  onOpen,
  onOpenTa,
  onOpenPortfolio,
  total,
  onCount,
  onPost,
  onReverse,
  onDelete,
  onNotify,
  notes,
  preview,
  onCompare,
  status,
  onNewTransaction,
}: {
  title: string;
  /** The grid's name in My grids (or Shared, System): what it opens as and saves to. */
  gridName: string;
  /** Saved as a new grid: this tab now shows that grid. */
  onSavedAs?: (name: string) => void;
  rows: Transaction[];
  onSelectionChange: (rows: Transaction[]) => void;
  onOpen: (kind: ViewKind, secId: string, opts?: { inSplit?: boolean; keep?: boolean }) => void;
  /** Opens one transaction's record. */
  onOpenTa: (ta: number) => void;
  onOpenPortfolio: (code: string) => void;
  /** Rows that match in the ledger, when that is more than the grid can show. */
  total?: number;
  /** Reports the row counts, for the status bar. */
  onCount?: (count: GridCount) => void;
  onPost: (rows: Transaction[]) => void;
  onReverse: (rows: Transaction[]) => void;
  onDelete: (rows: Transaction[]) => void;
  onNotify: (msg: string) => void;
  notes: NotesApi;
  preview?: GridPreview;
  /** Compare the securities on the ticked rows. Workbook layout only. */
  onCompare?: (secIds: string[]) => void;
  /** Starts a new transaction. Only where there is a form for one (Keel Next). */
  onNewTransaction?: () => void;
  /** Status filter shared with the other tables in a layout. */
  status?: { value: Filter; onChange: (f: Filter) => void };
}) {
  const { byTa, open: openNotes } = notes;
  const notesTxn = notes.openTa === null ? undefined : rows.find((r) => r.ta === notes.openTa);
  const store = useSaved();
  const saved = store.grids.find((g) => g.name === gridName);
  /* What the grid opens as: its saved state, read once. Saving later moves the baseline, not the table. */
  const [opening] = useState<GridState>(() => saved?.state ?? DEFAULT_GRID);
  const baseline = saved?.state ?? DEFAULT_GRID;
  const editable = isEditable(gridName, store.grids);
  const folderName = folderOf(gridName, saved?.folder);
  const [ownFilter, setOwnFilter] = useState<Filter>(opening.status);
  const filter = status?.value ?? ownFilter;
  const setFilter = status?.onChange ?? setOwnFilter;
  const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});
  const [refreshed, setRefreshed] = useState("8:53 AM");
  const [rowMenu, setRowMenu] = useState<{ x: number; y: number; row: Transaction } | null>(null);
  const [capNoted, setCapNoted] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const saveBtn = useRef<HTMLSpanElement>(null);
  const [saveAt, setSaveAt] = useState<{ right: number; top: number; anchor: HTMLElement } | null>(null);
  /* The side panel beside the grid: the column chooser, the advanced filter, or Notes when neither. */
  const [side, setSide] = useState<"columns" | "query" | null>(null);
  /* Columns opened from "Save column layout…": the name field has the focus. */
  const [saveColumns, setSaveColumns] = useState(false);
  const toggleSide = (which: "columns" | "query") => {
    if (side !== which) openNotes(null);
    setSaveColumns(false);
    setSide(side === which ? null : which);
  };
  /* Opening notes takes the side panel (state adjusted during render). */
  const [lastNotes, setLastNotes] = useState(notes.openTa);
  if (lastNotes !== notes.openTa) {
    setLastNotes(notes.openTa);
    if (notes.openTa !== null) setSide(null);
  }

  /* With an assistant: its notes get a column, and one can be open beside the table. */
  const assistant = useAssist();
  const found = assistant?.found;
  const openRow = assistant?.host.openRow ?? null;
  const findingTxn = openRow === null ? undefined : rows.find((r) => r.ta === openRow);
  const [tone, setTone] = useState<AssistTone | null>(null);
  const [lastOpenRow, setLastOpenRow] = useState(openRow);
  if (lastOpenRow !== openRow) {
    setLastOpenRow(openRow);
    if (openRow !== null) {
      setSide(null);
      /* The row must be in the list it is open beside. */
      if (tone && found?.get(openRow)?.tone !== tone) setTone(null);
    }
  }

  /* Advanced filter: applied before the status pills, so their counts are of the rows it leaves. */
  const [query, setQuery] = useState<Group | null>(opening.query);
  const queryFields = useMemo(() => transactionFields(rows), [rows]);
  const fieldMap = useMemo(() => new Map(queryFields.map((f) => [f.key as string, f])), [queryFields]);
  const queried = useMemo(() => (query ? rows.filter((r) => matches(query, r, fieldMap)) : rows), [rows, query, fieldMap]);

  const counts = useMemo(() => {
    const c = { all: queried.length, Posted: 0, "Not Posted": 0, Deleted: 0 };
    queried.forEach((r) => c[r.status]++);
    return c;
  }, [queried]);

  const byStatus = useMemo(() => (filter === "all" ? rows : rows.filter((r) => r.status === filter)), [rows, filter]);
  // A new array when notes change, so the Notes column recounts (the table caches cell values per data set).
   
  const data = useMemo(
    () => queried.filter((r) => (filter === "all" || r.status === filter) && (!tone || found?.get(r.ta)?.tone === tone)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [queried, filter, byTa, found, tone],
  );
  const selected = useMemo(() => rows.filter((r) => rowSelection[String(r.ta)]), [rows, rowSelection]);

  const close = useMemo(() => closeState(rows), [rows]);
  const cash = useMemo(() => rows.reduce((a, r) => (r.status === "Deleted" ? a : a + r.settleCash), 0), [rows]);
  const allWaitingPicked = close.waiting.length > 0 && close.waiting.every((r) => rowSelection[String(r.ta)]);

  /* Posting finishes the job the selection was for, so let go of it. If that
   * empties the "Not posted" list, go back to everything. */
  const postSelected = () => {
    const left = close.waiting.filter((r) => !rowSelection[String(r.ta)]).length;
    onPost(selected);
    setRowSelection({});
    if (!left && filter === "Not Posted") setFilter("all");
  };

  /* Ticked rows Post acts on. Several at once leave out any the assistant has a question about. */
  const unposted = selected.filter((r) => r.status === "Not Posted");
  const postable = unposted.length > 1 && found ? unposted.filter((r) => found.get(r.ta)?.tone === "ready") : unposted;

  const selectedSecs = useMemo(() => [...new Set(selected.map((r) => r.secId))], [selected]);

  useEffect(() => onSelectionChange(selected), [selected, onSelectionChange]);

  /* Esc clears the selection, unless a menu, dialog or field has the key. */
  const anySelected = selected.length > 0;
  useEffect(() => {
    if (!anySelected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || (e.target as HTMLElement).closest("input, textarea, select, [role=menu], [role=dialog]")) return;
      setRowSelection({});
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [anySelected]);

  const columns = useMemo<MRT_ColumnDef<Transaction>[]>(
    () => [
      { accessorKey: "ta", header: "Txn #", size: 84, Cell: ({ cell }) => <span className="font-mono text-[12px] text-neutral-500">{cell.getValue<number>()}</span> },
      { accessorKey: "type", header: "Transaction type", size: 200 },
      {
        accessorKey: "status",
        header: "Status",
        size: 116,
        filterVariant: "multi-select",
        filterSelectOptions: ["Posted", "Not Posted", "Deleted"],
        Cell: ({ cell }) => <StatusChip status={cell.getValue<PostedStatus>()} />,
      },
      {
        id: "notes",
        header: "Notes",
        size: 76,
        accessorFn: (r) => byTa[r.ta]?.length ?? 0,
        enableColumnFilter: false,
        Cell: ({ cell, row }) => {
          const n = cell.getValue<number>();
          return n ? (
            <button
              type="button"
              aria-label={`${n} note${n > 1 ? "s" : ""} on transaction ${row.original.ta}`}
              onClick={(e) => {
                e.stopPropagation();
                openNotes(row.original.ta);
              }}
              className="flex h-6 items-center gap-1 px-1 text-[12px] text-neutral-700 hover:bg-neutral-100 hover:text-keel"
            >
              <StickyNote size={13} className="text-amber-500" /> {n}
            </button>
          ) : null;
        },
      },
      ...(assistant
        ? [
            {
              id: "keel",
              header: "Keel's note",
              size: 250,
              /* Sorts by how pressing the note is. */
              accessorFn: (r: Transaction) => ["fix", "ask", "ready", undefined].indexOf(assistant.found.get(r.ta)?.tone),
              enableColumnFilter: false,
              Cell: ({ row }: { row: { original: Transaction } }) => <assistant.assist.Cell ta={row.original.ta} />,
            },
          ]
        : []),
      { accessorKey: "portfolio", header: "Portfolio", size: 104 },
      { accessorKey: "toPortfolio", header: "To portfolio", size: 104, Cell: ({ cell }) => cell.getValue<string>() || <span className="text-neutral-300">—</span> },
      {
        accessorKey: "secId",
        header: "Sec ID",
        size: 128,
        Cell: ({ cell, row }) => (
          <button
            type="button"
            className="font-mono text-[12px] text-neutral-800 underline decoration-neutral-300 underline-offset-2 hover:decoration-keel hover:text-keel"
            onClick={(e) => {
              e.stopPropagation();
              onOpen("detail", row.original.secId, { inSplit: e.shiftKey });
            }}
          >
            {cell.getValue<string>()}
          </button>
        ),
      },
      { accessorKey: "secIdType", header: "ID type", size: 84 },
      { accessorKey: "assetClass", header: "Asset class", size: 124, filterVariant: "select" },
      { accessorKey: "issuer", header: "Issuer", size: 220 },
      { accessorKey: "tradeDate", header: "Trade date", size: 104 },
      { accessorKey: "settleDate", header: "Settle date", size: 104 },
      ...numberCols,
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [onOpen, byTa, openNotes, found],
  );

  const virtual = useRef<MRT_RowVirtualizer<HTMLDivElement, HTMLTableRowElement>>(null);
  const table = useMaterialReactTable<Transaction>({
    ...mrtDefaults<Transaction>(),
    rowVirtualizerInstanceRef: virtual,
    columns,
    data,
    getRowId: (r) => String(r.ta),
    renderEmptyRowsFallback: ({ table }) => (
      <PanelNote tall title={rows.length ? "No transactions match" : "No transactions in this view"}>
        {rows.length ? (
          <Button
            size="sm"
            className="mt-2"
            onClick={() => {
              table.resetColumnFilters(true);
              table.resetGlobalFilter(true);
              setFilter("all");
              setQuery(null);
              setTone(null);
            }}
          >
            Clear search and filters
          </Button>
        ) : (
          "Transactions appear here when they are entered."
        )}
      </PanelNote>
    ),
    enableRowSelection: true,
    enablePagination: false,
    enableRowVirtualization: true,
    enableColumnPinning: true,
    enableFacetedValues: true,
    enableRowActions: true,
    positionActionsColumn: "last",
    displayColumnDefOptions: { "mrt-row-actions": { header: "", size: 48 } },
    onRowSelectionChange: setRowSelection,
    state: { rowSelection },
    initialState: {
      density: "compact",
      showGlobalFilter: true,
      columnPinning: { left: ["mrt-row-select", "ta"], right: ["mrt-row-actions"] },
      columnVisibility: opening.columns.visibility,
      columnOrder: opening.columns.order,
      columnSizing: opening.columns.sizing,
      sorting: opening.sorting,
      columnFilters: opening.columnFilters,
      globalFilter: opening.globalFilter,
    },
    muiTableBodyRowProps: ({ row }) => ({
      hover: true,
      onContextMenu: (e) => {
        e.preventDefault();
        setRowMenu({ x: e.clientX, y: e.clientY, row: row.original });
      },
      onClick: (e) => {
        if (!preview || (e.target as HTMLElement).closest("button, input, a")) return;
        preview.onRow(row.original);
      },
      onDoubleClick: (e) => onOpen("detail", row.original.secId, { inSplit: e.shiftKey, keep: true }),
      "data-sec": row.original.secId,
      "data-ta": row.original.ta,
      sx: {
        cursor: preview ? "pointer" : "default",
        height: 34,
        ...((findingTxn ? row.original.ta === findingTxn.ta : preview?.isCurrent(row.original)) && { "& td": { backgroundColor: "var(--color-neutral-200) !important" } }),
        ...(row.original.status === "Deleted" && { "& td": { color: "var(--color-neutral-400)" } }),
      },
    }),
    renderRowActions: ({ row }) => (
      <IconButton
        label={`Actions for transaction ${row.original.ta}`}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setRowMenu({ x: r.right - ROW_MENU_W, y: r.bottom + 2, row: row.original });
        }}
      >
        <Ellipsis size={15} />
      </IconButton>
    ),
    renderToolbarInternalActions: ({ table }) => {
      const now = capture(table, filter, query, store.columnLayouts);
      const edited = gridKey(now) !== gridKey(baseline);
      return (
        <div className="flex items-center gap-0.5 text-neutral-600 [&_.MuiIconButton-root]:h-8 [&_.MuiIconButton-root]:w-8">
          {edited && (
            <Button size="sm" variant="ghost" title="Back to the grid as saved" onClick={() => {
                restoreTable(table, baseline);
                setFilter(baseline.status);
                setQuery(baseline.query);
              }}>
              Reset
            </Button>
          )}
          <span ref={saveBtn} className="contents">
            <SplitButton
              size="sm"
              faceDisabled={!edited || !editable}
              title={!editable ? "A shared or system grid: save a copy to My grids" : edited ? `Save changes to "${gridName}"` : "Nothing to save"}
              onClick={() => {
                saveGrid({ name: gridName, source: saved?.source ?? gridName, state: now, folder: saved?.folder ?? builtInFolder(gridName), override: saved ? saved.override : true });
                onNotify(`Saved "${gridName}"`);
              }}
              menuLabel="More ways to save"
              items={[
                {
                  label: "Save as new grid in My grids…",
                  icon: <Table2 size={14} />,
                  onSelect: () => {
                    const r = saveBtn.current?.parentElement?.getBoundingClientRect();
                    const anchor = saveBtn.current?.parentElement;
                    if (r && anchor) setSaveAt({ right: Math.max(12, window.innerWidth - r.right), top: r.bottom + 4, anchor });
                  },
                },
                {
                  label: "Save column layout…",
                  icon: <Columns3 size={14} />,
                  onSelect: () => {
                    openNotes(null);
                    setSaveColumns(true);
                    setSide("columns");
                  },
                },
              ]}
            >
              Save
            </SplitButton>
          </span>
          <span className="mx-1.5 h-5 w-px bg-neutral-200" />
          {/* A pane in a layout is short on width: keep only what shapes the list. */}
          <div className="contents group-data-paned/pane:@max-5xl:hidden">
          <IconButton size="md"
            label="Refresh"
            onClick={() => {
              setRefreshed(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
              onNotify("Grid refreshed");
            }}
          >
            <RefreshCw size={16} strokeWidth={1.7} />
          </IconButton>
          <IconButton size="md"
            label="Export rows to CSV"
            onClick={() => {
              const n = exportCsv(title, table.getPrePaginationRowModel().rows.map((r) => r.original));
              onNotify(`${n} rows exported to CSV`);
            }}
          >
            <Download size={16} strokeWidth={1.7} />
          </IconButton>
          <IconButton size="md" label="Print" onClick={() => onNotify("Print is not part of the prototype")}>
            <Printer size={16} strokeWidth={1.7} />
          </IconButton>
          <span className="mx-1.5 h-5 w-px bg-neutral-200" />
          </div>
          <MRT_ToggleFiltersButton table={table} />
          <IconButton
            size="md"
            label={query ? `Advanced filter (${countLive(query, fieldMap)} conditions)` : "Advanced filter"}
            aria-pressed={side === "query"}
            className={clsx("relative", side === "query" && "bg-neutral-100 text-neutral-900", query && "text-keel")}
            onClick={() => toggleSide("query")}
          >
            <ListFilterPlus size={16} strokeWidth={1.7} />
            {query && <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 bg-keel" aria-hidden />}
          </IconButton>
          <IconButton
            size="md"
            label="Choose columns"
            aria-pressed={side === "columns"}
            className={clsx(side === "columns" && "bg-neutral-100 text-neutral-900")}
            onClick={() => toggleSide("columns")}
          >
            <Columns3 size={16} strokeWidth={1.7} />
          </IconButton>
          <span className="contents group-data-paned/pane:hidden"><MRT_ToggleFullScreenButton table={table} /></span>
        </div>
      );
    },
    renderTopToolbarCustomActions: () => (
      <div className="flex min-w-0 items-center gap-2 pl-1">
        <Segmented<Filter>
          size="sm"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: `All ${counts.all}` },
            { value: "Not Posted", label: `Not posted ${counts["Not Posted"]}` },
            { value: "Posted", label: `Posted ${counts.Posted}` },
            { value: "Deleted", label: `Deleted ${counts.Deleted}` },
          ]}
        />
        {query && (
          <span className="flex h-7 min-w-0 items-center border border-keel/40 bg-keel/5 text-xs">
            <button
              type="button"
              title={describe(query, fieldMap)}
              onClick={() => toggleSide("query")}
              className="flex h-full min-w-0 items-center gap-1.5 px-2 hover:bg-keel/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-keel"
            >
              <ListFilterPlus size={13} className="shrink-0 text-keel" />
              <span className="max-w-[260px] truncate font-medium text-neutral-900 group-data-paned/pane:@max-5xl:hidden">{describe(query, fieldMap)}</span>
              <span className="hidden text-neutral-700 group-data-paned/pane:@max-5xl:inline">{countLive(query, fieldMap)} conditions</span>
            </button>
            <IconButton label="Clear advanced filter" className="h-full! w-6!" onClick={() => setQuery(null)}>
              <X size={12} />
            </IconButton>
          </span>
        )}
      </div>
    ),
    renderBottomToolbar: () => (
      <div className="flex h-9 items-center gap-4 overflow-hidden border-t border-neutral-100 bg-white px-3 text-[12px] whitespace-nowrap text-neutral-500">
        {selected.length > 0 && (
          <span>
            Selected cash <Num v={selected.reduce((a, r) => a + r.settleCash, 0)} className="font-medium text-neutral-800" />
          </span>
        )}
        <span className="ml-auto min-w-0 truncate">{preview ? "Click a row to preview its security · double-click to keep it open" : "Double-click a row to open Detail Analysis · ⇧ opens it in split view"}</span>
      </div>
    ),
  });

  useEffect(() => preview?.onListed(table.getRowModel().rows.map((r) => r.original)));

  /* A finding opened from elsewhere brings its row into view. */
  useEffect(() => {
    if (openRow === null) return;
    const i = table.getRowModel().rows.findIndex((r) => r.original.ta === openRow);
    if (i >= 0) virtual.current?.scrollToIndex(i, { align: "center" });
  }, [openRow, table]);

  const now = capture(table, filter, query, store.columnLayouts);
  const edited = gridKey(now) !== gridKey(baseline);
  const label = (id: string) => {
    const h = table.getColumn(id)?.columnDef.header;
    return typeof h === "string" && h ? h : id;
  };
  const dataCols = table.getAllLeafColumns().filter((c) => !c.id.startsWith("mrt-"));
  const summary: SaveSummary = {
    columns: [
      `${dataCols.filter((c) => c.getIsVisible()).length} of ${dataCols.length} shown`,
      now.columns.order.length > 0 && "reordered",
      Object.keys(now.columns.sizing).length > 0 && "widths set",
    ].filter(Boolean).join(", "),
    columnLayout: store.columnLayouts.find((l) => l.id === now.columnLayoutId)?.name,
    sorting: now.sorting.map((x) => `${label(x.id)} ${x.desc ? "↓" : "↑"}`).join(", ") || undefined,
    columnFilters: now.columnFilters.map((f) => label(f.id)).join(", ") || undefined,
    globalFilter: now.globalFilter ? `“${now.globalFilter}”` : undefined,
    query: query ? describe(query, fieldMap) : undefined,
    status: filter !== "all" ? (filter === "Not Posted" ? "Not posted" : filter) : undefined,
  };

  const shown = table.getFilteredRowModel().rows.length;
  const capped = total !== undefined && total > rows.length;
  /* At the row limit the count is out of everything in the ledger, not only the rows loaded. */
  const outOf = capped ? total : rows.length;
  useEffect(() => onCount?.({ shown, total: outOf, selected: selected.length, capped }), [onCount, shown, outOf, selected.length, capped]);

  const focusSearch = useCallback(() => root.current?.querySelector<HTMLInputElement>('input[placeholder="Search"]')?.focus(), []);
  const off = () => onNotify("This command is not part of the prototype");
  const menuFor = (r: Transaction): MenuEntry[] => [
    { label: "View transaction", icon: <Receipt size={14} />, onSelect: () => onOpenTa(r.ta) },
    { label: "Post", icon: <CircleCheck size={14} />, disabled: r.status !== "Not Posted", onSelect: () => onPost([r]) },
    { label: "View block", icon: <Layers size={14} />, disabled: true },
    { kind: "separator" },
    { label: "Review status", icon: <Eye size={14} />, items: ["Reviewed", "Not reviewed", "Needs attention"].map((label) => ({ label, onSelect: off })) },
    { label: "New transaction", icon: <FilePlus2 size={14} />, items: NEW_TRANSACTION.map((label) => ({ label, onSelect: label === "Security" && onNewTransaction ? onNewTransaction : off })) },
    { kind: "separator" },
    { label: "View security master", icon: <FileSearch size={14} />, onSelect: () => onOpen("smf", r.secId) },
    { label: "View issuer", icon: <Building2 size={14} />, onSelect: off },
    { label: "View creditor", icon: <User size={14} />, onSelect: off },
    { label: "View portfolio", icon: <Briefcase size={14} />, onSelect: () => onOpenPortfolio(r.portfolio) },
    { kind: "separator" },
    { label: "Cross reference", icon: <Link2 size={14} />, onSelect: off },
    { label: "Transaction history", icon: <History size={14} />, onSelect: () => onOpen("history", r.secId) },
    { label: "Income transaction history", icon: <History size={14} />, onSelect: off },
    { label: "Consolidated transaction history", icon: <History size={14} />, onSelect: off },
    { label: "Detail analysis", icon: <ScanSearch size={14} />, onSelect: () => onOpen("detail", r.secId) },
    { label: "Notes", icon: <StickyNote size={14} />, onSelect: () => openNotes(r.ta) },
    ...(assistant ? [{ label: "What Keel found", icon: <ListChecks size={14} />, onSelect: () => assistant.host.setOpenRow(r.ta) }] : []),
    { kind: "separator" },
    { label: "Print", icon: <Printer size={14} />, onSelect: () => onNotify("Print is not part of the prototype") },
    { label: "Export", icon: <Download size={14} />, onSelect: () => onNotify(`${exportCsv(title, [r])} row exported to CSV`) },
    { label: "Quick search", icon: <Search size={14} />, onSelect: focusSearch },
  ];

  return (
    <div ref={root} className="@container relative flex h-full min-h-0 flex-col bg-white">
      {saveAt && (
        <SaveGridPopover
          at={saveAt}
          anchor={saveAt.anchor}
          suggestedName={editable && !saved?.override && saved ? `${gridName} copy` : `My ${gridName.charAt(0).toLowerCase()}${gridName.slice(1)}`}
          folder={saved?.folder ?? builtInFolder(gridName)}
          state={now}
          summary={summary}
          onClose={() => setSaveAt(null)}
          onSave={(name, folder, state) => {
            const builtIn = builtInFolder(name);
            saveGrid({ name, folder: builtIn ?? folder, source: saved?.source ?? gridName, state, override: !!builtIn });
            setSaveAt(null);
            onNotify(`Saved "${name}" to My grids · ${FOLDERS.find((f) => f.id === (builtIn ?? folder))?.name}`);
            if (name !== gridName) onSavedAs?.(name);
          }}
        />
      )}
      {rowMenu && <Menu width={ROW_MENU_W} x={rowMenu.x} y={rowMenu.y} items={menuFor(rowMenu.row)} onClose={() => setRowMenu(null)} />}
      {/* View header: where you are, and how far the close has got. */}
      <header className="flex group-data-paned/pane:hidden shrink-0 items-stretch border-b border-neutral-200">
        <div className="flex min-w-0 shrink-0 flex-col justify-center gap-1 py-3 pr-6 pl-4">
          {/* Where the grid lives in the sidebar, so the two read as one. */}
          <p className="k-eyebrow flex items-center gap-1.5">
            {folderName} <ChevronRight size={10} /> Refreshed {refreshed}
          </p>
          <h2 className="flex min-w-0 items-center gap-2 font-display text-[26px] leading-none text-neutral-950">
            <span className="truncate">{title}</span>
            {edited && <StatusTag>Not saved</StatusTag>}
          </h2>
        </div>

        <div className="hidden min-w-0 flex-1 items-center gap-5 border-l border-neutral-200 px-5 @3xl:flex">
          <div className="shrink-0">
            <p className="k-eyebrow">{close.done ? "Books closed" : "Posted"}</p>
            <p className="mt-1 flex items-baseline gap-1 leading-none">
              <span className={clsx("font-display text-[26px]", close.done ? "text-keel" : "text-neutral-950")}>{close.posted}</span>
              <span className="k-num text-[12px] text-neutral-500">/ {close.total}</span>
            </p>
          </div>
        </div>

        <Tile size="sm" label="Waiting value" tone={close.waiting.length ? "warn" : undefined} value={compact(close.waitingValue)} sub={`${close.waiting.length} to post`} className={clsx(FIGURE, "@5xl:flex")} />
        <Tile size="sm" label="Settlement cash" value={compact(cash)} sub="USD, net of deleted" className={clsx(FIGURE, "@6xl:flex")} />

        <div className="flex shrink-0 items-center border-l border-neutral-200 px-4">
          {close.waiting.length > 0 ? (
            <Button
              variant={allWaitingPicked ? "secondary" : "primary"}
              icon={<ListChecks size={14} />}
              onClick={() => {
                setFilter("Not Posted");
                setRowSelection(allWaitingPicked ? {} : Object.fromEntries(close.waiting.map((r) => [String(r.ta), true])));
              }}
            >
              {allWaitingPicked ? "Clear selection" : `Review ${close.waiting.length} waiting`}
            </Button>
          ) : (
            <span className="flex items-center gap-1.5 text-[13px] font-medium text-keel">
              <CircleCheck size={15} /> Nothing waiting
            </span>
          )}
        </div>
      </header>
      {capped && !capNoted && (
        <MessageBar tone="warning" onClose={() => setCapNoted(true)}>
          More rows match than can be shown: {rows.length.toLocaleString("en-US")} of {total.toLocaleString("en-US")}. Filter or search to narrow the list.
        </MessageBar>
      )}
      {assistant && (
        <assistant.assist.Strip
          rows={rows}
          tone={tone}
          onTone={(t) => {
            setTone(t);
            if (t) setFilter("all");
          }}
          onTick={(tas) => setRowSelection(Object.fromEntries(tas.map((ta) => [String(ta), true])))}
        />
      )}
      <div className="relative flex min-h-0 flex-1">
        <div className="min-h-0 min-w-0 flex-1 group-data-paned/pane:@max-5xl:[&_.MuiTextField-root]:!w-[132px] [&_.MuiPaper-root]:flex [&_.MuiPaper-root]:h-full [&_.MuiPaper-root]:flex-col [&_.MuiTableContainer-root]:flex-1">
          <MaterialReactTable table={table} />
        </div>
        {side === "columns" ? (
          <ColumnChooser key={String(saveColumns)} table={table} saveFirst={saveColumns} onNotify={onNotify} onClose={() => setSide(null)} />
        ) : side === "query" ? (
          <QueryBuilder<Transaction> fields={queryFields} rows={byStatus} value={query} onApply={setQuery} onClose={() => setSide(null)} />
        ) : assistant && findingTxn && !notesTxn ? (
          <assistant.assist.Panel row={findingTxn} />
        ) : notesTxn && (
          <NotesPanel
            txn={notesTxn}
            notes={byTa[notesTxn.ta] ?? []}
            onSave={(d) => notes.save(notesTxn.ta, d)}
            onDelete={(id) => notes.remove(notesTxn.ta, id)}
            onClose={() => openNotes(null)}
          />
        )}
      </div>

      {/* Actions appear where the eye already is, and only while rows are ticked. */}
      {selected.length > 0 && (
        <SelectionBar count={selected.length} detail={compact(selected.reduce((a, r) => a + r.principal, 0))} onClear={() => setRowSelection({})}>
          <Button size="md" variant="primary" icon={<CircleCheck size={14} />} disabled={!postable.length} title={postable.length < unposted.length ? `${unposted.length - postable.length} of the ticked rows need a look first` : undefined} onClick={postSelected}>
            Post {postable.length || ""}{postable.length < unposted.length && " ready"}
          </Button>
          {onCompare && selectedSecs.length >= 2 && (
            <Button
              variant="ghost"
              icon={<GitCompareArrows size={14} />}
              disabled={selectedSecs.length > 4}
              title={selectedSecs.length > 4 ? "Compare up to four securities" : undefined}
              onClick={() => onCompare(selectedSecs)}
            >
              Compare {selectedSecs.length}
            </Button>
          )}
          <Button variant="ghost" icon={<Undo2 size={14} />} disabled={!selected.some((r) => r.status === "Posted")} onClick={() => onReverse(selected)}>
            Reverse
          </Button>
          <Button variant="ghost" className="text-rose-700" icon={<Trash2 size={14} />} disabled={selected.every((r) => r.status === "Deleted")} onClick={() => onDelete(selected)}>
            Delete
          </Button>
        </SelectionBar>
      )}
    </div>
  );
}

/* Where a figure sits in the view header. */
const FIGURE = "hidden shrink-0 flex-col justify-center border-l border-neutral-200 px-5";

/* Wide enough for the row menu's longest label. */
const ROW_MENU_W = 272;

/* The kinds of transaction the row menu can start. */
const NEW_TRANSACTION = ["Security", "Swaps", "FRA", "Fee income", "Manager cash", "Mortgage loan", "Shareholder", "FX forwards", "Cash", "Add link"];

/* What the grid shows now, in the form My grids saves. */
function capture(table: MRT_TableInstance<Transaction>, filter: Filter, query: Group | null, layouts: { id: string; columns: ColumnState }[]): GridState {
  const s = table.getState();
  const data = (ids: string[]) => ids.filter((id) => !id.startsWith("mrt-"));
  /* Only an order that differs from the columns as defined is kept. */
  const order = data(s.columnOrder);
  const moved = order.length > 0 && order.join() !== data(table.getAllLeafColumns().map((c) => c.id)).join();
  const columns: ColumnState = {
    visibility: Object.fromEntries(Object.entries(s.columnVisibility).filter(([, v]) => v === false)),
    order: moved ? order : [],
    sizing: s.columnSizing,
  };
  return {
    columns,
    columnLayoutId: layouts.find((l) => columnsKey(l.columns) === columnsKey(columns))?.id,
    sorting: s.sorting,
    columnFilters: s.columnFilters,
    globalFilter: s.globalFilter ?? "",
    status: filter,
    query,
  };
}

/* Puts the table back as a grid state has it. The status pill and advanced filter are the caller's. */
function restoreTable(table: MRT_TableInstance<Transaction>, g: GridState) {
  table.setColumnVisibility(g.columns.visibility);
  table.setColumnOrder(g.columns.order);
  table.setColumnSizing(g.columns.sizing);
  table.setSorting(g.sorting);
  table.setColumnFilters(g.columnFilters);
  table.setGlobalFilter(g.globalFilter);
}

/* The folder of My grids a grid that ships with Keel sits in, if it is one. */
const builtInFolder = (name: string) => GRID_GROUPS.find((g) => g.items.includes(name))?.id;

/* The grid's place in the sidebar, for the header: "My grids · Daily close", "Shared · Operations". */
function folderOf(name: string, folder?: string) {
  if (folder) return `My grids · ${FOLDERS.find((f) => f.id === folder)?.name ?? "Saved grids"}`;
  for (const [section, groups] of [["My grids", GRID_GROUPS], ["Shared", SHARED_GRIDS], ["System", SYSTEM_GRIDS]] as const) {
    const g = groups.find((x) => x.items.includes(name));
    if (g) return `${section} · ${g.name}`;
  }
  return "My grids";
}

/* The fields the advanced filter can test. Choice fields offer the values in the data. */
function transactionFields(rows: Transaction[]): QueryField<Transaction>[] {
  const opts = (k: keyof Transaction) => [...new Set(rows.map((r) => String(r[k])))].sort((a, b) => a.localeCompare(b));
  return [
    { key: "ta", label: "Txn #", kind: "number" },
    { key: "type", label: "Transaction type", kind: "choice", options: opts("type") },
    { key: "status", label: "Status", kind: "choice", options: ["Posted", "Not Posted", "Deleted"] },
    { key: "portfolio", label: "Portfolio", kind: "choice", options: opts("portfolio") },
    { key: "toPortfolio", label: "To portfolio", kind: "text" },
    { key: "secId", label: "Sec ID", kind: "text" },
    { key: "secIdType", label: "ID type", kind: "choice", options: opts("secIdType") },
    { key: "assetClass", label: "Asset class", kind: "choice", options: opts("assetClass") },
    { key: "issuer", label: "Issuer", kind: "text" },
    { key: "tradeDate", label: "Trade date", kind: "date" },
    { key: "settleDate", label: "Settle date", kind: "date" },
    { key: "units", label: "Units", kind: "number" },
    { key: "settleCash", label: "Settlement cash", kind: "number" },
    { key: "fxRate", label: "FX rate", kind: "number" },
    { key: "principal", label: "Principal", kind: "number" },
  ];
}

function exportCsv(name: string, rows: Transaction[]) {
  if (!rows.length) return 0;
  const keys = Object.keys(rows[0]) as (keyof Transaction)[];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = `${name.toLowerCase().replace(/\s+/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  return rows.length;
}

/* Numbers right-aligned, zeros muted. dp < 0 means units (up to 6 dp, no padding). */
const numCol = (accessorKey: "units" | "settleCash" | "fxRate" | "principal", header: string, size: number, dp: number): MRT_ColumnDef<Transaction> => ({
  accessorKey,
  header,
  size,
  muiTableHeadCellProps: { align: "right" },
  muiTableBodyCellProps: { align: "right" },
  Cell: ({ cell }) => {
    const v = cell.getValue<number>();
    return dp < 0 ? <span className={clsx("k-num text-[12px]", v === 0 && "text-neutral-400", v < 0 && "text-rose-700")}>{fmtUnits(v)}</span> : <Num v={v} dp={dp} className="text-[12px]" />;
  },
});

const numberCols: MRT_ColumnDef<Transaction>[] = [
  numCol("units", "Units", 130, -1),
  numCol("settleCash", "Settlement cash", 150, 2),
  numCol("fxRate", "FX rate", 90, 4),
  numCol("principal", "Principal", 150, 2),
];
