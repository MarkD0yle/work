/* Keel — compare two to four securities, with every table at full width.
 *
 * - Detail Analysis becomes one table: a column per security, and the
 *   difference from the first one beside each of the others.
 * - Transaction History and Security Master stack top to bottom, so columns
 *   line up. Scrolling one table sideways scrolls the others. */

import clsx from "clsx";
import { ChevronDown, Maximize2, Minimize2, Plus, X } from "lucide-react";
import { MaterialReactTable, useMaterialReactTable, type MRT_ColumnDef } from "material-react-table";
import { Fragment, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type UIEvent } from "react";
import { BASES, valuesFor, type Basis } from "./analysis";
import { securityInfo, TRANSACTIONS } from "./data";
import { fmt, mrtDefaults } from "./tokens";
import { SCREENS, type PanelKind } from "./screens";
import { Segmented } from "./ui";
import { SecurityMaster } from "./views/SecurityMaster";
import { TransactionHistory } from "./views/TransactionHistory";
import { BookPanel } from "./Workbook";

export type Comparison = { secIds: string[]; kind: PanelKind };
const MAX = 4;

const ALL_SECURITIES = [...new Set(TRANSACTIONS.map((t) => t.secId))];

export function CompareView({
  value, onChange, onStop, toggles,
}: {
  value: Comparison;
  onChange: (c: Comparison) => void;
  onStop: () => void;
  toggles: Record<string, boolean>;
}) {
  const { secIds, kind } = value;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <CompareBar value={value} onChange={onChange} onStop={onStop} />
      {kind === "detail" ? <CompareTable secIds={secIds} toggles={toggles} /> : <Stack key={secIds.join()} secIds={secIds} kind={kind} />}
    </div>
  );
}

function CompareBar({ value, onChange, onStop }: { value: Comparison; onChange: (c: Comparison) => void; onStop: () => void }) {
  const { secIds, kind } = value;
  /** Which security is being replaced; "add" adds one. */
  const [picking, setPicking] = useState<number | "add" | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  return (
    <div ref={bar} className="relative z-40 flex h-10 shrink-0 items-center gap-1 border-b border-neutral-200 bg-white px-2">
      <span className="px-1 text-[13px] text-neutral-500">Compare</span>
      {secIds.map((id, i) => (
        <Fragment key={id}>
          {i > 0 && <span className="text-[12px] text-neutral-400">vs</span>}
          <span className="flex h-7 items-center border border-neutral-200">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={picking === i}
              title={`${securityInfo(id).issuer}. Click to change`}
              onClick={() => setPicking((p) => (p === i ? null : i))}
              className={clsx("flex h-full items-center gap-1 px-2 text-[13px] font-semibold text-neutral-900 hover:bg-neutral-100", picking === i && "bg-neutral-100")}
            >
              {id}
              <ChevronDown size={13} className="text-neutral-500" />
            </button>
            {secIds.length > 2 && (
              <button
                type="button"
                aria-label={`Remove ${id}`}
                onClick={() => onChange({ ...value, secIds: secIds.filter((s) => s !== id) })}
                className="flex h-full w-6 items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
              >
                <X size={12} />
              </button>
            )}
          </span>
        </Fragment>
      ))}
      {secIds.length < MAX && (
        <button type="button" onClick={() => setPicking((p) => (p === "add" ? null : "add"))} className="flex h-7 items-center gap-1 px-2 text-[12px] font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900">
          <Plus size={14} /> Add
        </button>
      )}
      <div className="ml-auto flex items-center gap-2">
        <Segmented<PanelKind> size="sm" value={kind} options={SCREENS} onChange={(k) => onChange({ ...value, kind: k })} />
        <span className="h-5 w-px bg-neutral-200" />
        <button type="button" onClick={onStop} className="flex h-7 items-center gap-1.5 px-2 text-[12px] font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900">
          <X size={14} /> Stop comparing
        </button>
      </div>
      {picking !== null && (
        <BookPanel
          label={picking === "add" ? "Add a security" : `Replace ${secIds[picking]} with`}
          side="left"
          anchor={bar}
          onClose={() => setPicking(null)}
          rows={ALL_SECURITIES.filter((s) => !secIds.includes(s)).map((s) => ({
            key: s,
            name: s,
            detail: securityInfo(s).issuer,
            kind: "detail",
            onPick: () => onChange({ ...value, secIds: picking === "add" ? [...secIds, s] : secIds.map((old, i) => (i === picking ? s : old)) }),
          }))}
        />
      )}
    </div>
  );
}

