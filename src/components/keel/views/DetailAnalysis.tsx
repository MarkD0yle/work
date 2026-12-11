/* Keel — Detail Analysis: a read-out (see FRAMEWORK.md).
 *
 * - Main column: the answer. Key figures first, then values by basis.
 * - Right rail: Settings. Most runs use the defaults, so settings read as
 *   text; "Edit" turns them into inputs and "More options" shows the rarer
 *   ones. The rail drops under the main column in split view.
 * - One primary action: Run analysis.
 * - Data problems are flagged next to the figures they affect. Here there is
 *   no price on file, so the market value of 0 and the unrealized loss are
 *   explained rather than left to look like a real loss. */

import clsx from "clsx";
import { FileSearch, History, Play } from "lucide-react";
import { MaterialReactTable, useMaterialReactTable, type MRT_ColumnDef } from "material-react-table";
import { useMemo, useState } from "react";
import { BASES, valuesFor, type Basis, type ValueRow } from "../analysis";
import { securityInfo } from "../data";
import type { ViewKind } from "../types";
import { fmt, mrtDefaults } from "../tokens";
import { Checkbox, ControlRow, DateInput, Field, Select } from "../form";
import { FormGrid, MessageBar, Panel, PanelBody, RecordHeader } from "../record";
import { Button, Num, Segmented, Tile } from "../ui";


