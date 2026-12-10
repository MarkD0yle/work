/* Keel — Detail Analysis, laid out like a Linear issue.
 *
 * - Main column: the answer. Key figures first, then values by basis.
 * - Right rail: Settings as a properties list. Most runs use the defaults, so
 *   settings read as text; "Edit" turns them into inputs and "More options"
 *   opens the rarer ones. The rail drops under the main column in split view.
 * - One primary action: Run analysis.
 * - Data problems are flagged next to the figures they affect. Here there is
 *   no price on file, so the market value of 0 and the unrealized loss are
 *   explained rather than left to look like a real loss. */

import clsx from "clsx";
import { ChevronRight, CircleAlert, FileSearch, History, Play } from "lucide-react";
import { MaterialReactTable, useMaterialReactTable, type MRT_ColumnDef } from "material-react-table";
import { useMemo, useState, type MouseEvent, type ReactNode } from "react";
import { HISTORY_SAMPLE, securityInfo } from "../data";
import type { ViewKind } from "../types";
import { fmt, inputCls, mrtDefaults } from "../tokens";
import { Button, Field, Segmented } from "../ui";

const BASES = ["Stat", "GAAP", "Tax", "Fourth", "Management"] as const;
type Basis = (typeof BASES)[number];
type ValueRow = { metric: string; kind?: "impairment" | "unrealized" | "yield" } & Record<Basis, number>;

