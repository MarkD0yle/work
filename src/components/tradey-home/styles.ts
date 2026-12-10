/* Shared surface styles for TradeY Home.
 *
 * The modern feel comes from soft elevation rather than hairline boxes:
 * a white surface, a faint ring instead of a grey border, a whisper of
 * shadow, and a small lift on hover. Corners stay square (zero-radius rule);
 * only pills and dots are round, because they are shapes, not containers. */

export const card = "bg-white ring-1 ring-neutral-900/5 shadow-sm shadow-neutral-900/[0.03]";

/** Add to anything clickable that sits on a card surface. */
export const lift =
  "transition duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lg hover:shadow-neutral-900/[0.06] hover:ring-neutral-900/10 motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export const sectionTitle = "text-sm font-semibold tracking-tight text-neutral-900";

export const countPill = "rounded-full bg-neutral-900/5 px-1.5 py-px text-[11px] font-medium text-neutral-500 tabular-nums";

export const softButton =
  "inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-900/5 hover:text-neutral-900";
