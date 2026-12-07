/* Workbook model — the document the ribbon acts on.
 *
 * Everything the ribbon can change lives in one Doc object, so undo and redo
 * are a stack of Docs. Selection lives outside the Doc: selecting is not an
 * edit and should not fill the undo stack.
 */

export type ColKey = "instrument" | "ccy" | "qty" | "price" | "mv" | "weight" | "status" | "owner";
export type NumFmt = "number" | "currency" | "percent";
export type Status = "Pending" | "Approved" | "Flagged" | "Break";

export type Column = { key: ColKey; letter: string; label: string; numeric?: boolean; width: string };

export const COLUMNS: Column[] = [
  { key: "instrument", letter: "A", label: "Instrument", width: "w-56" },
  { key: "ccy", letter: "B", label: "Ccy", width: "w-14" },
  { key: "qty", letter: "C", label: "Quantity", numeric: true, width: "w-28" },
  { key: "price", letter: "D", label: "Price", numeric: true, width: "w-24" },
  { key: "mv", letter: "E", label: "Market value", numeric: true, width: "w-36" },
  { key: "weight", letter: "F", label: "Weight", numeric: true, width: "w-20" },
  { key: "status", letter: "G", label: "Status", width: "w-28" },
  { key: "owner", letter: "H", label: "Owner", width: "w-32" },
];

export type Row = { id: string; instrument: string; ccy: string; qty: number; price: number; status: Status; owner: string };

export type CellFmt = {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  align?: "left" | "center" | "right";
  wrap?: boolean;
  highlight?: "yellow" | "green" | "red";
};

export type ChartType = "line" | "column" | "area";
export type Palette = "mono" | "ocean" | "ember";

export type Doc = {
  rows: Row[];
  cellFmt: Record<string, CellFmt>;
  colFmt: Partial<Record<ColKey, NumFmt>>;
  decimals: Partial<Record<ColKey, number>>;
  hidden: ColKey[];
  frozen: boolean;
  sort: { col: ColKey; dir: "asc" | "desc" } | null;
  filter: boolean;
  chart: { type: ChartType; legend: boolean; gridlines: boolean; benchmark: boolean; palette: Palette };
  view: { gridlines: boolean; headers: boolean; zoom: "90" | "100" | "115" };
};

export type Selection =
  | { kind: "none" }
  | { kind: "cell"; rowId: string; col: ColKey }
  | { kind: "column"; col: ColKey }
  | { kind: "rows"; rowIds: string[] }
  | { kind: "chart" };

export const DEFAULT_FMT: Partial<Record<ColKey, NumFmt>> = { qty: "number", price: "number", mv: "currency", weight: "percent" };
export const DEFAULT_DECIMALS: Partial<Record<ColKey, number>> = { qty: 0, price: 2, mv: 0, weight: 1 };

export const INITIAL_DOC: Doc = {
  rows: [
    { id: "r1", instrument: "UK Treasury 4.25% 2034", ccy: "GBP", qty: 1_250_000, price: 98.42, status: "Approved", owner: "A. Okafor" },
    { id: "r2", instrument: "Apple Inc.", ccy: "USD", qty: 18_400, price: 231.55, status: "Pending", owner: "" },
    { id: "r3", instrument: "ASML Holding", ccy: "EUR", qty: 3_150, price: 702.1, status: "Break", owner: "J. Lindqvist" },
    { id: "r4", instrument: "Toyota Motor", ccy: "JPY", qty: 96_000, price: 2_843, status: "Pending", owner: "" },
    { id: "r5", instrument: "US Treasury 4.0% 2030", ccy: "USD", qty: 2_000_000, price: 99.18, status: "Approved", owner: "R. Patel" },
    { id: "r6", instrument: "Nestlé SA", ccy: "CHF", qty: 12_700, price: 86.32, status: "Flagged", owner: "M. Doyle" },
    { id: "r7", instrument: "iShares Core MSCI EM", ccy: "USD", qty: 41_000, price: 56.07, status: "Pending", owner: "" },
    { id: "r8", instrument: "HSBC Holdings", ccy: "GBP", qty: 88_500, price: 9.71, status: "Approved", owner: "A. Okafor" },
    { id: "r9", instrument: "Bund 2.5% 2035", ccy: "EUR", qty: 900_000, price: 96.54, status: "Pending", owner: "" },
    { id: "r10", instrument: "Samsung Electronics", ccy: "KRW", qty: 7_200, price: 61_300, status: "Pending", owner: "R. Patel" },
  ],
  cellFmt: {},
  colFmt: {},
  decimals: {},
  hidden: [],
  frozen: true,
  sort: null,
  filter: false,
  chart: { type: "line", legend: true, gridlines: true, benchmark: true, palette: "mono" },
  view: { gridlines: true, headers: true, zoom: "100" },
};