function valuesFor(secId: string): { units: number; rows: ValueRow[] } {
  // NGT-2027 ties to the sample transaction history; others are scaled stand-ins.
  const units = secId === "NGT-2027" ? HISTORY_SAMPLE.reduce((a, r) => a + r.units, 0) : 50_000 + (secId.length * 7919) % 90_000;
  const cost = Math.round(units * 0.92);
  const all = (v: number) => Object.fromEntries(BASES.map((b) => [b, v])) as Record<Basis, number>;
  return {
    units,
    rows: [
      { metric: "Accrued", ...all(0) },
      { metric: "Cost", ...all(cost) },
      { metric: "Book value", ...all(units) },
      { metric: "Carry value", ...all(units) },
      { metric: "Market value", ...all(0) },
      { metric: "Total impairment allowance", kind: "impairment", ...all(0) },
      { metric: "PCD impairment allowance", kind: "impairment", ...all(0) },
      { metric: "Collateral dependent allowance", kind: "impairment", ...all(0) },
      { metric: "Unrealized", kind: "unrealized", ...all(-units) },
      { metric: "Book yield", kind: "yield", ...all(4.125) },
      { metric: "Capital basis", ...all(0), Tax: units },
    ],
  };
}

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
          return <span className={clsx(v < 0 && "text-rose-700", v === 0 && "text-neutral-400")}>{fmt(v)}</span>;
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
  const summary = [
    `As of ${asOf.split("-").slice(1).concat(asOf.split("-")[0]).join("/")}`,
    `${currency} currency`,
    `${method} method`,
    `${dateBasis === "ledger" ? "Ledger" : "Trade"} date, ${dayBasis === "end" ? "end" : "start"} of day`,
    `Portfolio ${portfolios.join(", ")}`,
    bases.length === BASES.length ? "All bases" : bases.join(", "),
  ];

  const book = rows.find((r) => r.metric === "Book value")!.Stat;
  const unreal = rows.find((r) => r.metric === "Unrealized")!.Stat;

  const lastRun = (
    <Button
      variant="primary"
      className="w-full"
      icon={<Play size={13} />}
      onClick={() => setRan(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }))}
    >
      Run analysis
    </Button>
  );

  return (
    <div className="@container h-full overflow-y-auto bg-white">
      {/* Breadcrumb header */}
      <header className="sticky top-0 z-20 flex h-11 items-center gap-2 border-b border-neutral-100 bg-white px-4 text-[13px]">
        <span className="text-neutral-500">Detail analysis</span>
        <ChevronRight size={13} className="text-neutral-300" />
        <span className="font-mono text-[12px] font-medium text-neutral-900">{sec.secId}</span>
        <span className="truncate text-neutral-500">{sec.issuer}</span>
        <span className="ml-auto hidden text-[12px] text-neutral-400 @2xl:inline">Last run {ran}</span>
      </header>

      <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-6 py-6 @4xl:flex-row">
        {/* Main column */}
        <div className="min-w-0 flex-1 space-y-5">
          <div>
            <h2 className="text-[22px] font-semibold tracking-tight text-neutral-950">{sec.issuer}</h2>
            <p className="mt-1 text-[13px] text-neutral-500">
              {sec.assetClass} · {sec.secIdType} · {sec.currency} · Matures {sec.maturity}
            </p>
          </div>

          {/* Data warning */}
          <div className="flex items-start gap-3 border border-amber-200 bg-amber-50/60 px-4 py-3">
            <CircleAlert size={16} className="mt-0.5 shrink-0 text-amber-600" />
            <div className="min-w-0 flex-1 text-[13px]">
              <p className="font-medium text-neutral-900">No price on file for {sec.secId}</p>
              <p className="text-neutral-600">
                Market value shows 0.00, so the unrealized loss equals book value. The security matured on {sec.maturity}; check that the maturity was processed.
              </p>
            </div>
            <Button size="sm" onClick={() => onOpen("history", secId)}>Check transactions</Button>
          </div>

          {/* Key figures */}
          <div className="grid grid-cols-2 gap-px border border-neutral-200 bg-neutral-200 @2xl:grid-cols-5">
            <Stat label="Units" value={units.toLocaleString("en-US")} />
            <Stat label="Book value" value={fmt(book)} sub="Stat basis" />
            <Stat label="Market value" value="0.00" sub="No price" warn />
            <Stat label="Unrealized" value={fmt(unreal)} negative sub="Stat basis" />
            <Stat label="Book yield" value="4.125%" />
          </div>

          {/* Values by basis */}
          <section>
            <div className="mb-2 flex items-baseline justify-between">
              <h3 className="text-[13px] font-semibold text-neutral-900">
                Values by basis <span className="font-normal text-neutral-500">in {sec.currency}</span>
              </h3>
              <p className="text-[12px] text-neutral-500">Lot All · Accrued 0.00 · Inflation ratio 1.0</p>
            </div>
            <div className="border border-neutral-200">
              <MaterialReactTable table={table} />
            </div>
          </section>
        </div>

        {/* Properties rail, as on a Linear issue. Stacks under the main column when narrow (split view). */}
        <aside className="w-full shrink-0 space-y-3 @4xl:w-[280px]">
          <Panel
            title="Settings"
            action={
              <button type="button" onClick={() => setEditing((v) => !v)} className="text-[12px] font-medium text-[#5e6ad2] hover:underline">
                {editing ? "Done" : "Edit"}
              </button>
            }
          >
            {!editing ? (
              <dl className="space-y-0.5">
                <Prop label="As of" value={summary[0].replace("As of ", "")} />
                <Prop label="Currency" value={currency} />
                <Prop label="Method" value={method} />
                <Prop label="Date basis" value={`${dateBasis === "ledger" ? "Ledger" : "Trade"}, ${dayBasis === "end" ? "end of day" : "start of day"}`} />
                <Prop label="Position" value={position === "long" ? "Long" : "Short"} />
                <Prop label="Portfolio" value={portfolios.join(", ")} />
                <Prop label="Bases" value={bases.length === BASES.length ? "All 5" : bases.join(", ")} />
              </dl>
            ) : (
              <div className="space-y-3">
                <Field label="As of date" editing>
                  <input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className={inputCls} />
                </Field>
                <Field label="Currency basis" editing>
                  <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputCls}>
                    <option>Local</option>
                    <option>Base</option>
                    <option>Reporting</option>
                  </select>
                </Field>
                <Field label="Value method" editing>
                  <select value={method} onChange={(e) => setMethod(e.target.value)} className={inputCls}>
                    <option>Price</option>
                    <option>Yield</option>
                    <option>Spread</option>
                  </select>
                </Field>
                <button type="button" onClick={() => setMore((v) => !v)} className="text-[12px] font-medium text-[#5e6ad2] hover:underline" aria-expanded={more}>
                  {more ? "Fewer options" : "More options"}
                </button>
                {more && (
                  <div className="space-y-3 border-t border-dashed border-neutral-200 pt-3">
                    <Field label="As of date basis" editing>
                      <Segmented size="sm" value={dateBasis} onChange={setDateBasis} options={[{ value: "ledger", label: "Ledger" }, { value: "trade", label: "Trade" }]} />
                    </Field>
                    <Field label="Transaction date basis" editing>
                      <Segmented size="sm" value={dayBasis} onChange={setDayBasis} options={[{ value: "start", label: "Start of day" }, { value: "end", label: "End of day" }]} />
                    </Field>
                    <Field label="Position" editing>
                      <Segmented size="sm" value={position} onChange={setPosition} options={[{ value: "long", label: "Long" }, { value: "short", label: "Short" }]} />
                    </Field>
                    <Field label="Accounting basis" editing>
                      <div className="flex flex-wrap gap-1">
                        {BASES.map((b) => {
                          const on = bases.includes(b);
                          return (
                            <button
                              key={b}
                              type="button"
                              aria-pressed={on}
                              onClick={() => setBases((cur) => (on ? (cur.length > 1 ? cur.filter((x) => x !== b) : cur) : BASES.filter((x) => cur.includes(x) || x === b)))}
                              className={clsx(
                                "h-6 border px-2 text-[12px]",
                                on ? "border-[#5e6ad2]/40 bg-[#5e6ad2]/10 font-medium text-[#4a55b8]" : "border-neutral-200 text-neutral-600 hover:bg-neutral-50",
                              )}
                            >
                              {b}
                            </button>
                          );
                        })}
                      </div>
                    </Field>
                  </div>
                )}
              </div>
            )}
            <div className="mt-3">{lastRun}</div>
          </Panel>

          {toggles.analysisInfo && (
            <Panel title="Analysis">
              <dl className="space-y-0.5">
                <Prop label="Price date" value="" />
                <Prop label="Price" value="0" />
                <Prop label="Yield" value="0.0" />
                <Prop label="Price to" value={`Maturity, ${sec.maturity}`} />
                <Prop label="Price to par" value="100" />
                <Prop label="Yield to worst" value="0.0" />
                <Prop label="Mod. duration" value="0.0" />
                <Prop label="Convexity" value="0.0" />
                <Prop label="Average life" value="0.0" />
              </dl>
            </Panel>
          )}

          <Panel title="Related">
            <RelatedLink icon={<History size={14} />} label="Transaction history" onClick={(e) => onOpen("history", secId, { inSplit: e.shiftKey })} />
            <RelatedLink icon={<FileSearch size={14} />} label="Security master" onClick={(e) => onOpen("smf", secId, { inSplit: e.shiftKey })} />
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border border-neutral-200 bg-white px-3 pt-2.5 pb-3">
      <header className="mb-2 flex items-center justify-between">
        <h3 className="text-[12px] font-medium text-neutral-500">{title}</h3>
        {action}
      </header>
      {children}
    </section>
  );
}

