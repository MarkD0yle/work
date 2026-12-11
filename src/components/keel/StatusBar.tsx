/* Keel — status bar: one 24px row along the bottom of the work panel.
 *
 * Left: how many rows the grid in focus shows, and a warning when it has hit
 * its row limit. Right: the time, the ledger and the build. */

import { TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";

/** What a grid reports about its rows. */
export type GridCount = { shown: number; total: number; selected: number; capped: boolean };

const fmt = (n: number) => n.toLocaleString("en-US");
const clock = () => new Date().toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function StatusBar({ count }: { count?: GridCount }) {
  const [now, setNow] = useState(clock);
  useEffect(() => {
    const t = setInterval(() => setNow(clock()), 30_000);
    return () => clearInterval(t);
  }, []);
  return (
    <footer aria-label="Status" className="flex h-6 shrink-0 items-center gap-4 overflow-hidden border-t border-neutral-200 bg-neutral-50 px-3 text-[11.5px] whitespace-nowrap text-neutral-500">
      {count && (
        <span className="tabular-nums">
          <span className="font-medium text-neutral-800">{fmt(count.shown)}</span> / {fmt(count.total)} rows
        </span>
      )}
      {count && count.selected > 0 && <span className="tabular-nums">{fmt(count.selected)} selected</span>}
      {count?.capped && (
        <span className="flex min-w-0 items-center gap-1 text-amber-700">
          <TriangleAlert size={12} className="shrink-0" />
          <span className="truncate">Row limit reached. Filter or search to narrow the list.</span>
        </span>
      )}
      <span className="ml-auto tabular-nums">{now}</span>
      <span>Demo ledger</span>
      <span>Keel prototype</span>
    </footer>
  );
}
