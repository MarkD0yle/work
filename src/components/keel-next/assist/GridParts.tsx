/* Keel Next — what Keel adds to a grid: a note on each row it has something to
 * say about, and a strip that counts them and filters to them. The grid keeps
 * its own filters, columns and actions. */

import clsx from "clsx";
import { CircleAlert, CircleCheck, CircleHelp, Clock } from "lucide-react";
import { useAssist, type AssistTone } from "../../keel/assist";
import type { Transaction } from "../../keel/types";
import { Button } from "../../keel/ui";
import { type Finding } from "./findings";

const MARK = {
  fix: { icon: CircleAlert, tone: "text-rose-600" },
  ask: { icon: CircleHelp, tone: "text-amber-600" },
  ready: { icon: CircleCheck, tone: "text-keel" },
} as const;

export function ToneMark({ tone, waiting, size = 14 }: { tone: AssistTone; waiting?: boolean; size?: number }) {
  const Icon = waiting ? Clock : MARK[tone].icon;
  return <Icon size={size} aria-hidden className={clsx("shrink-0", waiting ? "text-neutral-500" : MARK[tone].tone)} />;
}

export function Cell({ ta }: { ta: number }) {
  const a = useAssist()!;
  const f = a.found.get(ta) as Finding | undefined;
  if (!f) return null;
  return (
    <button
      type="button"
      title={f.title}
      onClick={(e) => {
        e.stopPropagation();
        a.host.setOpenRow(a.host.openRow === ta ? null : ta);
      }}
      className="-ml-1 flex h-6 max-w-full min-w-0 items-center gap-1.5 px-1 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-keel"
    >
      <ToneMark tone={f.tone} waiting={f.waiting} size={13} />
      <span className="truncate">{f.waiting ? `Waiting for ${f.ask?.to ?? "an answer"}` : f.cell}</span>
    </button>
  );
}

const TONES: AssistTone[] = ["fix", "ask", "ready"];
const COUNTED: Record<AssistTone, [one: string, many: string]> = { fix: ["looks wrong", "look wrong"], ask: ["needs an answer", "need an answer"], ready: ["ready to post", "ready to post"] };

export function Strip({ rows, tone, onTone, onTick }: { rows: Transaction[]; tone: AssistTone | null; onTone: (t: AssistTone | null) => void; onTick: (tas: number[]) => void }) {
  const { found } = useAssist()!;
  const of = (t: AssistTone) => rows.filter((r) => found.get(r.ta)?.tone === t);
  const ready = of("ready");
  const checked = rows.filter((r) => r.status !== "Deleted").length;
  const none = TONES.every((t) => !of(t).length);
  return (
    <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1 border-b border-neutral-200 bg-neutral-50 px-4 py-1.5 text-[13px] text-neutral-700">
      <span className="mr-1.5">{none ? `Keel checked ${checked} rows. Nothing needs you.` : `Keel checked ${checked} rows:`}</span>
      {TONES.map((t) => {
        const n = of(t).length;
        if (!n && tone !== t) return null;
        return (
          <button
            key={t}
            type="button"
            aria-pressed={tone === t}
            onClick={() => onTone(tone === t ? null : t)}
            className={clsx(
              "flex h-7 items-center gap-1.5 border px-2 text-[12.5px] font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-keel",
              tone === t ? "border-neutral-400 bg-white text-neutral-950" : "border-neutral-200 bg-white text-neutral-800 hover:border-neutral-300",
            )}
          >
            <ToneMark tone={t} size={13} />
            <span className="tabular-nums">{n}</span> {COUNTED[t][n === 1 ? 0 : 1]}
          </button>
        );
      })}
      {tone && (
        <Button size="sm" variant="ghost" onClick={() => onTone(null)}>
          Show all rows
        </Button>
      )}
      {tone === "ready" && ready.length > 0 && (
        <Button size="sm" className="ml-auto" onClick={() => onTick(ready.map((r) => r.ta))}>
          Tick all {ready.length}
        </Button>
      )}
    </div>
  );
}
