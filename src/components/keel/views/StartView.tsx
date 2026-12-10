/* Keel — new tab page. An empty workspace offers the next useful step: find something, reopen a
 * favourite, or clear the items waiting on you. */

import { ArrowRight, ScanSearch, Search, Star, Table2 } from "lucide-react";
import { FAVOURITES, TRANSACTIONS } from "../data";
import type { ViewKind } from "../types";
import { Kbd } from "../ui";

export function StartView({
  onQuickFind,
  onOpenGrid,
  onOpen,
}: {
  onQuickFind: () => void;
  onOpenGrid: (name: string) => void;
  onOpen: (kind: ViewKind, secId: string) => void;
}) {
  const waiting = TRANSACTIONS.filter((t) => t.status === "Not Posted").length;
  const recent = ["NGT-2027", "HMT-0431", "HMT-REPO2", "CLD-EQ"]; // sample securities
  return (
    <div className="h-full overflow-y-auto bg-white">
      <div className="mx-auto max-w-[760px] px-6 pt-[10vh] pb-10">
        <button
          type="button"
          onClick={onQuickFind}
          className="flex h-12 w-full items-center gap-3 border border-neutral-300 bg-white px-4 text-left text-[14px] text-neutral-400 shadow-sm hover:border-neutral-400"
        >
          <Search size={17} />
          <span className="flex-1">Find a security, issuer or grid</span>
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </button>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <section>
            <h3 className="mb-2 text-[12px] font-medium text-neutral-500">Favourite grids</h3>
            <ul className="border border-neutral-200 bg-white">
              {FAVOURITES.map((f) => (
                <li key={f} className="border-b border-neutral-100 last:border-0">
                  <button type="button" onClick={() => onOpenGrid(f)} className="flex h-10 w-full items-center gap-3 px-3 text-left text-[13px] hover:bg-neutral-50">
                    <Star size={14} className="text-amber-500" />
                    <span className="flex-1">{f}</span>
                    <Table2 size={14} className="text-neutral-300" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="mb-2 text-[12px] font-medium text-neutral-500">Recent securities</h3>
            <ul className="border border-neutral-200 bg-white">
              {recent.map((s) => (
                <li key={s} className="border-b border-neutral-100 last:border-0">
                  <button type="button" onClick={() => onOpen("detail", s)} className="flex h-10 w-full items-center gap-3 px-3 text-left text-[13px] hover:bg-neutral-50">
                    <ScanSearch size={14} className="text-neutral-400" />
                    <span className="font-mono text-[12px]">{s}</span>
                    <span className="flex-1 truncate text-neutral-500">{TRANSACTIONS.find((t) => t.secId === s)?.issuer}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <button
          type="button"
          onClick={() => onOpenGrid("Trade blotter")}
          className="mt-6 flex w-full items-center gap-3 border border-amber-200 bg-amber-50 px-4 py-3 text-left hover:bg-amber-100/70"
        >
          <span className="h-2 w-2 bg-amber-500" />
          <span className="flex-1 text-[13px] text-amber-950">
            <b className="font-semibold">{waiting} transactions</b> in the trade blotter are waiting to post
          </span>
          <ArrowRight size={15} className="text-amber-700" />
        </button>
      </div>
    </div>
  );
}
