/* Keel — Today. The page a new tab opens on.
 *
 * It answers the three questions a fund accountant starts the day with, in
 * order: how far is the close, what is waiting on me, and where was I. The
 * headline is the status itself, written as a sentence, and the one primary
 * action clears it.
 *
 * References (Mobbin): Mercury's summary strip above its transactions, Monarch's
 * figure tiles, and Fey's quiet lists on a dark surface. */

import clsx from "clsx";
import { ArrowUpRight, CircleCheck, ScanSearch, Search, Star, Table2 } from "lucide-react";
import { useMemo } from "react";
import { Skyline } from "../CloseLine";
import { FAVOURITES } from "../data";
import { closeState, compact } from "../tokens";
import type { Transaction, ViewKind } from "../types";
import { Button, Kbd, Num, StatusChip } from "../ui";

const WORDS = ["Nothing", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

export function StartView({
  rows,
  onPost,
  onQuickFind,
  onOpenGrid,
  onOpen,
}: {
  rows: Transaction[];
  onPost: (rows: Transaction[]) => void;
  onQuickFind: () => void;
  onOpenGrid: (name: string) => void;
  onOpen: (kind: ViewKind, secId: string) => void;
}) {
  const close = useMemo(() => closeState(rows), [rows]);
  const n = close.waiting.length;

  /* Waiting items by portfolio, largest first. */
  const byPortfolio = useMemo(() => {
    const m = new Map<string, { count: number; value: number }>();
    close.waiting.forEach((r) => {
      const e = m.get(r.portfolio) ?? { count: 0, value: 0 };
      m.set(r.portfolio, { count: e.count + 1, value: e.value + r.principal });
    });
    return [...m].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.value - a.value);
  }, [close.waiting]);
  const maxValue = Math.max(1, ...byPortfolio.map((p) => p.value));

  /* Activity by asset class: how many transactions, and how many still wait. */
  const byClass = useMemo(() => {
    const m = new Map<string, { count: number; waiting: number }>();
    rows.forEach((r) => {
      if (r.status === "Deleted") return;
      const e = m.get(r.assetClass) ?? { count: 0, waiting: 0 };
      m.set(r.assetClass, { count: e.count + 1, waiting: e.waiting + (r.status === "Not Posted" ? 1 : 0) });
    });
    return [...m].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.count - a.count);
  }, [rows]);
  const maxCount = Math.max(1, ...byClass.map((c) => c.count));

  const recent = ["NGT-2027", "HMT-0431", "HMT-REPO2", "CLD-EQ"]; // sample securities

  return (
    <div className="@container h-full overflow-y-auto bg-white">
      <div className="mx-auto max-w-[1120px] px-8 pt-10 pb-14">
        {/* Headline: the state of the close, as a sentence. */}
        <header className="k-rise flex flex-wrap items-end gap-x-10 gap-y-6">
          <div className="min-w-0 flex-1 basis-[420px]">
            <p className="k-eyebrow">Thursday 10 December 2026 · Demo ledger</p>
            <h1 className="mt-3 font-display text-[44px] leading-[1.02] tracking-[-0.01em] text-neutral-950 @3xl:text-[56px]">
              {close.done ? (
                <>
                  The books are <em className="text-keel">closed.</em>
                </>
              ) : (
                <>
                  {WORDS[n] ?? n} to post
                  <br />
                  before the books <em className="text-amber-600">close.</em>
                </>
              )}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2 pb-1.5">
            {n > 0 && (
              <Button variant="primary" className="h-10 px-4" icon={<CircleCheck size={15} />} onClick={() => onPost(close.waiting)}>
                Post all {n}
              </Button>
            )}
            <Button className="h-10 px-4" onClick={() => onOpenGrid(n ? "Unposted items" : "Trade blotter")}>
              {n ? "Review first" : "Open the blotter"}
            </Button>
          </div>
        </header>

        {/* The close line: every transaction, by status and size. */}
        <section style={{ animationDelay: "60ms" }} className="k-rise mt-9 border border-neutral-200">
          <div className="relative overflow-hidden px-5 pt-5">
            <Skyline rows={rows} height={72} wide />
            {close.done && <span className="k-sweep pointer-events-none absolute inset-0 bg-linear-to-r from-transparent via-keel/25 to-transparent" />}
          </div>
          <div className="flex flex-wrap items-stretch border-t border-neutral-300">
            <Tile label="Posted" value={<>{close.posted}<span className="text-[13px] text-neutral-500"> / {close.total}</span></>} sub={`${close.total ? Math.round((close.posted / close.total) * 100) : 0}% of today's close`} />
            <Tile label="Waiting value" tone={n ? "warn" : undefined} value={compact(close.waitingValue)} sub={n ? `across ${byPortfolio.length} portfolio${byPortfolio.length > 1 ? "s" : ""}` : "nothing outstanding"} />
            <Tile label="Cut-off" value="17:00" sub="New York, today" />
            <p className="flex min-w-[220px] flex-1 items-center gap-4 border-l border-neutral-200 px-5 py-3 text-[11.5px] text-neutral-500">
              <Key className="bg-keel" label="Posted" />
              <Key className="bg-amber-500" label="Waiting" />
              <span className="hidden @4xl:inline">One bar per transaction. Height is its size.</span>
            </p>
          </div>
        </section>

        <button
          type="button"
          onClick={onQuickFind}
          style={{ animationDelay: "100ms" }}
          className="k-rise mt-4 flex h-11 w-full items-center gap-3 border border-neutral-200 bg-neutral-50 px-4 text-left text-[13px] text-neutral-500 hover:border-neutral-300 hover:bg-white"
        >
          <Search size={15} />
          <span className="flex-1">Find a security, issuer or grid</span>
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </button>

        <div style={{ animationDelay: "140ms" }} className="k-rise mt-9 grid gap-x-10 gap-y-9 @3xl:grid-cols-[1.35fr_1fr]">
          {/* Waiting on you */}
          <section>
            <SectionHead title="Waiting on you" action={n ? { label: "Open the list", onClick: () => onOpenGrid("Unposted items") } : undefined} />
            {n === 0 ? (
              <p className="border-t border-neutral-200 py-6 text-[13px] text-neutral-500">Every transaction is posted. Nothing needs you until the next trade arrives.</p>
            ) : (
              <ul className="border-t border-neutral-200">
                {close.waiting.map((r) => (
                  <li key={r.ta} className="group flex h-11 items-center gap-3 border-b border-neutral-100 text-[13px] hover:bg-neutral-50">
                    <StatusChip status="Not Posted" iconOnly />
                    <span className="k-num w-12 shrink-0 text-[12px] text-neutral-500">{r.ta}</span>
                    <span className="min-w-0 flex-1 truncate text-neutral-900">{r.type}</span>
                    <button type="button" onClick={() => onOpen("detail", r.secId)} className="hidden shrink-0 font-mono text-[12px] text-neutral-600 underline decoration-neutral-300 underline-offset-2 hover:text-keel hover:decoration-keel @xl:inline">
                      {r.secId}
                    </button>
                    <Num v={r.principal} className="w-32 shrink-0 text-right text-[12px] group-focus-within:hidden group-hover:hidden" />
                    <span className="hidden w-32 shrink-0 justify-end group-focus-within:flex group-hover:flex">
                      <Button size="sm" variant="primary" icon={<CircleCheck size={13} />} onClick={() => onPost([r])}>
                        Post
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {byPortfolio.length > 0 && (
              <>
                <SectionHead className="mt-9" title="By portfolio" />
                <ul className="space-y-2.5 border-t border-neutral-200 pt-3">
                  {byPortfolio.map((p) => (
                    <li key={p.name} className="grid grid-cols-[92px_1fr_auto] items-center gap-3 text-[12px]">
                      <span className="font-mono text-neutral-800">{p.name}</span>
                      <span className="flex h-2 bg-neutral-100">
                        <span style={{ width: `${Math.max(2, (p.value / maxValue) * 100)}%` }} className="bg-amber-500" />
                      </span>
                      <span className="k-num text-neutral-600">
                        {compact(p.value)} <span className="text-neutral-400">· {p.count}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <div className="space-y-9">
            <section>
              <SectionHead title="Pick up where you left off" />
              <ul className="border-t border-neutral-200">
                {recent.map((s) => (
                  <Row key={s} icon={<ScanSearch size={14} />} onClick={() => onOpen("detail", s)}>
                    <span className="font-mono text-[12px] text-neutral-900">{s}</span>
                    <span className="min-w-0 flex-1 truncate text-neutral-500">{rows.find((t) => t.secId === s)?.issuer}</span>
                  </Row>
                ))}
                {FAVOURITES.map((f) => (
                  <Row key={f} icon={<Star size={14} className="text-amber-500" />} onClick={() => onOpenGrid(f)}>
                    <span className="flex-1 text-neutral-900">{f}</span>
                    <Table2 size={13} className="text-neutral-400" />
                  </Row>
                ))}
              </ul>
            </section>

            <section>
              <SectionHead title="Activity by asset class" />
              <ul className="space-y-2.5 border-t border-neutral-200 pt-3">
                {byClass.map((c) => (
                  <li key={c.name} className="grid grid-cols-[104px_1fr_28px] items-center gap-3 text-[12px]">
                    <span className="truncate text-neutral-700">{c.name}</span>
                    <span className="flex h-2 bg-neutral-100">
                      <span style={{ width: `${((c.count - c.waiting) / maxCount) * 100}%` }} className="bg-keel" />
                      <span style={{ width: `${(c.waiting / maxCount) * 100}%` }} className="bg-amber-500" />
                    </span>
                    <span className="k-num text-right text-neutral-600">{c.count}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

function Tile({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub: string; tone?: "warn" }) {
  return (
    <div className="min-w-[150px] border-l border-neutral-200 px-5 py-3 first:border-l-0">
      <p className="k-eyebrow">{label}</p>
      <p className={clsx("k-num mt-1.5 text-[22px] leading-none font-medium", tone === "warn" ? "text-amber-700" : "text-neutral-950")}>{value}</p>
      <p className="mt-1.5 text-[11.5px] text-neutral-500">{sub}</p>
    </div>
  );
}

function Key({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      <span className={clsx("h-2.5 w-1.5", className)} />
      {label}
    </span>
  );
}

function SectionHead({ title, action, className }: { title: string; action?: { label: string; onClick: () => void }; className?: string }) {
  return (
    <div className={clsx("mb-2 flex items-baseline justify-between", className)}>
      <h2 className="k-eyebrow">{title}</h2>
      {action && (
        <button type="button" onClick={action.onClick} className="flex items-center gap-1 text-[12px] font-medium text-keel hover:underline">
          {action.label} <ArrowUpRight size={12} />
        </button>
      )}
    </div>
  );
}

function Row({ icon, onClick, children }: { icon: React.ReactNode; onClick: () => void; children: React.ReactNode }) {
  return (
    <li className="border-b border-neutral-100">
      <button type="button" onClick={onClick} className="flex h-10 w-full items-center gap-3 text-left text-[13px] hover:bg-neutral-50">
        <span className="text-neutral-400">{icon}</span>
        {children}
      </button>
    </li>
  );
}