export function DetailAnalysis({
  secId,
  toggles,
  onOpen,
}: {
  secId: string;
  toggles: Record<string, boolean>;
  onOpen: (kind: ViewKind, secId: string, opts?: { inSplit?: boolean }) => void;
}) {
  const sec = securityInfo(secId);
  const { units, rows } = useMemo(() => valuesFor(secId), [secId]);
  const [editing, setEditing] = useState(false);
  const [more, setMore] = useState(false);
  const [asOf, setAsOf] = useState("2026-12-10");
  const [currency, setCurrency] = useState("Local");
  const [method, setMethod] = useState("Price");
  const [dateBasis, setDateBasis] = useState<"ledger" | "trade">("ledger");
  const [dayBasis, setDayBasis] = useState<"start" | "end">("end");
  const [position, setPosition] = useState<"long" | "short">("long");
  const [bases, setBases] = useState<Basis[]>([...BASES]);
  const [ran, setRan] = useState("8:54 AM");

  const visibleRows = rows.filter(
    (r) => (r.kind !== "impairment" || toggles.impairment) && (r.kind !== "unrealized" || toggles.unrealized),
  );

  const columns = useMemo<MRT_ColumnDef<ValueRow>[]>(
    () => [
      {
        accessorKey: "metric",
        header: "",
        size: 230,
        Cell: ({ cell, row }) => (
          <span className={clsx("flex items-center gap-2", row.original.kind === "impairment" && "pl-3 text-neutral-600")}>
            {row.original.kind === "impairment" && <span className="h-3 w-px bg-neutral-300" />}
            {cell.getValue<string>()}
          </span>
        ),
      },
      ...bases.map<MRT_ColumnDef<ValueRow>>((b) => ({
        accessorKey: b,
        header: b,
        size: 140,
        muiTableHeadCellProps: { align: "right" },
        muiTableBodyCellProps: { align: "right" },
        Cell: ({ cell, row }) => {
          const v = cell.getValue<number>();
          if (row.original.kind === "yield") return `${v.toFixed(3)}%`;
          return <Num v={v} className="text-[12px]" />;
        },
      })),
    ],
    [bases],
  );

  const table = useMaterialReactTable<ValueRow>({
    ...mrtDefaults<ValueRow>(),
    columns,
    data: visibleRows,
    enableSorting: false,
    enableColumnActions: false,
    enableTopToolbar: false,
    enableBottomToolbar: false,
    enablePagination: false,
    enableColumnPinning: true,
    layoutMode: "grid",
    initialState: { density: "compact", columnPinning: { left: ["metric"] } },
    muiTableBodyRowProps: { hover: true, sx: { height: 32 } },
  });

  const portfolios = ["GLB-FI-A"];
  const book = rows.find((r) => r.metric === "Book value")!.Stat;
  const bookYield = rows.find((r) => r.metric === "Book yield")!.Stat;
  const unreal = rows.find((r) => r.metric === "Unrealized")!.Stat;

  const dateText = asOf.split("-").slice(1).concat(asOf.split("-")[0]).join("/");

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <RecordHeader named="hide" kind="Detail analysis" title={sec.secId} mono description={sec.issuer} actions={<span className="hidden text-xs text-neutral-400 @2xl:inline">Last run {ran}</span>} />
      <MessageBar tone="warning" action={<Button size="sm" onClick={() => onOpen("history", secId)}>Check transactions</Button>}>
        <b className="font-medium">No price on file for {sec.secId}.</b> Market value shows 0.00, so the unrealized loss equals book value. The security matured on {sec.maturity}; check that the maturity was processed.
      </MessageBar>

      <div className="@container min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-6 py-6 @4xl:flex-row">
          {/* Main column */}
          <div className="@container min-w-0 flex-1 space-y-4">
            <div>
              <p className="k-eyebrow mb-2">{sec.secId} · Detail analysis</p>
              <h2 className="font-display text-[40px] leading-none text-neutral-950">{sec.issuer}</h2>
              <p className="mt-2.5 text-[13px] text-neutral-500">
                {sec.assetClass} · {sec.secIdType} · {sec.currency} · Matures {sec.maturity}
              </p>
            </div>

            {/* Key figures */}
            <div className="grid grid-cols-2 gap-px border border-neutral-200 bg-neutral-200 @2xl:grid-cols-5 [&>:last-child]:col-span-2 @2xl:[&>:last-child]:col-span-1">
              <Tile size="sm" className={TILE} label="Units" value={units.toLocaleString("en-US")} />
              <Tile size="sm" className={TILE} label="Book value" value={fmt(book)} sub="Stat basis" />
              <Tile size="sm" className={TILE} label="Market value" value="0.00" sub="No price" subTone="warn" />
              <Tile size="sm" className={TILE} label="Unrealized" value={fmt(unreal)} tone={unreal < 0 ? "negative" : undefined} sub="Stat basis" />
              <Tile size="sm" className={TILE} label="Book yield" value={`${bookYield.toFixed(3)}%`} />
            </div>

            <Panel
              title={
                <>
                  Values by basis <span className="font-normal text-neutral-500">in {sec.currency}</span>
                </>
              }
              actions={<span className="hidden text-xs text-neutral-500 @2xl:inline">Lot All · Accrued 0.00 · Inflation ratio 1.0</span>}
            >
              <MaterialReactTable table={table} />
            </Panel>
          </div>

          {/* Settings rail. Stacks under the main column when narrow (split view). */}
          <aside className="w-full shrink-0 space-y-4 @4xl:w-[300px]">
            <Panel
              title="Settings"
              actions={
                <Button size="sm" variant="ghost" onClick={() => setEditing((v) => !v)}>
                  {editing ? "Done" : "Edit"}
                </Button>
              }
            >
              <FormGrid two>
                <Field label="As of date" value={dateText} editing={editing}>
                  <DateInput value={asOf} onChange={(e) => setAsOf(e.target.value)} />
                </Field>
                <Field label="Currency basis" value={currency} editing={editing}>
                  <Select options={["Local", "Base", "Reporting"]} value={currency} onChange={setCurrency} />
                </Field>
                <Field label="Value method" value={method} editing={editing}>
                  <Select options={["Price", "Yield", "Spread"]} value={method} onChange={setMethod} />
                </Field>
                <Field label="Portfolio" value={portfolios.join(", ")} />
                {(!editing || more) && (
                  <>
                    <Field label="As of date basis" value={dateBasis === "ledger" ? "Ledger" : "Trade"} editing={editing} wide={editing} group>
                      <Segmented size="sm" value={dateBasis} onChange={setDateBasis} options={[{ value: "ledger", label: "Ledger" }, { value: "trade", label: "Trade" }]} />
                    </Field>
                    <Field label="Transaction date basis" value={dayBasis === "end" ? "End of day" : "Start of day"} editing={editing} wide={editing} group>
                      <Segmented size="sm" value={dayBasis} onChange={setDayBasis} options={[{ value: "start", label: "Start of day" }, { value: "end", label: "End of day" }]} />
                    </Field>
                    <Field label="Position" value={position === "long" ? "Long" : "Short"} editing={editing} wide={editing} group>
                      <Segmented size="sm" value={position} onChange={setPosition} options={[{ value: "long", label: "Long" }, { value: "short", label: "Short" }]} />
                    </Field>
                    <Field label="Accounting bases" value={bases.length === BASES.length ? "All 5" : bases.join(", ")} editing={editing} wide={editing} group>
                      <ControlRow>
                        {BASES.map((b) => {
                          const on = bases.includes(b);
                          return <Checkbox key={b} label={b} checked={on} onChange={() => setBases((cur) => (on ? (cur.length > 1 ? cur.filter((x) => x !== b) : cur) : BASES.filter((x) => cur.includes(x) || x === b)))} />;
                        })}
                      </ControlRow>
                    </Field>
                  </>
                )}
              </FormGrid>
              <PanelBody>
                <div className="flex flex-col gap-2">
                  {editing && (
                    <Button size="sm" variant="ghost" aria-expanded={more} onClick={() => setMore((v) => !v)}>
                      {more ? "Fewer options" : "More options"}
                    </Button>
                  )}
                  <Button variant="primary" icon={<Play size={13} />} onClick={() => setRan(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }))}>
                    Run analysis
                  </Button>
                </div>
              </PanelBody>
            </Panel>

            {toggles.analysisInfo && (
              <Panel title="Analysis">
                <FormGrid two>
                  <Field label="Price date" value="" />
                  <Field label="Price" value="0" />
                  <Field label="Yield" value="0.0" />
                  <Field label="Price to" value={`Maturity, ${sec.maturity}`} />
                  <Field label="Price to par" value="100" />
                  <Field label="Yield to worst" value="0.0" />
                  <Field label="Mod. duration" value="0.0" />
                  <Field label="Convexity" value="0.0" />
                  <Field label="Average life" value="0.0" />
                </FormGrid>
              </Panel>
            )}

            <Panel title="Related">
              <PanelBody>
                <div className="flex flex-col items-start gap-1">
                  <Button variant="ghost" title="Shift-click to open in split view" icon={<History size={14} />} onClick={(e) => onOpen("history", secId, { inSplit: e.shiftKey })}>
                    Transaction history
                  </Button>
                  <Button variant="ghost" title="Shift-click to open in split view" icon={<FileSearch size={14} />} onClick={(e) => onOpen("smf", secId, { inSplit: e.shiftKey })}>
                    Security master
                  </Button>
                </div>
              </PanelBody>
            </Panel>
          </aside>
        </div>
      </div>
    </div>
  );
}

/* A figure in the row of tiles. */
const TILE = "bg-white px-4 py-3";
