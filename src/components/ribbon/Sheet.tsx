import { ArrowDown, ArrowUp, ListFilter } from "lucide-react";
import { cx, tone as toneTokens, type Tone } from "../patterns/tokens";
import { COLUMNS, NAV_SERIES, formatValue, sortedRows, type ColKey, type Doc, type Palette, type Row, type Selection, type Status } from "./workbook";

/* Sheet — the grid and chart the ribbon acts on.
 *
 * Four things can be selected, and each one brings its own contextual tab:
 * a cell (no extra tab — Home already covers it), a column header (Column),
 * row numbers (Rows), or the chart (Chart › Design and Format).
 */

const STATUS_TONE: Record<Status, Tone> = { Pending: "neutral", Approved: "positive", Flagged: "warning", Break: "negative" };
const HIGHLIGHT = { yellow: "bg-yellow-100", green: "bg-emerald-100", red: "bg-red-100" } as const;
const ZOOM = { "90": "text-[11px]", "100": "text-xs", "115": "text-sm" } as const;

export function Sheet({ doc, selection, onSelect }: { doc: Doc; selection: Selection; onSelect: (s: Selection) => void }) {
  const rows = sortedRows(doc);
  const cols = COLUMNS.filter((c) => !doc.hidden.includes(c.key));
  const grid = doc.view.gridlines;
  const selectedRows = selection.kind === "rows" ? selection.rowIds : [];

  const clickRow = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (e.metaKey || e.ctrlKey) {
      const next = selectedRows.includes(id) ? selectedRows.filter((x) => x !== id) : [...selectedRows, id];
      onSelect(next.length ? { kind: "rows", rowIds: next } : { kind: "none" });
    } else if (e.shiftKey && selectedRows.length) {
      const ids = rows.map((r) => r.id);
      const a = ids.indexOf(selectedRows[0]);
      const b = ids.indexOf(id);
      onSelect({ kind: "rows", rowIds: ids.slice(Math.min(a, b), Math.max(a, b) + 1) });
    } else onSelect({ kind: "rows", rowIds: [id] });
  };

  const cellBorder = grid ? "border-r border-b border-neutral-200" : "border-b border-transparent";

  return (
    <div className={cx("min-h-full p-0", ZOOM[doc.view.zoom])} onClick={() => onSelect({ kind: "none" })}>
      <table className="border-separate border-spacing-0 bg-white tabular-nums">
        <thead>
          {doc.view.headers && (
            <tr>
              <th className={cx("sticky top-0 left-0 z-20 h-5 w-10 bg-neutral-100", cellBorder)} />
              {cols.map((c) => {
                const on = (selection.kind === "column" && selection.col === c.key) || (selection.kind === "cell" && selection.col === c.key);
                return (
                  <th
                    key={c.key}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect({ kind: "column", col: c.key });
                    }}
                    className={cx(
                      "sticky top-0 z-10 h-5 cursor-pointer text-center text-[10px] font-medium select-none",
                      cellBorder,
                      selection.kind === "column" && selection.col === c.key ? "bg-amber-200 text-amber-900" : on ? "bg-neutral-200 text-neutral-800" : "bg-neutral-100 text-neutral-500 hover:bg-neutral-200",
                      doc.frozen && c.key === "instrument" && "left-10 z-20",
                    )}
                  >
                    {c.letter}
                  </th>
                );
              })}
            </tr>
          )}
          <tr>
            {doc.view.headers && <th className={cx("sticky left-0 z-20 w-10 bg-neutral-100", doc.view.headers && "top-5", cellBorder)} />}
            {cols.map((c) => {
              const colSel = selection.kind === "column" && selection.col === c.key;
              return (
                <th
                  key={c.key}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect({ kind: "column", col: c.key });
                  }}
                  className={cx(
                    "sticky z-10 cursor-pointer px-2 py-1.5 text-left font-semibold whitespace-nowrap text-neutral-700 select-none",
                    doc.view.headers ? "top-5" : "top-0",
                    c.width,
                    c.numeric && "text-right",
                    cellBorder,
                    colSel ? "bg-amber-50" : "bg-neutral-50 hover:bg-neutral-100",
                    doc.frozen && c.key === "instrument" && cx("z-20 shadow-[1px_0_0_var(--color-neutral-300)]", doc.view.headers ? "left-10" : "left-0"),
                  )}
                >
                  <span className={cx("inline-flex items-center gap-1", c.numeric && "flex-row-reverse")}>
                    {c.label}
                    {doc.sort?.col === c.key && (doc.sort.dir === "asc" ? <ArrowUp className="h-3 w-3 text-neutral-500" /> : <ArrowDown className="h-3 w-3 text-neutral-500" />)}
                    {doc.filter && <ListFilter className="h-3 w-3 text-neutral-400" />}
                  </span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const rowOn = selectedRows.includes(r.id);
            return (
              <tr key={r.id}>
                {doc.view.headers && (
                  <th
                    scope="row"
                    onClick={(e) => clickRow(e, r.id)}
                    className={cx("sticky left-0 z-10 w-10 cursor-pointer text-center text-[10px] font-medium select-none", cellBorder, rowOn ? "bg-violet-200 text-violet-900" : "bg-neutral-100 text-neutral-500 hover:bg-neutral-200")}
                  >
                    {i + 1}
                  </th>
                )}
                {cols.map((c) => (
                  <Cell
                    key={c.key}
                    doc={doc}
                    row={r}
                    col={c.key}
                    numeric={!!c.numeric}
                    border={cellBorder}
                    rowOn={rowOn}
                    colOn={selection.kind === "column" && selection.col === c.key}
                    active={selection.kind === "cell" && selection.rowId === r.id && selection.col === c.key}
                    onSelect={() => onSelect({ kind: "cell", rowId: r.id, col: c.key })}
                  />
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>

      <NavChart doc={doc} selected={selection.kind === "chart"} onSelect={() => onSelect({ kind: "chart" })} />
    </div>
  );
}

function Cell({ doc, row, col, numeric, border, rowOn, colOn, active, onSelect }: { doc: Doc; row: Row; col: ColKey; numeric: boolean; border: string; rowOn: boolean; colOn: boolean; active: boolean; onSelect: () => void }) {
  const f = doc.cellFmt[`${row.id}:${col}`] ?? {};
  const align = f.align ?? (numeric ? "right" : "left");
  return (
    <td
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      className={cx(
        "cursor-cell px-2 py-1.5 text-neutral-800",
        border,
        f.wrap ? "max-w-40 whitespace-normal" : "whitespace-nowrap",
        align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left",
        f.bold && "font-semibold",
        f.italic && "italic",
        f.underline && "underline",
        f.strike && "line-through",
        f.highlight ? HIGHLIGHT[f.highlight] : rowOn ? "bg-violet-50" : colOn ? "bg-amber-50/70" : "bg-white",
        active && "outline-2 -outline-offset-2 outline-emerald-600",
        doc.frozen && col === "instrument" && cx("sticky z-[5] shadow-[1px_0_0_var(--color-neutral-300)]", doc.view.headers ? "left-10" : "left-0"),
      )}
    >
      {col === "status" ? (
        <span className={cx("inline-flex items-center border px-1.5 text-[10px] font-medium", toneTokens[STATUS_TONE[row.status]].soft)}>{row.status}</span>
      ) : col === "owner" && !row.owner ? (
        <span className="text-neutral-400">—</span>
      ) : (
        formatValue(doc, row, col)
      )}
    </td>
  );
}

/* ------------------------------------------------------------------ */

const PALETTE: Record<Palette, { a: { stroke: string; fill: string }; b: { stroke: string; fill: string } }> = {
  mono: { a: { stroke: "stroke-neutral-900", fill: "fill-neutral-900" }, b: { stroke: "stroke-neutral-400", fill: "fill-neutral-300" } },
  ocean: { a: { stroke: "stroke-sky-600", fill: "fill-sky-600" }, b: { stroke: "stroke-teal-400", fill: "fill-teal-300" } },
  ember: { a: { stroke: "stroke-orange-600", fill: "fill-orange-600" }, b: { stroke: "stroke-amber-400", fill: "fill-amber-300" } },
};

function NavChart({ doc, selected, onSelect }: { doc: Doc; selected: boolean; onSelect: () => void }) {
  const { type, legend, gridlines, benchmark, palette } = doc.chart;
  const W = 640;
  const H = 220;
  const pad = { l: 36, r: 12, t: 16, b: 24 };
  const min = 98;
  const max = 113;
  const x = (i: number) => pad.l + (i + 0.5) * ((W - pad.l - pad.r) / 12);
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b);
  const series = [{ name: "Portfolio", data: NAV_SERIES.portfolio, c: PALETTE[palette].a }, ...(benchmark ? [{ name: "Benchmark", data: NAV_SERIES.benchmark, c: PALETTE[palette].b }] : [])];
  const band = (W - pad.l - pad.r) / 12;
  const barW = (band * 0.7) / series.length;

  return (
    <figure
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      aria-label="NAV chart. Click to select."
      className={cx("relative mt-6 ml-12 w-[640px] cursor-pointer border bg-white", selected ? "border-sky-500 ring-2 ring-sky-200" : "border-neutral-200 hover:border-neutral-400")}
    >
      <figcaption className="flex items-center justify-between px-3 pt-2 text-xs">
        <span className="font-semibold text-neutral-900">NAV, indexed to 100</span>
        {legend && (
          <span className="flex items-center gap-3 text-[10px] text-neutral-500">
            {series.map((s) => (
              <span key={s.name} className="inline-flex items-center gap-1">
                <svg className="h-2 w-3" aria-hidden>
                  <rect width="12" height="8" className={s.c.fill} />
                </svg>
                {s.name}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`${type} chart of NAV`}>
        {gridlines &&
          [100, 105, 110].map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="stroke-neutral-200" strokeWidth={1} />
              <text x={pad.l - 6} y={y(v) + 3} textAnchor="end" className="fill-neutral-400 text-[10px]">
                {v}
              </text>
            </g>
          ))}
        {NAV_SERIES.months.map((m, i) => (
          <text key={m} x={x(i)} y={H - 8} textAnchor="middle" className="fill-neutral-400 text-[10px]">
            {m}
          </text>
        ))}
        {series.map((s, si) => {
          if (type === "column")
            return s.data.map((v, i) => <rect key={`${s.name}${i}`} x={x(i) - (band * 0.35) + si * barW} y={y(v)} width={barW - 1} height={y(min) - y(v)} className={s.c.fill} />);
          const pts = s.data.map((v, i) => `${x(i)},${y(v)}`).join(" ");
          return (
            <g key={s.name}>
              {type === "area" && <polygon points={`${x(0)},${y(min)} ${pts} ${x(11)},${y(min)}`} className={s.c.fill} fillOpacity={0.15} />}
              <polyline points={pts} fill="none" className={s.c.stroke} strokeWidth={si === 0 ? 2 : 1.5} strokeDasharray={si === 1 ? "4 3" : undefined} />
            </g>
          );
        })}
      </svg>
      {/* Resize handles — the Excel cue that an object, not a cell, is selected. */}
      {selected &&
        ["-top-1 -left-1", "-top-1 -right-1", "-bottom-1 -left-1", "-bottom-1 -right-1"].map((p) => <span key={p} className={cx("absolute h-2 w-2 border border-sky-600 bg-white", p)} />)}
    </figure>
  );
}
