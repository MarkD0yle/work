/* Keel — the close line.
 *
 * One bar per transaction: colour is its status, height is its size. It turns
 * the question the grid exists to answer ("how far is today's close?") into
 * something you can read before reading a single row, and each bar is also a
 * control: click it to tick that transaction.
 *
 * Reference: the summary strip above Mercury's and Origin's transaction tables,
 * with the totals replaced by the work itself. */

import clsx from "clsx";
import { useMemo } from "react";
import type { Transaction } from "./types";

const H = 30;

export function Skyline({
  rows,
  picked,
  onPick,
  height = H,
  wide,
  className,
}: {
  rows: Transaction[];
  /** Ticked transactions, by number. */
  picked?: Record<string, boolean>;
  onPick?: (row: Transaction) => void;
  height?: number;
  /** Let the bars share the full width, rather than stay slim. */
  wide?: boolean;
  className?: string;
}) {
  /* Sizes span seven orders of magnitude, so height follows the logarithm. */
  const scale = useMemo(() => {
    const logs = rows.map((r) => Math.log10(Math.max(1, Math.abs(r.principal))));
    const lo = Math.min(...logs, 2);
    const hi = Math.max(...logs, lo + 1);
    return (r: Transaction) => 0.22 + 0.78 * ((Math.log10(Math.max(1, Math.abs(r.principal))) - lo) / (hi - lo));
  }, [rows]);

  const slot = clsx("flex min-w-[3px] flex-1 items-end", !wide && "max-w-[9px]");
  return (
    <div role="group" aria-label="Transactions, one bar each" style={{ height }} className={clsx("flex min-w-0 items-end gap-[2px]", className)}>
      {rows.map((r) => {
        const on = picked?.[String(r.ta)];
        const label = `${r.ta} · ${r.type} · ${r.status} · ${r.principal.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
        const bar = (
          <span
            // Remounts when the status changes, which replays the settle animation.
            key={r.status}
            style={{ height: Math.max(3, Math.round(scale(r) * height)) }}
            className={clsx(
              "k-tick block w-full",
              r.status === "Posted" && "bg-keel",
              r.status === "Not Posted" && "bg-amber-500",
              r.status === "Deleted" && "bg-neutral-300",
              on && "outline-1 outline-offset-1 outline-neutral-900",
            )}
          />
        );
        return onPick ? (
          <button
            key={r.ta}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={!!on}
            onClick={() => onPick(r)}
            style={{ height }}
            className={clsx(slot, "outline-none hover:bg-neutral-200/70 focus-visible:bg-neutral-200")}
          >
            {bar}
          </button>
        ) : (
          <span key={r.ta} title={label} style={{ height }} className={slot}>
            {bar}
          </span>
        );
      })}
    </div>
  );
}
