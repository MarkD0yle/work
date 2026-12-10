/* Keel — Transaction History.
 *
 * Design notes:
 * - Filters fit on one row and show their current values. The rarer ones
 *   (date basis, position, portfolios, manager groups) sit under "More filters".
 * - A "Position after" column shows the running position, so you can see how
 *   the net position was reached without adding it up yourself.
 * - "Aggregate transactions" now groups rows by type with subtotals
 *   (Material React Table grouping). */

import clsx from "clsx";
import { ChevronRight, ListFilter, Play } from "lucide-react";
import { MaterialReactTable, useMaterialReactTable, type MRT_ColumnDef } from "material-react-table";
import { useMemo, useState } from "react";
import { historyFor, securityInfo } from "../data";
import type { HistoryRow } from "../types";
import { mrtDefaults } from "../tokens";
import { Button, Segmented } from "../ui";

type Row = HistoryRow & { after: number };

/** `bare` drops the title and filters, leaving the table (comparison view). */
export function TransactionHistory({ secId, bare }: { secId: string; bare?: boolean }) {
  const sec = securityInfo(secId);
  const [range, setRange] = useState<"inception" | "custom">("inception");
  const [more, setMore] = useState(false);
  const [aggregate, setAggregate] = useState(false);

  // Running position, oldest first.
  const data = useMemo<Row[]>(() => {
    const asc = [...historyFor(secId)].reverse();
    const out = asc.reduce<Row[]>((acc, r) => [...acc, { ...r, after: (acc.at(-1)?.after ?? 0) + r.units }], []);
    return out.reverse();
  }, [secId]);
  const net = data.reduce((a, r) => a + r.units, 0);

  const columns = useMemo<MRT_ColumnDef<Row>[]>(
    () => [
      { accessorKey: "date", header: "Date", size: 110 },
      { accessorKey: "type", header: "Transaction type", size: 220 },
      {
        accessorKey: "units",
        header: "Units",
        size: 130,
        aggregationFn: "sum",
        muiTableHeadCellProps: { align: "right" },
        muiTableBodyCellProps: { align: "right" },
        AggregatedCell: ({ cell }) => <b className="tabular-nums">{signed(cell.getValue<number>())}</b>,
        Cell: ({ cell }) => {
          const v = cell.getValue<number>();
          return <span className={clsx("tabular-nums", v < 0 ? "text-rose-700" : "text-emerald-700")}>{signed(v)}</span>;
        },
      },
      {
        accessorKey: "after",
        header: "Position after",
        size: 140,
        enableGrouping: false,
        muiTableHeadCellProps: { align: "right" },
        muiTableBodyCellProps: { align: "right" },
        Cell: ({ cell }) => <span className="text-neutral-600 tabular-nums">{cell.getValue<number>().toLocaleString("en-US")}</span>,
      },
      { accessorKey: "ta", header: "Txn #", size: 90, Cell: ({ cell }) => <span className="font-mono text-[12px] text-neutral-500">{cell.getValue<number>()}</span> },
      { accessorKey: "portfolio", header: "Portfolio", size: 112 },
      { accessorKey: "currency", header: "Currency", size: 104 },
      { accessorKey: "managerGroup", header: "Manager group", size: 140 },
      { accessorKey: "period", header: "Period", size: 96 },
      { accessorKey: "lot", header: "Lot", size: 72, Cell: ({ cell }) => cell.getValue<string>() || <span className="text-neutral-300">—</span> },
    ],
    [],
  );

  const table = useMaterialReactTable<Row>({
    ...mrtDefaults<Row>(),
    columns,
    data,
    enableGrouping: aggregate,
    enableColumnDragging: false,
    groupedColumnMode: "remove",
    enablePagination: false,
    enableTopToolbar: false,
    muiTableBodyRowProps: ({ row }) => ({ hover: true, sx: { height: 34 }, "data-ta": row.original.ta }),
    state: { grouping: aggregate ? ["type"] : [], expanded: true },
    renderBottomToolbar: () => (
      <div className="flex h-9 items-center gap-4 border-t border-neutral-100 bg-white px-3 text-[12px] text-neutral-500">
        <span>{data.length} transactions</span>
        <span>
          Net units <b className="font-medium text-neutral-900 tabular-nums">{net.toLocaleString("en-US")}</b>
        </span>
        <span className="text-emerald-700">✓ Matches the position in Detail Analysis</span>
      </div>
    ),
  });

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      {!bare && <header className="flex group-data-paned/pane:hidden group-data-bar/pane:hidden h-11 shrink-0 items-center gap-2 border-b border-neutral-100 px-4 text-[13px]">
        <span className="text-neutral-500">Transaction history</span>
        <ChevronRight size={13} className="text-neutral-300" />
        <h2 className="font-mono text-[12px] font-medium text-neutral-900">{sec.secId}</h2>
        <span className="truncate text-neutral-500">{sec.issuer} · Matures {sec.maturity}</span>
      </header>}

      {!bare && <div className="shrink-0 border-b border-neutral-100 px-4 py-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <Segmented size="sm" value={range} onChange={setRange} options={[{ value: "inception", label: "Since inception" }, { value: "custom", label: "Date range" }]} />
          {range === "custom" && (
            <div className="flex items-center gap-1.5 text-[12px] text-neutral-500">
              <input type="date" defaultValue="2015-01-01" className="h-7 border border-neutral-300 px-1.5 text-[12px]" aria-label="From" />
              to
              <input type="date" defaultValue="2026-12-10" className="h-7 border border-neutral-300 px-1.5 text-[12px]" aria-label="To" />
            </div>
          )}
          <Chip label="Currency" value="Local" />
          <Chip label="Bases" value="All 5" />
          <Chip label="Types" value="All" />
          <Chip label="Portfolio" value="GLB-FI-A" />
          <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} className="flex h-7 items-center gap-1.5 px-2 text-[12px] font-medium text-neutral-600 hover:bg-neutral-100">
            <ListFilter size={13} /> {more ? "Fewer filters" : "More filters"}
          </button>
          <label className="ml-auto flex items-center gap-2 text-[12px] text-neutral-700">
            <input type="checkbox" checked={aggregate} onChange={(e) => setAggregate(e.target.checked)} className="accent-keel" />
            Aggregate by type
          </label>
          <Button size="sm" variant="primary" icon={<Play size={12} />}>Run</Button>
        </div>
        {more && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5 border-t border-dashed border-neutral-200 pt-2.5">
            <Chip label="Date basis" value="Ledger date" />
            <Chip label="Position" value="Long" />
            <Chip label="Manager groups" value="Selected (1)" />
            <Chip label="Blotter" value="Any" />
          </div>
        )}
      </div>}

      <div className="min-h-0 flex-1 [&_.MuiPaper-root]:flex [&_.MuiPaper-root]:h-full [&_.MuiPaper-root]:flex-col [&_.MuiTableContainer-root]:flex-1">
        <MaterialReactTable table={table} />
      </div>
    </div>
  );
}

const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toLocaleString("en-US")}`;

function Chip({ label, value }: { label: string; value: string }) {
  return (
    <button type="button" className="flex h-7 items-center gap-1.5 border border-neutral-200 bg-white px-2 text-[12px] shadow-sm hover:bg-neutral-50">
      <span className="text-neutral-500">{label}</span>
      <span className="font-medium text-neutral-900">{value}</span>
    </button>
  );
}