/* Rough USD rates so weights add up across currencies. Mock data only. */
const USD: Record<string, number> = { USD: 1, GBP: 1.27, EUR: 1.08, JPY: 0.0066, CHF: 1.12, KRW: 0.00072 };

export function marketValue(r: Row) {
  return r.qty * r.price * (isBond(r) ? 0.01 : 1);
}
function isBond(r: Row) {
  return /%/.test(r.instrument);
}
export function marketValueUsd(r: Row) {
  return marketValue(r) * (USD[r.ccy] ?? 1);
}

export function rawValue(doc: Doc, r: Row, col: ColKey): string | number {
  switch (col) {
    case "mv":
      return marketValue(r);
    case "weight": {
      const total = doc.rows.reduce((s, x) => s + marketValueUsd(x), 0);
      return total ? marketValueUsd(r) / total : 0;
    }
    default:
      return r[col];
  }
}

export function formatValue(doc: Doc, r: Row, col: ColKey): string {
  const v = rawValue(doc, r, col);
  if (typeof v !== "number") return v;
  const fmt = doc.colFmt[col] ?? DEFAULT_FMT[col] ?? "number";
  const d = doc.decimals[col] ?? DEFAULT_DECIMALS[col] ?? 0;
  if (fmt === "percent") {
    // Weight is already a fraction; other columns are shown as their value in percent.
    const n = col === "weight" ? v : v / 100;
    return new Intl.NumberFormat("en-GB", { style: "percent", minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
  }
  if (fmt === "currency")
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: r.ccy, currencyDisplay: "narrowSymbol", minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
  return new Intl.NumberFormat("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
}

export function sortedRows(doc: Doc): Row[] {
  if (!doc.sort) return doc.rows;
  const { col, dir } = doc.sort;
  const sign = dir === "asc" ? 1 : -1;
  return [...doc.rows].sort((a, b) => {
    const va = col === "mv" || col === "weight" ? marketValueUsd(a) : rawValue(doc, a, col);
    const vb = col === "mv" || col === "weight" ? marketValueUsd(b) : rawValue(doc, b, col);
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * sign;
    return String(va).localeCompare(String(vb)) * sign;
  });
}

/* Twelve month-ends of NAV, indexed to 100. */
export const NAV_SERIES = {
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  portfolio: [100, 101.8, 100.9, 103.2, 104.6, 103.9, 106.1, 107.4, 106.2, 108.9, 110.3, 111.6],
  benchmark: [100, 101.1, 100.4, 101.9, 102.8, 102.5, 104.0, 104.6, 104.1, 105.8, 106.7, 107.5],
};

export function cellRef(doc: Doc, sel: Selection): string {
  const rows = sortedRows(doc);
  const letter = (col: ColKey) => COLUMNS.find((c) => c.key === col)!.letter;
  const num = (id: string) => rows.findIndex((r) => r.id === id) + 1;
  switch (sel.kind) {
    case "cell":
      return `${letter(sel.col)}${num(sel.rowId)}`;
    case "column":
      return `${letter(sel.col)}:${letter(sel.col)}`;
    case "rows": {
      const ns = sel.rowIds.map(num).sort((a, b) => a - b);
      return ns.length === 1 ? `${ns[0]}:${ns[0]}` : `${ns.length} rows`;
    }
    case "chart":
      return "Chart 1";
    default:
      return "";
  }
}
