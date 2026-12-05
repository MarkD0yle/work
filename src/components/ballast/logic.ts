import { agreementById } from "./data";
import type { Allocation, Asset, AssetClass, Call } from "./types";

/* ---------- Formatting ---------- */

const MINUS = "−";

/** 24500000 → "24.5m", 2050000 → "2.05m", 120000 → "120k". */
export function money(n: number): string {
  const sign = n < 0 ? MINUS : "";
  const a = Math.abs(n);
  if (a >= 10_000_000) return `${sign}${(a / 1e6).toFixed(1)}m`;
  if (a >= 1_000_000) return `${sign}${(a / 1e6).toFixed(2)}m`;
  if (a >= 1_000) return `${sign}${Math.round(a / 1e3)}k`;
  return `${sign}${Math.round(a)}`;
}

/** Full figure for tooltips and review screens. */
export function moneyFull(n: number): string {
  const s = Math.round(Math.abs(n)).toLocaleString("en-GB");
  return `${n < 0 ? MINUS : ""}USD ${s}`;
}

export function pct(f: number, dp = 1): string {
  return `${(f * 100).toFixed(dp)}%`;
}

export function time(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** 40 → "40 min", 70 → "1 h 10 min". */
export function duration(min: number): string {
  const a = Math.abs(min);
  if (a < 60) return `${a} min`;
  const h = Math.floor(a / 60);
  const m = a % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export const CLASS_LABEL: Record<AssetClass, string> = {
  cash: "Cash",
  govt: "Government",
  supra: "Supra / agency",
  corp: "Corporate",
  equity: "Equity",
};

/* ---------- Money maths ---------- */

/** Value after haircut: what the counterparty credits us with. */
export function postHaircut(mv: number, asset: Asset): number {
  return mv * (1 - asset.haircut);
}

/** Daily funding cost of pledging `mv` of this asset. ACT/360. */
export function dailyCost(mv: number, asset: Asset): number {
  return (mv * asset.costBp) / 10_000 / 360;
}

export function coveredBy(allocs: Allocation[], assets: Asset[]): number {
  return allocs.reduce((s, a) => {
    const asset = assets.find((x) => x.id === a.assetId);
    return asset ? s + postHaircut(a.mv, asset) : s;
  }, 0);
}

export function costOf(allocs: Allocation[], assets: Asset[]): number {
  return allocs.reduce((s, a) => {
    const asset = assets.find((x) => x.id === a.assetId);
    return asset ? s + dailyCost(a.mv, asset) : s;
  }, 0);
}

/* ---------- Call rules ---------- */

export function agreementOf(call: Call) {
  return agreementById[call.agreementId];
}

/** Difference we would argue about: their number minus ours. */
export function difference(call: Call): number {
  return call.called - call.ours;
}

/** Within tolerance if the gap is no bigger than the MTA or 2% of the call. */
export function tolerance(call: Call): number {
  return Math.max(agreementOf(call).mta, call.called * 0.02);
}

export function withinTolerance(call: Call): boolean {
  return Math.abs(difference(call)) <= tolerance(call);
}

/** What is still to be covered: agreed amount less collateral already sent. */
export function shortfall(call: Call, assets: Asset[]): number {
  const need = (call.agreed ?? 0) - coveredBy(call.allocations, assets);
  return Math.max(0, Math.round(need));
}

export function minutesLeft(call: Call, clock: number): number {
  return agreementOf(call).cutoff - clock;
}

/** True while the call still needs us to do something before cut-off. */
export function needsAction(call: Call): boolean {
  return call.direction === "pay" && (call.status === "new" || call.status === "agreed");
}

export type Urgency = "missed" | "soon" | "later" | "none";

export function urgency(call: Call, clock: number): Urgency {
  if (!needsAction(call)) return "none";
  const left = minutesLeft(call, clock);
  if (left < 0) return "missed";
  if (left <= 60) return "soon";
  return "later";
}

export type StatusView = { label: string; tone: "neutral" | "positive" | "negative" | "warning" | "info" | "critical" };

export function statusView(call: Call, clock: number): StatusView {
  const u = urgency(call, clock);
  if (u === "missed") return { label: "Cut-off missed", tone: "critical" };
  switch (call.status) {
    case "new":
      return { label: "To review", tone: u === "soon" ? "warning" : "neutral" };
    case "agreed":
      return { label: "To allocate", tone: u === "soon" ? "warning" : "info" };
    case "instructed":
      return { label: "Instructed", tone: "info" };
    case "settled":
      return { label: "Settled", tone: "positive" };
    case "awaiting":
      return { label: "Awaiting", tone: "neutral" };
  }
}

/* ---------- Optimiser ---------- */

export type Mode = "cost" | "cash";

/** Funding cost per unit of credit received, in bp. */
export function effectiveBp(a: Asset): number {
  return a.costBp / (1 - a.haircut);
}

export type Proposal = {
  lines: Allocation[];
  covered: number;
  cost: number;
  /** What the same requirement would cost in cash, for comparison. */
  cashCost: number;
};

/**
 * Cheapest-to-deliver, one call at a time.
 *
 * Rank eligible inventory by what one dollar of *credit* costs: funding
 * cost grossed up for the haircut, costBp / (1 − haircut). Take the
 * cheapest first until the need is covered. With linear costs and no
 * concentration limits this greedy fill is optimal for one call. Across
 * several calls at once it is not, so the README says so.
 */
export function propose(
  need: number,
  eligible: AssetClass[],
  assets: Asset[],
  mode: Mode,
  excluded: Set<string> = new Set(),
): Proposal {
  const pool = assets
    .filter((a) => eligible.includes(a.cls) && a.available > 0 && !excluded.has(a.id))
    .filter((a) => (mode === "cash" ? a.cls === "cash" : true))
    .sort((a, b) => effectiveBp(a) - effectiveBp(b));

  const lines: Allocation[] = [];
  let left = need;
  for (const a of pool) {
    if (left <= 0) break;
    const gross = Math.ceil(left / (1 - a.haircut) / 1000) * 1000;
    const mv = Math.min(a.available, gross);
    if (mv <= 0) continue;
    lines.push({ assetId: a.id, mv });
    left -= postHaircut(mv, a);
  }
  const cash = assets.find((a) => a.cls === "cash");
  return {
    lines,
    covered: coveredBy(lines, assets),
    cost: costOf(lines, assets),
    cashCost: cash ? dailyCost(need, cash) : 0,
  };
}