/* ── Detail Analysis as one table ─────────────────────────────────── */

type CompareRow = { metric: string; kind?: string; values: (string | number)[] };

const differs = (r: CompareRow) => r.values.some((v) => v !== r.values[0]);
const show = (r: CompareRow, v: string | number) => (typeof v === "string" ? v : r.kind === "yield" ? `${v.toFixed(3)}%` : fmt(v));

function CompareTable({ secIds, toggles }: { secIds: string[]; toggles: Record<string, boolean> }) {
  const [basis, setBasis] = useState<Basis>("Stat");
  const [onlyDiff, setOnlyDiff] = useState(false);

  const rows = useMemo<CompareRow[]>(() => {
    const info = secIds.map(securityInfo);
    const vals = secIds.map(valuesFor);
    const all: CompareRow[] = [
      { metric: "Issuer", values: info.map((s) => s.issuer) },
      { metric: "Asset class", values: info.map((s) => s.assetClass) },
      { metric: "Maturity", values: info.map((s) => s.maturity) },
      { metric: "Units", values: vals.map((v) => v.units) },
      ...vals[0].rows.map((r, i) => ({ metric: r.metric, kind: r.kind, values: vals.map((v) => v.rows[i][basis]) })),
    ];
    return all.filter(
      (r) => (r.kind !== "impairment" || toggles.impairment) && (r.kind !== "unrealized" || toggles.unrealized) && (!onlyDiff || differs(r)),
    );
  }, [secIds, basis, onlyDiff, toggles]);

  const columns = useMemo<MRT_ColumnDef<CompareRow>[]>(() => {
    const right = { muiTableHeadCellProps: { align: "right" }, muiTableBodyCellProps: { align: "right" } } as const;
    return [
      {
        accessorKey: "metric",
        header: "",
        size: 230,
        Cell: ({ row }) => <span className={clsx(row.original.kind === "impairment" ? "pl-3 text-neutral-600" : "text-neutral-900")}>{row.original.metric}</span>,
      },
      ...secIds.flatMap<MRT_ColumnDef<CompareRow>>((id, i) => [
        {
          id,
          header: id,
          accessorFn: (r) => r.values[i],
          size: 170,
          ...right,
          Cell: ({ row }) => {
            const v = row.original.values[i];
            return <span className={clsx("tabular-nums", v === 0 && "text-neutral-400", typeof v === "number" && v < 0 && "text-rose-700")}>{show(row.original, v)}</span>;
          },
        },
        ...(i === 0
          ? []
          : [
              {
                id: `${id}-diff`,
                header: `vs ${secIds[0]}`,
                accessorFn: (r: CompareRow) => r.values[i],
                size: 150,
                ...right,
                Cell: ({ row }: { row: { original: CompareRow } }) => {
                  const r = row.original;
                  const [a, b] = [r.values[0], r.values[i]];
                  if (a === b) return <span className="text-neutral-400">Same</span>;
                  if (typeof a === "string" || typeof b === "string") return <span className="font-medium text-neutral-900">Different</span>;
                  const d = b - a;
                  return <span className={clsx("font-medium tabular-nums", d < 0 ? "text-rose-700" : "text-neutral-900")}>{`${d > 0 ? "+" : ""}${show(r, d)}`}</span>;
                },
              },
            ]),
      ]),
    ];
  }, [secIds]);

  const table = useMaterialReactTable<CompareRow>({
    ...mrtDefaults<CompareRow>(),
    columns,
    data: rows,
    enableSorting: false,
    enableColumnActions: false,
    enableTopToolbar: false,
    enableBottomToolbar: false,
    enablePagination: false,
    enableColumnPinning: true,
    layoutMode: "grid",
    state: { columnOrder: columns.map((c) => c.id ?? String(c.accessorKey)), columnPinning: { left: ["metric"] } },
    initialState: { density: "compact" },
    muiTableBodyRowProps: { hover: true, sx: { height: 34 } },
    muiTableBodyCellProps: ({ column }) => (column.id.endsWith("-diff") ? { sx: { backgroundColor: "var(--color-neutral-50)" } } : {}),
  });

  return (
    <>
      <div className="flex h-10 shrink-0 items-center gap-3 border-b border-neutral-100 px-3">
        <Segmented<Basis> size="sm" value={basis} options={BASES.map((b) => ({ value: b, label: b }))} onChange={setBasis} />
        <label className="ml-auto flex items-center gap-2 text-[12px] text-neutral-700">
          <input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} className="accent-keel" />
          Differences only
        </label>
      </div>
      <div className="min-h-0 flex-1 [&_.MuiPaper-root]:flex [&_.MuiPaper-root]:h-full [&_.MuiPaper-root]:flex-col [&_.MuiTableContainer-root]:flex-1">
        <MaterialReactTable table={table} />
      </div>
    </>
  );
}

