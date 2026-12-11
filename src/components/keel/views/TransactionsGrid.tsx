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
 * - "Save view" only appears once the view differs from the saved one.
 * - Txn # and the checkbox column stay pinned while you scroll sideways.
 * - Double-click a row (or use its menu) to open Detail Analysis. Hold Shift
 *   to open it in split view beside the grid. */

import clsx from "clsx";
import {
  Briefcase, Building2, ChevronRight, CircleCheck, Download, Ellipsis, Eye, FilePlus2, FileSearch, GitCompareArrows, History, Layers, Link2, ListChecks,
  Printer, Receipt, RefreshCw, ScanSearch, Search, StickyNote, Trash2, Undo2, User, X,
} from "lucide-react";
import {
  MaterialReactTable, MRT_ShowHideColumnsButton, MRT_ToggleFiltersButton, MRT_ToggleFullScreenButton,
  useMaterialReactTable, type MRT_ColumnDef, type MRT_RowSelectionState, type MRT_TableInstance,
} from "material-react-table";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MessageBar } from "../record";
import type { GridCount } from "../StatusBar";
import type { Note, PostedStatus, Transaction, ViewKind } from "../types";
import { NotesPanel, type NoteDraft } from "./NotesPanel";
import { closeState, compact, fmtUnits, mrtDefaults } from "../tokens";
import { Button, IconButton, Kbd, Menu, Num, Segmented, StatusChip, type MenuItem as MenuEntry } from "../ui";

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
}: {
  title: string;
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
  /** Status filter shared with the other tables in a layout. */
  status?: { value: Filter; onChange: (f: Filter) => void };
}) {
  const { byTa, open: openNotes } = notes;
  const notesTxn = notes.openTa === null ? undefined : rows.find((r) => r.ta === notes.openTa);
  const [ownFilter, setOwnFilter] = useState<Filter>("all");
  const filter = status?.value ?? ownFilter;
  const setFilter = status?.onChange ?? setOwnFilter;
  const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});
  const [refreshed, setRefreshed] = useState("8:53 AM");
  const [rowMenu, setRowMenu] = useState<{ x: number; y: number; row: Transaction } | null>(null);
  const [capNoted, setCapNoted] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const [savedSig, setSavedSig] = useState(DEFAULT_SIG);

  const counts = useMemo(() => {
    const c = { all: rows.length, Posted: 0, "Not Posted": 0, Deleted: 0 };
    rows.forEach((r) => c[r.status]++);
    return c;
  }, [rows]);

  // A new array when notes change, so the Notes column recounts (the table caches cell values per data set).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const data = useMemo(() => (filter === "all" ? [...rows] : rows.filter((r) => r.status === filter)), [rows, filter, byTa]);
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
    [onOpen, byTa, openNotes],
  );

  const table = useMaterialReactTable<Transaction>({
    ...mrtDefaults<Transaction>(),
    columns,
    data,
    getRowId: (r) => String(r.ta),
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
        ...(preview?.isCurrent(row.original) && { "& td": { backgroundColor: "var(--color-neutral-200) !important" } }),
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
      const sig = signature(table, filter);
      return (
        <div className="flex items-center gap-0.5 text-neutral-600 [&_.MuiIconButton-root]:h-8 [&_.MuiIconButton-root]:w-8">
          {sig !== savedSig && (
            <>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  table.resetSorting(true);
                  table.resetColumnFilters(true);
                  table.resetGlobalFilter(true);
                  table.resetColumnVisibility(true);
                  setFilter("all");
                  setSavedSig(DEFAULT_SIG);
                }}
              >
                Reset
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setSavedSig(sig);
                  onNotify(`View "${title}" saved`);
                }}
              >
                Save view
              </Button>
              <span className="mx-1.5 h-5 w-px bg-neutral-200" />
            </>
          )}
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
          <MRT_ShowHideColumnsButton table={table} />
          <span className="contents group-data-paned/pane:hidden"><MRT_ToggleFullScreenButton table={table} /></span>
        </div>
      );
    },
    renderTopToolbarCustomActions: () => (
      <div className="pl-1">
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
    { label: "New transaction", icon: <FilePlus2 size={14} />, items: NEW_TRANSACTION.map((label) => ({ label, onSelect: off })) },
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
    { kind: "separator" },
    { label: "Print", icon: <Printer size={14} />, onSelect: () => onNotify("Print is not part of the prototype") },
    { label: "Export", icon: <Download size={14} />, onSelect: () => onNotify(`${exportCsv(title, [r])} row exported to CSV`) },
    { label: "Quick search", icon: <Search size={14} />, onSelect: focusSearch },
  ];

  return (
    <div ref={root} className="@container relative flex h-full min-h-0 flex-col bg-white">
      {rowMenu && <Menu width={ROW_MENU_W} x={rowMenu.x} y={rowMenu.y} items={menuFor(rowMenu.row)} onClose={() => setRowMenu(null)} />}
      {/* View header: where you are, and how far the close has got. */}
      <header className="flex group-data-paned/pane:hidden shrink-0 items-stretch border-b border-neutral-200">
        <div className="flex min-w-0 shrink-0 flex-col justify-center gap-1 py-3 pr-6 pl-4">
          <p className="k-eyebrow flex items-center gap-1.5">
            Daily close <ChevronRight size={10} /> Refreshed {refreshed}
          </p>
          <h2 className="truncate font-display text-[26px] leading-none text-neutral-950">{title}</h2>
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

        <Figure label="Waiting value" tone={close.waiting.length ? "warn" : undefined} value={compact(close.waitingValue)} sub={`${close.waiting.length} to post`} className="hidden @5xl:flex" />
        <Figure label="Settlement cash" value={compact(cash)} sub="USD, net of deleted" className="hidden @6xl:flex" />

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
      <div className="relative flex min-h-0 flex-1">
        <div className="min-h-0 min-w-0 flex-1 group-data-paned/pane:@max-5xl:[&_.MuiTextField-root]:!w-[132px] [&_.MuiPaper-root]:flex [&_.MuiPaper-root]:h-full [&_.MuiPaper-root]:flex-col [&_.MuiTableContainer-root]:flex-1">
          <MaterialReactTable table={table} />
        </div>
        {notesTxn && (
          <NotesPanel
            txn={notesTxn}
            notes={byTa[notesTxn.ta] ?? []}
            onSave={(d) => notes.save(notesTxn.ta, d)}
            onDelete={(id) => notes.remove(notesTxn.ta, id)}
            onClose={() => openNotes(null)}
          />
        )}
      </div>

      {/* Floating selection bar (Linear's pattern): actions appear where the
          eye already is, and only while rows are selected. */}
      {selected.length > 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-14 z-40 flex justify-center">
          <div
            role="toolbar"
            aria-label="Actions for selected rows"
            className="keel-ink k-rise pointer-events-auto flex h-12 items-center gap-1.5 border border-neutral-200 bg-white pr-1.5 pl-1.5 whitespace-nowrap text-neutral-900 shadow-2xl shadow-black/40"
          >
            <span className="flex h-9 items-center gap-2 bg-neutral-100 pr-1 pl-3 text-[13px] font-medium">
              <span className="k-num text-keel">{selected.length}</span> selected
              <span className="k-num hidden text-[12px] font-normal text-neutral-500 @2xl:inline">{compact(selected.reduce((a, r) => a + r.principal, 0))}</span>
              <button type="button" aria-label="Clear selection" onClick={() => setRowSelection({})} className="flex h-7 w-7 items-center justify-center text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900">
                <X size={13} />
              </button>
            </span>
            <Button size="md" variant="primary" icon={<CircleCheck size={14} />} disabled={!selected.some((r) => r.status === "Not Posted")} onClick={postSelected}>
              Post {selected.filter((r) => r.status === "Not Posted").length || ""}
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
            <span className="mx-1 hidden items-center gap-1 text-[11px] text-neutral-500 @3xl:flex">
              <Kbd>Esc</Kbd> clears
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/* A headline figure in the view header. */
function Figure({ label, value, sub, tone, className }: { label: string; value: string; sub: string; tone?: "warn"; className?: string }) {
  return (
    <div className={clsx("shrink-0 flex-col justify-center border-l border-neutral-200 px-5", className)}>
      <p className="k-eyebrow">{label}</p>
      <p className={clsx("k-num mt-1 text-[17px] leading-none font-medium", tone === "warn" ? "text-amber-700" : "text-neutral-950")}>{value}</p>
      <p className="mt-1 text-[11px] text-neutral-500">{sub}</p>
    </div>
  );
}

/* Wide enough for the row menu's longest label. */
const ROW_MENU_W = 272;

/* The kinds of transaction the row menu can start. */
const NEW_TRANSACTION = ["Security", "Swaps", "FRA", "Fee income", "Manager cash", "Mortgage loan", "Shareholder", "FX forwards", "Cash", "Add link"];

/* A view is "changed" when its sort, filters, search or columns differ from
 * the saved one. */
const DEFAULT_SIG = JSON.stringify(["all", [], [], "", []]);
function signature(table: MRT_TableInstance<Transaction>, filter: Filter) {
  const s = table.getState();
  const hidden = Object.entries(s.columnVisibility).filter(([, v]) => v === false).map(([k]) => k).sort();
  return JSON.stringify([filter, s.sorting, s.columnFilters, s.globalFilter ?? "", hidden]);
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
    return dp < 0 ? <span className={clsx("k-num text-[12px]", v === 0 && "text-neutral-400")}>{fmtUnits(v)}</span> : <Num v={v} dp={dp} className="text-[12px]" />;
  },
});

const numberCols: MRT_ColumnDef<Transaction>[] = [
  numCol("units", "Units", 130, -1),
  numCol("settleCash", "Settlement cash", 150, 2),
  numCol("fxRate", "FX rate", 90, 4),
  numCol("principal", "Principal", 150, 2),
];
