import { needsAttention, type Thread } from "../reports-inbox/model";

/* Helpers that read the Reports inbox threads for the home page. */

export const isFileLoad = (t: Thread) => t.kind === "processing" || t.kind === "posttrade";

export const newestFirst = (a: Thread, b: Thread) => (b.runs[0]?.at ?? "").localeCompare(a.runs[0]?.at ?? "");

export function inboxCounts(threads: Thread[]) {
  return {
    attention: threads.filter(needsAttention).length,
    /** Every ingestion job and post-trade upload. */
    files: threads.filter(isFileLoad).length,
    unread: threads.filter((t) => t.unread).length,
    /** Trades in the latest exception runs that nobody has reviewed. */
    unreviewed: threads.filter((t) => t.kind === "exception").reduce((n, t) => n + (t.runs[0]?.unreviewed ?? 0), 0),
    failed: threads.filter((t) => t.runs[0]?.status === "failed").length,
  };
}