function Prop({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-h-7 items-center gap-3 text-[13px]">
      <dt className="w-[96px] shrink-0 text-neutral-500">{label}</dt>
      <dd className={clsx("min-w-0 truncate", value ? "text-neutral-900" : "text-neutral-400")}>{value || "—"}</dd>
    </div>
  );
}

function RelatedLink({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: (e: MouseEvent<HTMLButtonElement>) => void }) {
  return (
    <button type="button" onClick={onClick} title="Shift-click to open in split view" className="-mx-1.5 flex h-7 w-[calc(100%+12px)] items-center gap-2 px-1.5 text-left text-[13px] text-neutral-800 hover:bg-neutral-100">
      <span className="text-neutral-500">{icon}</span>
      {label}
    </button>
  );
}

function Stat({ label, value, sub, negative, warn }: { label: string; value: string; sub?: string; negative?: boolean; warn?: boolean }) {
  return (
    <div className="bg-white px-4 py-3">
      <p className="text-[12px] text-neutral-500">{label}</p>
      <p className={clsx("mt-0.5 text-[19px] font-semibold tracking-tight tabular-nums", negative ? "text-rose-700" : "text-neutral-950")}>{value}</p>
      {sub && <p className={clsx("text-[11px]", warn ? "font-medium text-amber-700" : "text-neutral-400")}>{sub}</p>}
    </div>
  );
}
