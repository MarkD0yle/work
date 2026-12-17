/* Keel Next — the note on a row, opened beside the grid.
 *
 * It sits where Notes does. It says what Keel found, what it checked and what
 * would make it wrong, and holds one suggested action. After it, the panel moves
 * to the next finding, so a person can work down the list without the mouse. */

import { useEffect, useRef, useState } from "react";
import { compact } from "../../keel/tokens";
import { useAssist } from "../../keel/assist";
import type { Transaction } from "../../keel/types";
import { Button, Kbd, Num, SideFrame, StatusChip } from "../../keel/ui";
import { inputCls } from "../../keel/tokens";
import { money } from "../ledger";
import { clearChecks, TONE_LABEL, type Check, type Finding } from "./findings";
import { ToneMark } from "./GridParts";
import { useMind } from "./memory";
import { forecast } from "./predict";

export function FindingPanel({ row }: { row: Transaction }) {
  const { host, found } = useAssist()!;
  const mind = useMind();
  const f = found.get(row.ta) as Finding | undefined;
  const id = f?.id ?? String(row.ta);
  const box = useRef<HTMLElement>(null);
  const [text, setText] = useState(f?.ask?.text ?? "");
  const [lastId, setLastId] = useState(id);
  if (lastId !== id) {
    setLastId(id);
    setText(f?.ask?.text ?? "");
  }
  /* The panel takes the focus, so its keys work. No button does: Enter alone never changes the books. */
  useEffect(() => box.current?.focus({ preventScroll: true }), [id]);

  const rows = host.rows.filter((r) => (f?.tas ?? [row.ta]).includes(r.ta));
  /** The next finding to read once this one is dealt with. */
  const advance = () => {
    const next = forecast(host, found, mind.memory, mind.last, mind.skipped).steps.find((s) => s.ta !== undefined);
    host.setOpenRow(next?.ta ?? null);
  };

  const act = () => {
    if (!f || f.waiting) return;
    switch (f.act.kind) {
      case "post":
        host.post(rows);
        return advance();
      case "delete":
        host.remove(rows);
        return advance();
      case "ask":
        if (!text.trim()) return;
        mind.ask(row, f.ask!.to, text.trim(), host);
        return advance();
      case "correct":
        return host.correct(row.ta);
    }
  };
  const other = () => {
    if (f?.alt?.kind === "post") host.post(rows);
    else {
      mind.fine(rows.map((r) => r.ta));
      host.notify(`${row.ta} left as it is`, () => mind.unfine(rows.map((r) => r.ta)));
    }
    advance();
  };

  return (
    <aside
      ref={box}
      tabIndex={-1}
      aria-label={`What Keel found on transaction ${row.ta}`}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          host.setOpenRow(null);
        }
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) act();
      }}
      className="absolute inset-y-0 right-0 z-[45] flex w-[380px] max-w-full flex-col border-l border-neutral-200 bg-white shadow-xl shadow-black/10 outline-none @4xl:static @4xl:shrink-0 @4xl:shadow-none"
    >
      <SideFrame
        onClose={() => host.setOpenRow(null)}
        header={
          <div className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2.5 text-[13px]">
            {f ? <ToneMark tone={f.tone} waiting={f.waiting} /> : null}
            <span className="font-medium text-neutral-900">{f ? (f.waiting ? "Waiting for an answer" : TONE_LABEL[f.tone]) : "Nothing odd"}</span>
          </div>
        }
        footer={
          <div className="flex w-full flex-wrap items-center gap-2">
            {f && !f.waiting && (
              <Button variant="primary" onClick={act} title={`${f.act.label} (⌘ Enter)`}>
                {f.act.label}
              </Button>
            )}
            {f?.alt && <Button onClick={other}>{f.alt.label}</Button>}
            <Button variant="ghost" className="ml-auto" onClick={() => host.openTa(row.ta)}>
              Open record
            </Button>
          </div>
        }
      >
        <div className="h-full overflow-y-auto px-4 py-4 text-[13px] leading-relaxed text-neutral-700">
          <h3 className="text-[15px] leading-snug font-semibold text-neutral-950">{f?.title ?? `Transaction ${row.ta}`}</h3>
          <p className="mt-1.5">{f?.why ?? "Keel checked this row and has nothing to raise."}</p>

          <ul className="mt-4 border-y border-neutral-200">
            {rows.map((r) => (
              <li key={r.ta} className="flex items-center gap-2 border-b border-neutral-100 py-2 last:border-b-0">
                <StatusChip status={r.status} iconOnly />
                <span className="font-mono text-[12px] text-neutral-500">{r.ta}</span>
                <span className="min-w-0 flex-1 truncate text-neutral-900">{r.type}</span>
                <span className="font-mono text-[12px] text-neutral-600">{r.secId}</span>
                <span className="shrink-0 text-right text-[12px]" title={money(r.principal)}><Num v={r.principal} dp={0} /></span>
              </li>
            ))}
          </ul>

          {f?.fill && (
            <Block title="Suggested correction">
              <table className="w-full text-[12.5px]">
                <thead>
                  <tr className="text-left text-neutral-500">
                    <th className="pb-1 font-normal">Field</th>
                    <th className="pb-1 text-right font-normal">Now</th>
                    <th className="pb-1 text-right font-normal">Suggested</th>
                  </tr>
                </thead>
                <tbody>
                  {(["units", "principal", "settleCash"] as const).map((k) =>
                    f.fill!.values[k] === undefined ? null : (
                      <tr key={k} className="border-t border-neutral-100">
                        <td className="py-1.5">{{ units: "Units", principal: "Principal", settleCash: "Settlement cash" }[k]}</td>
                        <td className="py-1.5 text-right text-neutral-500"><Num v={row[k]} /></td>
                        <td className="py-1.5 text-right font-medium text-neutral-950"><Num v={f.fill!.values[k]!} /></td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </Block>
          )}

          <Checks list={f?.checks ?? clearChecks(row, host.rows)} />

          {f?.doubt && !f.waiting && (
            <Block title="What would make this wrong">
              <p>{f.doubt}</p>
            </Block>
          )}

          {f?.ask && f.act.kind === "ask" && (
            <Block title={f.waiting ? `Sent to ${f.ask.to}` : `Message to ${f.ask.to}`}>
              {f.waiting ? (
                <p>Keel will bring this row back when they answer. A copy is in the row's notes.</p>
              ) : (
                <>
                  <textarea aria-label={`Message to ${f.ask.to}`} rows={5} value={text} onChange={(e) => setText(e.target.value)} className={`${inputCls} h-auto resize-none py-1.5 leading-relaxed`} />
                  <p className="mt-1 text-[12px] text-neutral-500">Drafted by Keel. Edit it before you send. In this demo nothing leaves the page, and the answer is a sample.</p>
                </>
              )}
            </Block>
          )}

          {f && !f.waiting && (
            <p className="mt-5 flex items-center gap-1.5 text-[12px] text-neutral-500">
              <Kbd>⌘</Kbd> <Kbd>↵</Kbd> {f.act.label.toLowerCase()}
              {rows.length > 1 && <span className="ml-auto">{compact(f.amount)} in {rows.length} rows</span>}
            </p>
          )}
        </div>
      </SideFrame>
    </aside>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <h4 className="mb-1.5 text-[12.5px] font-semibold text-neutral-900">{title}</h4>
      {children}
    </section>
  );
}

function Checks({ list }: { list: Check[] }) {
  return (
    <Block title="What Keel checked">
      <dl className="space-y-2">
        {list.map((c, i) => (
          <div key={i}>
            <dt className="text-[12px] text-neutral-500">{c.source}</dt>
            <dd className="text-neutral-800">{c.found}</dd>
          </div>
        ))}
      </dl>
    </Block>
  );
}
