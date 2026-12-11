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
import { CircleCheck, ListFilter, Play } from "lucide-react";
import { MaterialReactTable, useMaterialReactTable, type MRT_ColumnDef } from "material-react-table";
import { useMemo, useState } from "react";
import { historyFor, securityInfo } from "../data";
import type { HistoryRow } from "../types";
import { mrtDefaults } from "../tokens";
import { Checkbox, DateInput } from "../form";
import { RecordHeader } from "../record";
import { Button, FilterChip, Segmented } from "../ui";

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
          return <span className={clsx("tabular-nums", v < 0 && "text-rose-700")}>{signed(v)}</span>;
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
        <span className="flex items-center gap-1 text-keel">
          <CircleCheck size={13} /> Matches the position in Detail Analysis
        </span>
      </div>
    ),
  });

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      {!bare && <RecordHeader named="hide" kind="Transaction history" title={sec.secId} mono description={`${sec.issuer} · Matures ${sec.maturity}`} />}

      {!bare && <div className="shrink-0 border-b border-neutral-100 px-4 py-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <Segmented size="sm" value={range} onChange={setRange} options={[{ value: "inception", label: "Since inception" }, { value: "custom", label: "Date range" }]} />
          {range === "custom" && (
            <div className="flex items-center gap-1.5 text-xs text-neutral-500">
              <span className="w-36"><DateInput cell defaultValue="2015-01-01" aria-label="From" /></span>
              to
              <span className="w-36"><DateInput cell defaultValue="2026-12-10" aria-label="To" /></span>
            </div>
          )}
          <FilterChip label="Currency" value="Local" />
          <FilterChip label="Bases" value="All 5" />
          <FilterChip label="Types" value="All" />
          <FilterChip label="Portfolio" value="GLB-FI-A" />
          <Button size="sm" variant="ghost" icon={<ListFilter size={13} />} aria-expanded={more} onClick={() => setMore((v) => !v)}>
            {more ? "Fewer filters" : "More filters"}
          </Button>
          <span className="ml-auto" />
          <Checkbox label="Aggregate by type" checked={aggregate} onChange={setAggregate} />
          <Button size="sm" variant="primary" icon={<Play size={12} />}>Run</Button>
        </div>
        {more && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5 border-t border-dashed border-neutral-200 pt-2.5">
            <FilterChip label="Date basis" value="Ledger date" />
            <FilterChip label="Position" value="Long" />
            <FilterChip label="Manager groups" value="Selected (1)" />
            <FilterChip label="Blotter" value="Any" />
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
