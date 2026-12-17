/* Keel Next — what to do next.
 *
 * One ordered list of steps. The first is offered at the foot of every screen;
 * the rest are behind "Up next". The order follows what the person is doing:
 * the rows they ticked, the record they have open, the change they have just
 * made, an answer that has just come in. Only then does it fall back to the
 * most pressing finding.
 *
 * A step posts by itself only when the person ticked or changed those rows a
 * moment ago. Every other step opens the evidence first. */

import type { AssistHost, AssistNote } from "../../keel/assist";
import { listOf, type Finding, type Memory } from "./findings";

export type Done = { kind: "post" | "delete" | "correct" | "create" | "ask" | "fine"; tas: number[] };
export type Step = { id: string; title: string; why: string; button: string; /** The row whose evidence the step opens. */ ta?: number; run: (h: AssistHost) => void };

export type Forecast = { steps: Step[]; waiting: number };

export function forecast(host: AssistHost, found: Map<number, AssistNote>, m: Memory, last: Done | null, skipped: string[]): Forecast {
  const all = listOf(found);
  const open = all.filter((f) => !f.waiting);
  const steps: Step[] = [];
  const review = (f: Finding, why = f.cell): Step => ({ id: f.id, title: f.title, why, button: "Review", ta: f.tas[0], run: (h) => h.show(f.tas[0]) });
  const add = (s: Step) => steps.some((x) => x.id === s.id) || steps.push(s);
  const of = (ta: number) => open.find((f) => f.tas.includes(ta));

  /* Rows ticked in the grid. */
  const unposted = host.selection.filter((r) => r.status === "Not Posted");
  if (unposted.length) {
    const ready = unposted.filter((r) => found.get(r.ta)?.tone === "ready");
    const held = unposted.length - ready.length;
    if (ready.length) add({ id: "ticked", title: `Post the ${ready.length} ticked row${ready.length > 1 ? "s" : ""} that ${ready.length > 1 ? "are" : "is"} ready`, why: held ? `${held} more need${held > 1 ? "" : "s"} a look first` : "Every one has been checked", button: `Post ${ready.length}`, run: (h) => h.post(ready) });
  }

  /* The record being edited. */
  const ta = host.focused?.kind === "ta" ? host.focused.ta : undefined;
  const here = ta === undefined ? undefined : of(ta);
  if (here && ta !== undefined && host.editing.includes(ta))
    add({ id: here.id, title: here.fill ? "Check the new amounts, then save" : `Save your changes to ${ta}`, why: "It then needs posting again", button: "Save", run: () => document.getElementById(`save-${ta}`)?.click() });

  /* Finish what was just started. */
  if (last && (last.kind === "correct" || last.kind === "create"))
    last.tas.forEach((ta) => {
      const f = of(ta);
      const row = host.rows.find((r) => r.ta === ta);
      if (!f || !row || row.status !== "Not Posted") return;
      if (f.tone !== "ready") return add(review(f));
      add({ id: f.id, title: `Post ${ta}`, why: last.kind === "correct" ? "You corrected it, and it now checks out" : "You entered it, and it checks out", button: "Post", run: (h) => h.post([row]) });
    });

  /* The record being read. */
  if (here) add(review(here));

  /* An answer that has come in since. */
  open.forEach((f) => {
    const reply = f.tas.map((ta) => m.replies[ta]).find(Boolean);
    if (reply) add(review(f, `${reply.who} has answered`));
  });

  /* More of the same kind, then everything else. */
  const same = last && open.filter((f) => f.act.kind === last.kind && f.tone === "ready");
  same?.forEach((f) => add(review(f, "Same kind of step as the last one")));
  open.forEach((f) => add(review(f)));

  /* What the panel shows already has its own buttons. */
  const showing = host.openRow === null ? undefined : (found.get(host.openRow) as Finding | undefined)?.id;
  const rest = steps.filter((s) => s.id !== showing);
  return { steps: [...rest.filter((s) => !skipped.includes(s.id)), ...rest.filter((s) => skipped.includes(s.id))], waiting: all.length - open.length };
}
