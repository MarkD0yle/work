/* Keel — Quick Find (⌘K / Ctrl K).
 * Replaces the ribbon's Quick Find dialog with one search box for
 * securities, grids and screens, used from the keyboard. */

import clsx from "clsx";
import { Briefcase, FileSearch, History, ScanSearch, Search, Table2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { FAVOURITES, GRID_GROUPS, TRANSACTIONS } from "./data";
import { PORTFOLIOS } from "./lookupData";
import type { ViewKind } from "./types";
import { Kbd } from "./ui";

type Result = { id: string; label: string; detail: string; icon: typeof Table2; run: () => void };

export function QuickFind({
  scope = "all",
  onClose,
  onOpen,
  onOpenGrid,
  onOpenPortfolio,
}: {
  /** "portfolio" lists only portfolios: the ribbon's View Portfolio. */
  scope?: "all" | "portfolio";
  onClose: () => void;
  onOpenPortfolio: (code: string) => void;
  onOpen: (kind: ViewKind, secId: string) => void;
  onOpenGrid: (name: string) => void;
}) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  const results = useMemo<Result[]>(() => {
    const s = q.trim().toLowerCase();
    const secs = [...new Map(TRANSACTIONS.map((t) => [t.secId, t])).values()];
    const out: Result[] = [];
    for (const p of PORTFOLIOS) {
      if (s ? !`${p.code} ${p.name}`.toLowerCase().includes(s) : scope === "all") continue; // unscoped, portfolios show once you type
      out.push({ id: `p-${p.code}`, label: p.code, detail: `Portfolio · ${p.name}`, icon: Briefcase, run: () => onOpenPortfolio(p.code) });
    }
    if (scope === "portfolio") return out;
    for (const t of secs) {
      if (s && !`${t.secId} ${t.issuer}`.toLowerCase().includes(s)) continue;
      out.push(
        { id: `d-${t.secId}`, label: t.secId, detail: `Detail analysis · ${t.issuer}`, icon: ScanSearch, run: () => onOpen("detail", t.secId) },
        { id: `h-${t.secId}`, label: t.secId, detail: `Transaction history · ${t.issuer}`, icon: History, run: () => onOpen("history", t.secId) },
        { id: `s-${t.secId}`, label: t.secId, detail: `Security master · ${t.issuer}`, icon: FileSearch, run: () => onOpen("smf", t.secId) },
      );
    }
    const grids = [...new Set([...FAVOURITES, ...GRID_GROUPS.flatMap((g) => g.items)])];
    for (const g of grids) {
      if (s && !g.toLowerCase().includes(s)) continue;
      out.push({ id: `g-${g}`, label: g, detail: "Grid", icon: Table2, run: () => onOpenGrid(g) });
    }
    return out.slice(0, s ? 40 : 12);
  }, [q, scope, onOpen, onOpenGrid, onOpenPortfolio]);

  const go = (r?: Result) => {
    if (!r) return;
    r.run();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-neutral-950/20 pt-[12vh]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-label={scope === "portfolio" ? "View portfolio" : "Quick find"}
        className="w-[600px] max-w-[92vw] border border-neutral-200 bg-white shadow-2xl shadow-black/20"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex h-12 items-center gap-3 border-b border-neutral-200 px-4">
          <Search size={16} className="text-neutral-400" />
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setI(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setI((x) => Math.min(results.length - 1, x + 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setI((x) => Math.max(0, x - 1));
              }
              if (e.key === "Enter") go(results[i]);
            }}
            placeholder={scope === "portfolio" ? "Find a portfolio by abbreviation or name" : "Find a security, issuer, portfolio or grid"}
            className="h-full flex-1 bg-transparent text-[14px] outline-none placeholder:text-neutral-400"
          />
          <Kbd>Esc</Kbd>
        </div>
        <ul role="listbox" className="max-h-[50vh] overflow-y-auto py-1">
          {results.map((r, k) => {
            const Icon = r.icon;
            return (
              <li key={r.id} role="option" aria-selected={k === i}>
                <button
                  type="button"
                  onMouseEnter={() => setI(k)}
                  onClick={() => go(r)}
                  className={clsx("flex h-9 w-full items-center gap-3 px-4 text-left text-[13px]", k === i && "bg-neutral-100")}
                >
                  <Icon size={15} className="text-neutral-400" />
                  <span className="font-medium text-neutral-900">{r.label}</span>
                  <span className="truncate text-neutral-500">{r.detail}</span>
                  {k === i && <span className="ml-auto text-[11px] text-neutral-400">Enter to open</span>}
                </button>
              </li>
            );
          })}
          {results.length === 0 && <li className="px-4 py-8 text-center text-[13px] text-neutral-500">Nothing matches “{q}”.</li>}
        </ul>
      </div>
    </div>
  );
}