/* ── Other screens, stacked ───────────────────────────────────────── */

function Stack({ secIds, kind }: { secIds: string[]; kind: PanelKind }) {
  /** The one security filling the screen, if any. */
  const [full, setFull] = useState<string | null>(null);
  const [ratio, setRatio] = useState(0.5);
  const area = useRef<HTMLDivElement>(null);
  const two = secIds.length === 2;

  // Scroll events do not bubble, so listen on the way down.
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    const from = e.target as HTMLElement;
    if (!from.classList.contains("MuiTableContainer-root")) return;
    area.current?.querySelectorAll<HTMLElement>(".MuiTableContainer-root").forEach((el) => {
      if (el !== from && el.scrollLeft !== from.scrollLeft) el.scrollLeft = from.scrollLeft;
    });
  };

  const startResize = (e: ReactPointerEvent) => {
    const r = area.current?.getBoundingClientRect();
    if (!r || full) return;
    e.preventDefault();
    const move = (ev: PointerEvent) => setRatio(Math.min(0.8, Math.max(0.2, (ev.clientY - r.top) / r.height)));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div ref={area} onScrollCapture={onScroll} className="flex min-h-0 flex-1 flex-col">
      {secIds.map((id, i) => {
        const folded = full !== null && full !== id;
        return (
          <Fragment key={id}>
            {i > 0 && (
              <div
                role="separator"
                aria-orientation="horizontal"
                aria-label="Resize. Double-click to fill the screen"
                title={two ? "Drag to resize. Double-click to fill the screen" : undefined}
                onPointerDown={two ? startResize : undefined}
                onDoubleClick={() => setFull((f) => (f ? null : secIds[0]))}
                className={clsx("h-[7px] shrink-0 border-y border-neutral-200 bg-neutral-100 hover:bg-keel/20", two && !full && "cursor-row-resize")}
              />
            )}
            <section
              aria-label={id}
              className="flex min-h-0 flex-col"
              style={{ flex: folded ? "0 0 auto" : two && !full && i === 0 ? `0 0 calc(${ratio * 100}% - 4px)` : "1 1 0%" }}
            >
              <header className="flex h-8 shrink-0 items-center gap-2 border-b border-neutral-200 bg-neutral-50 pr-1.5 pl-3 text-[13px]">
                <h2 className="font-semibold text-neutral-900">{id}</h2>
                <span className="truncate text-neutral-500">{securityInfo(id).issuer}</span>
                <button
                  type="button"
                  onClick={() => setFull(full ? (folded ? id : null) : id)}
                  className="ml-auto flex h-6 shrink-0 items-center gap-1.5 px-1.5 text-[12px] font-medium text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900"
                >
                  {full === id ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                  {full === id ? "Show all" : "Full view"}
                </button>
              </header>
              <div className={clsx("min-h-0 flex-1", folded && "hidden")}>
                {kind === "history" ? <TransactionHistory secId={id} bare /> : <SecurityMaster secId={id} />}
              </div>
            </section>
          </Fragment>
        );
      })}
    </div>
  );
}
