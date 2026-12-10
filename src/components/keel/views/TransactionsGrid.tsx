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

import { ListItemIcon, MenuItem, Tooltip } from "@mui/material";
import clsx from "clsx";
import { ChevronRight, CircleCheck, Download, FileSearch, History, Printer, RefreshCw, ScanSearch, StickyNote, Trash2, Undo2, X } from "lucide-react";
import {
  MaterialReactTable, MRT_ShowHideColumnsButton, MRT_ToggleFiltersButton, MRT_ToggleFullScreenButton,
  useMaterialReactTable, type MRT_ColumnDef, type MRT_RowSelectionState, type MRT_TableInstance,
} from "material-react-table";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Note, PostedStatus, Transaction, ViewKind } from "../types";
import { NotesPanel, type NoteDraft } from "./NotesPanel";
import { fmt, fmtUnits, mrtDefaults } from "../tokens";
import { Button, Segmented, StatusChip } from "../ui";

type Filter = "all" | PostedStatus;

export type NotesApi = {
  byTa: Record<number, Note[]>;
  /** Transaction whose notes are open in this grid, if any. */
  openTa: number | null;
  open: (ta: number | null) => void;
  save: (ta: number, draft: NoteDraft) => void;
  remove: (ta: number, id: string) => void;
};

export function TransactionsGrid({
  title,
  rows,
  onSelectionChange,
  onOpen,
  onPost,
  onReverse,
  onDelete,
  onNotify,
  notes,
}: {
  title: string;
  rows: Transaction[];
  onSelectionChange: (rows: Transaction[]) => void;
  onOpen: (kind: ViewKind, secId: string, opts?: { inSplit?: boolean }) => void;
  onPost: (rows: Transaction[]) => void;
  onReverse: (rows: Transaction[]) => void;
  onDelete: (rows: Transaction[]) => void;
  onNotify: (msg: string) => void;
  notes: NotesApi;
}) {
  const { byTa, open: openNotes } = notes;
  const notesTxn = notes.openTa === null ? undefined : rows.find((r) => r.ta === notes.openTa);
  const [filter, setFilter] = useState<Filter>("all");
  const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});
  const [refreshed, setRefreshed] = useState("8:53 AM");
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

  useEffect(() => onSelectionChange(selected), [selected, onSelectionChange]);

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
              className="flex h-6 items-center gap-1 px-1 text-[12px] text-neutral-700 hover:bg-neutral-100 hover:text-[#5e6ad2]"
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
            className="font-mono text-[12px] text-neutral-800 underline decoration-neutral-300 underline-offset-2 hover:decoration-[#5e6ad2] hover:text-[#5e6ad2]"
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
      onDoubleClick: (e) => onOpen("detail", row.original.secId, { inSplit: e.shiftKey }),
      sx: {
        cursor: "default",
        height: 34,
        ...(row.original.status === "Deleted" && { "& td": { color: "#a3a3a3" } }),
      },
    }),
    renderRowActionMenuItems: ({ row, closeMenu }) => [
      <MenuItem key="d" dense onClick={() => (onOpen("detail", row.original.secId), closeMenu())}>
        <ListItemIcon><ScanSearch size={15} /></ListItemIcon>Detail analysis
      </MenuItem>,
      <MenuItem key="h" dense onClick={() => (onOpen("history", row.original.secId), closeMenu())}>
        <ListItemIcon><History size={15} /></ListItemIcon>Transaction history
      </MenuItem>,
      <MenuItem key="s" dense onClick={() => (onOpen("smf", row.original.secId), closeMenu())}>
        <ListItemIcon><FileSearch size={15} /></ListItemIcon>Security master
      </MenuItem>,
      <MenuItem key="n" dense onClick={() => (openNotes(row.original.ta), closeMenu())}>
        <ListItemIcon><StickyNote size={15} /></ListItemIcon>Notes
      </MenuItem>,
      <MenuItem key="p" dense disabled={row.original.status !== "Not Posted"} onClick={() => (onPost([row.original]), closeMenu())}>
        <ListItemIcon><CircleCheck size={15} /></ListItemIcon>Post
      </MenuItem>,
    ],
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
          <ToolButton
            label="Refresh"
            onClick={() => {
              setRefreshed(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
              onNotify("Grid refreshed");
            }}
          >
            <RefreshCw size={16} strokeWidth={1.7} />
          </ToolButton>
          <ToolButton
            label="Export rows to CSV"
            onClick={() => {
              const n = exportCsv(title, table.getPrePaginationRowModel().rows.map((r) => r.original));
              onNotify(`${n} rows exported to CSV`);
            }}
          >
            <Download size={16} strokeWidth={1.7} />
          </ToolButton>
          <ToolButton label="Print" onClick={() => onNotify("Print is not part of the prototype")}>
            <Printer size={16} strokeWidth={1.7} />
          </ToolButton>
          <span className="mx-1.5 h-5 w-px bg-neutral-200" />
          <MRT_ToggleFiltersButton table={table} />
          <MRT_ShowHideColumnsButton table={table} />
          <MRT_ToggleFullScreenButton table={table} />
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
        <span>
          <span className="font-medium text-neutral-800 tabular-nums">{table.getFilteredRowModel().rows.length}</span> of {rows.length} rows
        </span>
        {selected.length > 0 && (
          <span>
            Selected cash <span className="font-medium text-neutral-800 tabular-nums">{fmt(selected.reduce((a, r) => a + r.settleCash, 0))}</span>
          </span>
        )}
        <span className="ml-auto min-w-0 truncate">Double-click a row to open Detail Analysis · ⇧ opens it in split view</span>
      </div>
    ),
  });

  return (
    <div className="@container relative flex h-full min-h-0 flex-col bg-white">
      {/* Breadcrumb header, as in Linear's view header. */}
      <header className="flex h-11 shrink-0 items-center gap-2 border-b border-neutral-100 px-4 text-[13px]">
        <span className="text-neutral-500">Daily close</span>
        <ChevronRight size={13} className="text-neutral-300" />
        <h2 className="truncate font-medium text-neutral-900">{title}</h2>
        <span className="ml-2 hidden text-[12px] text-neutral-400 @2xl:inline">Refreshed {refreshed}</span>
        {counts["Not Posted"] > 0 && filter !== "Not Posted" && (
          <button
            type="button"
            onClick={() => setFilter("Not Posted")}
            className="ml-auto flex h-7 items-center gap-1.5 px-2 text-[12px] font-medium whitespace-nowrap text-neutral-700 hover:bg-neutral-100"
          >
            <StatusChip status="Not Posted" iconOnly />
            {counts["Not Posted"]} waiting to post
          </button>
        )}
      </header>
      <div className="relative flex min-h-0 flex-1">
        <div className="min-h-0 min-w-0 flex-1 [&_.MuiPaper-root]:flex [&_.MuiPaper-root]:h-full [&_.MuiPaper-root]:flex-col [&_.MuiTableContainer-root]:flex-1">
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
        <div
          role="toolbar"
          aria-label="Actions for selected rows"
          className="absolute bottom-12 left-1/2 z-40 flex h-11 -translate-x-1/2 items-center gap-1.5 border border-neutral-200 bg-white pr-1.5 pl-3 whitespace-nowrap shadow-lg shadow-neutral-900/10"
        >
          <span className="text-[13px] font-medium text-neutral-900">{selected.length} selected</span>
          <button type="button" aria-label="Clear selection" onClick={() => setRowSelection({})} className="flex h-6 w-6 items-center justify-center text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800">
            <X size={13} />
          </button>
          <span className="mx-1 h-5 w-px bg-neutral-200" />
          <Button size="sm" variant="primary" icon={<CircleCheck size={14} />} disabled={!selected.some((r) => r.status === "Not Posted")} onClick={() => onPost(selected)}>
            Post {selected.filter((r) => r.status === "Not Posted").length || ""}
          </Button>
          <Button size="sm" variant="ghost" icon={<Undo2 size={14} />} disabled={!selected.some((r) => r.status === "Posted")} onClick={() => onReverse(selected)}>
            Reverse
          </Button>
          <Button size="sm" variant="ghost" className="text-rose-700" icon={<Trash2 size={14} />} disabled={selected.every((r) => r.status === "Deleted")} onClick={() => onDelete(selected)}>
            Delete
          </Button>
        </div>
      )}
    </div>
  );
}

/* ── Table tools ──────────────────────────────────────────────────── */

function ToolButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Tooltip title={label}>
      <button type="button" aria-label={label} onClick={onClick} className="flex h-8 w-8 items-center justify-center text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#5e6ad2]">
        {children}
      </button>
    </Tooltip>
  );
}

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
    return <span className={clsx(v === 0 && "text-neutral-400")}>{dp < 0 ? fmtUnits(v) : fmt(v, dp)}</span>;
  },
});

const numberCols: MRT_ColumnDef<Transaction>[] = [
  numCol("units", "Units", 130, -1),
  numCol("settleCash", "Settlement cash", 150, 2),
  numCol("fxRate", "FX rate", 90, 4),
  numCol("principal", "Principal", 150, 2),
];
