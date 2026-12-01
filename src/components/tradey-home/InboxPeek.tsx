import { useState, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { cx, focus, tone as TONE } from "../patterns/tokens";
import { KIND_LABEL, needsAttention, outcome, shortWhen, type Thread } from "../reports-inbox/model";
import { inboxCounts, isFileLoad, newestFirst } from "./inbox";
import { card, countPill, sectionTitle, softButton } from "./styles";

/* InboxPeek — the top of the Reports inbox, on the home page.
 *
 * The inbox already tracks every report run and file load as a mail-style
 * thread, with read state and "needs attention" rules. Home doesn't keep a
 * second list of its own; it shows the newest few threads from the inbox,
 * using the inbox's rules, and every row opens the inbox on that thread.
 *
 *   Needs you   failed or waiting runs, unreviewed exceptions, undistributed packs
 *   File loads  ingestion jobs and post-trade uploads
 *   Unread      anything new since you last looked
 */

type View = "attention" | "files" | "unread";

const PEEK = 5;

export function InboxPeek({
  threads,
  onOpen,
  onOpenInbox,
  notes,
}: {
  threads: Thread[];
  onOpen: (t: Thread) => void;
  onOpenInbox: (tab?: string) => void;
  notes?: ReactNode;
}) {
  const counts = inboxCounts(threads);
  const [view, setView] = useState<View>(counts.attention > 0 ? "attention" : "unread");

  const list = threads
    .filter((t) => (view === "attention" ? needsAttention(t) : view === "files" ? isFileLoad(t) : t.unread))
    .sort(newestFirst);
  const shown = list.slice(0, PEEK);

  const views: { id: View; label: string; n: number }[] = [
    { id: "attention", label: "Needs you", n: counts.attention },
    { id: "files", label: "File loads", n: counts.files },
    { id: "unread", label: "Unread", n: counts.unread },
  ];

  return (
    <section aria-labelledby="inbox-peek" className="min-w-0">
      <div className="mb-3 flex min-h-7 items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 id="inbox-peek" className={sectionTitle}>
            Reports inbox
          </h2>
          <span className={countPill}>{counts.unread} unread</span>
          {notes}
        </div>
        <button
          type="button"
          onClick={() => onOpenInbox(view === "files" ? "processing" : undefined)}
          className={cx(softButton, focus)}
        >
          Open inbox
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className={card}>
        <div className="flex items-center justify-between gap-3 border-b border-neutral-900/5 px-3 py-2.5">
        <div role="tablist" aria-label="Inbox view" className="inline-flex bg-neutral-900/[0.04] p-0.5">
          {views.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={view === v.id}
              onClick={() => setView(v.id)}
              className={cx(
                "px-3 py-1 text-[11px] font-medium transition",
                view === v.id ? "bg-white text-neutral-900 shadow-sm shadow-neutral-900/10" : "text-neutral-500 hover:text-neutral-900",
                focus,
              )}
            >
              {v.label}
              <span className={cx("ml-1.5 tabular-nums", view === v.id ? "text-neutral-500" : "text-neutral-400")}>{v.n}</span>
            </button>
          ))}
        </div>
        <span className="hidden text-[11px] text-neutral-400 sm:inline">Newest first</span>
        </div>

        {shown.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-neutral-500">
            {view === "attention" ? "Nothing needs you. Every run is fine and every exception reviewed." : view === "unread" ? "You're up to date." : "No file loads yet."}
          </p>
        ) : (
          <ul className="divide-y divide-neutral-900/5">
            {shown.map((t) => {
              const run = t.runs[0];
              const o = run ? outcome(t, run) : { label: "No runs", tone: "neutral" as const };
              return (
                <li key={t.id}>
                  <button type="button" onClick={() => onOpen(t)} className={cx("flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors hover:bg-neutral-900/[0.025]", focus)}>
                    <span aria-hidden className={cx("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", t.unread ? "bg-blue-600" : "bg-transparent")} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className={cx("truncate text-[13px] text-neutral-900", t.unread ? "font-semibold" : "font-medium")}>{t.name}</span>
                        <span className="shrink-0 text-[10px] text-neutral-400 uppercase">{KIND_LABEL[t.kind]}</span>
                      </span>
                      <span className="block truncate text-[11px] text-neutral-500">{run?.summary}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-0.5">
                      <span className="text-[11px] text-neutral-500 tabular-nums">{run ? shortWhen(run.at) : ""}</span>
                      <span className={cx("rounded-full border px-2 py-px text-[10px] font-medium", TONE[o.tone].soft)}>{o.label}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {list.length > PEEK && (
          <button
            type="button"
            onClick={() => onOpenInbox(view === "files" ? "processing" : undefined)}
            className={cx("w-full border-t border-neutral-900/5 py-2.5 text-[11px] font-medium text-neutral-500 transition-colors hover:bg-neutral-900/[0.025] hover:text-neutral-900", focus)}
          >
            {list.length - PEEK} more in the inbox
          </button>
        )}
      </div>
    </section>
  );
}
