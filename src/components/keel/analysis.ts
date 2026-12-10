/* Keel — Detail Analysis figures (sample data). Units tie to the security's
 * transaction history; cost and yield are made up but stable per security. */

import { historyFor } from "./data";

export const BASES = ["Stat", "GAAP", "Tax", "Fourth", "Management"] as const;
export type Basis = (typeof BASES)[number];
export type ValueRow = { metric: string; kind?: "impairment" | "unrealized" | "yield" } & Record<Basis, number>;

export function valuesFor(secId: string): { units: number; rows: ValueRow[] } {
  const units = historyFor(secId).reduce((a, r) => a + r.units, 0);
  const seed = secId === "NGT-2027" ? 0 : [...secId].reduce((a, c) => a + c.charCodeAt(0), 0);
  const cost = Math.round(units * (seed ? 0.86 + (seed % 11) / 100 : 0.92));
  const bookYield = seed ? 3 + (seed % 16) / 8 : 4.125;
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
      { metric: "Book yield", kind: "yield", ...all(bookYield) },
      { metric: "Capital basis", ...all(0), Tax: units },
    ],
  };
}
