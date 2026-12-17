/* Keel Next — what Keel has to say about each row.
 *
 * Worked out from the rows as they are now, so a note changes or goes away when
 * a row is posted, corrected, deleted or added. The evidence for five of them
 * (documents, broker tickets, the custodian) is sample text from ../cases. */

import type { AssistNote, AssistTone, Fill } from "../../keel/assist";
import type { Note, Transaction } from "../../keel/types";
import { caseFor, TERMS, type CaseId } from "../cases";
import { inLedger, isTrade, kindOf, money, orphanRepo, phrase, priceOf, custodian, whole } from "../ledger";

export type Check = { source: string; found: string };
export type Finding = AssistNote & {
  id: string;
  /** Rows with one cause are one finding. */
  tas: number[];
  title: string;
  why: string;
  checks: Check[];
  /** What would make this wrong. */
  doubt?: string;
  act: { kind: "post" | "delete" | "correct" | "ask"; label: string };
  alt?: { kind: "fine" | "post"; label: string };
  ask?: { to: string; text: string };
  fill?: Fill;
  /** Asked, and no answer yet. */
  waiting?: boolean;
  amount: number;
};

export type Reply = { who: string; says: string; right: boolean; fill?: Fill; act?: "delete" };
/** What people have said and decided so far. */
export type Memory = { asked: number[]; replies: Record<number, Reply | undefined>; fine: number[]; corrected: number[] };
export const EMPTY: Memory = { asked: [], replies: {}, fine: [], corrected: [] };

export const TONE_LABEL: Record<AssistTone, string> = { fix: "Looks wrong", ask: "Needs an answer", ready: "Ready to post" };
export const TONE_RANK: Record<AssistTone, number> = { fix: 0, ask: 1, ready: 2 };

/* ── Checks ───────────────────────────────────────────────────────── */

const live = (rows: Transaction[]) => rows.filter((r) => r.status !== "Deleted");
const middle = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) / 2)];
/** Earlier priced trades in the same security, oldest first. One that is itself
 *  far from the rest is left out, so a wrong price is not used to judge others. */
export function pricedBefore(t: Pick<Transaction, "ta" | "secId">, rows: Transaction[]): Transaction[] {
  const all = live(rows).filter((o) => o.ta < t.ta && o.secId === t.secId && isTrade(o) && o.settleCash > 0 && o.units > 0).sort((a, b) => a.ta - b.ta);
  const usual = middle(all.map((o) => priceOf(o)!));
  return all.filter((o) => priceOf(o)! > usual / 2 && priceOf(o)! < usual * 2);
}

export const twinIn = (t: Transaction, rows: Transaction[]) =>
  live(rows).find(
    (o) => o.ta < t.ta && o.type === t.type && o.secId === t.secId && o.portfolio === t.portfolio && o.tradeDate === t.tradeDate && o.units === t.units && o.settleCash === t.settleCash,
  );

/** A price that only makes sense with the decimal point moved. */
function slipped(t: Transaction, rows: Transaction[]) {
  const last = pricedBefore(t, rows).at(-1);
  const [now, then] = [priceOf(t), last ? priceOf(last) : null];
  if (!isTrade(t) || !last || !now || !then || (now > then / 2 && now < then * 2)) return null;
  const times = [10, 100, 1000, 0.1, 0.01, 0.001].find((n) => Math.abs((now * n) / then - 1) < 0.2);
  return { last, now, then, times };
}

/** How far a price is outside every earlier one, in percent. */
function outside(t: Transaction, rows: Transaction[]) {
  const now = isTrade(t) ? priceOf(t) : null;
  const before = pricedBefore(t, rows).map((o) => priceOf(o)!);
  if (!now || !before.length) return null;
  const [low, high] = [Math.min(...before), Math.max(...before)];
  const gap = now < low ? (low - now) / low : now > high ? (now - high) / high : 0;
  return gap > 0.05 ? { now, pct: (gap * 100).toFixed(1), under: now < low, near: now < low ? low : high } : null;
}

const sum = (rows: Transaction[]) => rows.reduce((a, r) => a + r.principal, 0);
const cash = (n: number) => Math.round(n * 100) / 100;

/* ── Findings ─────────────────────────────────────────────────────── */

/** Decisions whose rows belong together, with the evidence written for them. */
const GROUPS: { id: CaseId; tas: number[]; tone: AssistTone; cell: string; title: string }[] = [
  { id: "orrin", tas: [92250, 92251], tone: "ready", cell: "Matches the partnership statement", title: "Post the Orrin contribution and distribution" },
  { id: "transfers", tas: [83731, 83825], tone: "ready", cell: "Units are there to move", title: "Post the two Brannock transfers" },
  { id: "notice", tas: [99323], tone: "ask", cell: "On hold, but the notice has arrived", title: "Lift the hold and post the conversion" },
];

function one(t: Transaction, rows: Transaction[], notes: Note[], m: Memory): Omit<Finding, "tas" | "amount" | "id"> | null {
  const posted = t.status === "Posted";
  const reply = m.replies[t.ta];
  const bank: Check = { source: "Custodian", found: inLedger(t.ta) ? custodian(t).text : "Nothing reported yet. This was entered today." };
  const waiting = m.asked.includes(t.ta) && !reply;
  const anyway = posted ? ({ kind: "fine", label: "It is fine" } as const) : ({ kind: "post", label: "Post anyway" } as const);

  /* A person has said it is fine, knowing what Keel and anyone asked had said. */
  if (m.fine.includes(t.ta) && posted) return null;

  /* Someone has answered, so the answer decides. */
  if (reply && !reply.right) {
    const said: Check = { source: reply.who, found: `“${reply.says}”` };
    if (reply.act === "delete")
      return { tone: "fix", cell: `${reply.who}: should not be here`, title: `Delete ${phrase(t)}`, why: `${reply.who} has answered, and it should not be in the ledger.`, checks: [said, bank], act: { kind: "delete", label: `Delete ${t.ta}` }, alt: anyway };
    return { tone: "fix", cell: `${reply.who}: amount is wrong`, title: `Correct ${phrase(t)}`, why: `${reply.who} has answered with the right amount. Keel has filled it in for you to check.`, checks: [said, bank], act: { kind: "correct", label: "Fill in and check" }, alt: anyway, fill: reply.fill };
  }

  const twin = !posted && twinIn(t, rows);
  if (twin) {
    const c = t.ta === 83588 ? caseFor("twin", TERMS) : null;
    return {
      tone: "fix", cell: `Same as ${twin.ta}`, title: `Delete ${t.ta}, a copy of ${twin.ta}`,
      why: c?.why ?? `Both are ${phrase(t)} for ${t.portfolio} on ${t.tradeDate}, at the same cash.`,
      checks: c?.checks ?? [{ source: "Ledger", found: `${twin.ta} has the same type, security, portfolio, date, units and cash.` }, bank],
      doubt: c?.doubt ?? "Two orders that really were the same size and price. The broker would have sent two tickets.",
      act: { kind: "delete", label: `Delete ${t.ta}` }, alt: { kind: "post", label: "Keep both" },
    };
  }

  if (orphanRepo(t.ta)) {
    const c = caseFor("repo", TERMS);
    return {
      tone: "fix", cell: "Nothing left for it to close", title: `Ask the repo desk about ${t.ta}`, why: c.why, checks: c.checks, doubt: "A second borrow that the desk agreed but never sent to Keel.", waiting,
      act: { kind: "ask", label: "Ask the repo desk" }, alt: anyway,
      ask: { to: "Repo desk", text: `${t.ta} closes a ${whole(t.principal)} borrow on ${t.secId}, but 86861 had already closed the only one. Was there a second borrow, or should this be deleted?` },
    };
  }

  const slip = slipped(t, rows);
  if (slip?.times) {
    const places = ["one place", "two places", "three places"][Math.round(Math.abs(Math.log10(slip.times))) - 1];
    const right = cash(t.settleCash * slip.times);
    const at = money(slip.now * slip.times);
    return {
      tone: "fix", cell: `Price ${money(slip.now)}, last was ${money(slip.then)}`, title: `Correct ${phrase(t)}`,
      why: `The price is ${money(slip.now)}. The last trade, ${slip.last.ta}, was at ${money(slip.then)}. Move the decimal point ${places} and it is ${at}, so it looks like a typing slip.`,
      checks: [{ source: "Ledger", found: `${pricedBefore(t, rows).length} earlier ${t.secId} trades, at ${pricedBefore(t, rows).map((o) => money(priceOf(o)!)).join(", ")}.` }, bank],
      doubt: "A price that really did fall that far in a few days.",
      act: { kind: "correct", label: "Fill in and check" }, alt: anyway,
      fill: { values: { settleCash: right, principal: right }, source: `decimal point moved: ${at} a unit, beside ${money(slip.then)} last time` },
    };
  }

  if (isTrade(t) && !t.settleCash) {
    const last = pricedBefore(t, rows).at(-1);
    return {
      tone: "ask", cell: "No price", title: `Ask why ${t.ta} has no price`, waiting,
      why: `${t.units.toLocaleString("en-US")} units came in for nothing.${last ? ` The last trade was at ${money(priceOf(last)!)}, so this would normally cost about ${whole(priceOf(last)! * t.units)}.` : ""} Keel has not filled that in, because free shares would look the same.`,
      checks: [...(last ? [{ source: "Ledger", found: `${last.ta}, on ${last.tradeDate}, was at ${money(priceOf(last)!)}.` }] : []), bank],
      act: { kind: "ask", label: "Ask the order desk" }, alt: anyway,
      ask: { to: "Order desk", text: `${t.ta} is a purchase of ${t.units.toLocaleString("en-US")} ${t.secId} on ${t.tradeDate} with no price. Is zero right, or is the price missing?` },
    };
  }

  const next = Math.max(...live(rows).filter((o) => o.ta !== t.ta).map((o) => o.principal));
  if (t.principal > next * 10)
    return {
      tone: "fix", cell: `${Math.round(t.principal / next)}× the next largest`, title: `Ask the order desk about ${t.ta}`, waiting,
      why: `${phrase(t).replace(/^t/, "T")} is booked at ${whole(t.principal)}. The next largest row in the ledger is ${whole(next)}. It may have been entered in the wrong scale.`,
      checks: [{ source: "Ledger", found: `${Math.round((t.principal / sum(live(rows))) * 100)}% of everything in the ledger is in this one row.` }, bank],
      doubt: "A position that really is this large.",
      act: { kind: "ask", label: "Ask the order desk" }, alt: anyway,
      ask: { to: "Order desk", text: `${t.ta} is booked at ${money(t.principal)} for ${t.units} ${t.secId}. That is far larger than anything else today. Please check the amount against your ticket.` },
    };

  const off = !posted && !reply && outside(t, rows);
  if (off)
    return {
      tone: "ask", cell: `Price ${off.pct}% ${off.under ? "under" : "over"} earlier trades`, title: `Confirm the price on ${t.ta}`, waiting,
      why: `It is priced at ${money(off.now)}. The nearest earlier price is ${money(off.near)}.`,
      checks: [{ source: "Ledger", found: `Earlier ${t.secId} trades were at ${pricedBefore(t, rows).map((o) => money(priceOf(o)!)).join(", ")}.` }, bank],
      doubt: "The market moved. The custodian can confirm the price it saw.",
      act: { kind: "ask", label: "Ask the custodian" }, alt: anyway,
      ask: { to: "Calloway Custody", text: `Please confirm the price on ${t.ta}, ${phrase(t)}: we have ${money(off.now)}, settling ${t.settleDate}.` },
    };

  if (posted) return null;

  const hold = !m.fine.includes(t.ta) && notes.find((n) => /\b(do not post|held until|hold until)\b/i.test(n.body));
  if (hold)
    return {
      tone: "ask", cell: "A note says to hold it", title: `Decide on the hold on ${t.ta}`, why: `${hold.author} wrote: “${hold.body}”`, checks: [bank],
      act: { kind: "post", label: "Lift the hold and post" },
    };

  const before = pricedBefore(t, rows).map((o) => priceOf(o)!);
  return {
    tone: "ready",
    cell: reply ? `${reply.who} confirmed it` : m.corrected.includes(t.ta) ? "Corrected, ready to post" : "Checked, nothing odd",
    title: `Post ${phrase(t)}`,
    why: reply ? `${reply.who} has confirmed it, so nothing is left to check.` : "Keel found no copy, the price is in line, and no note asks to hold it.",
    checks: [
      ...(reply ? [{ source: reply.who, found: `“${reply.says}”` }] : []),
      ...(before.length && priceOf(t) ? [{ source: "Ledger", found: `Priced at ${money(priceOf(t)!)}. Earlier trades were at ${before.map((p) => money(p)).join(", ")}.` }] : []),
      bank,
    ],
    act: { kind: "post", label: `Post ${t.ta}` },
  };
}

export function findingsFor(rows: Transaction[], notes: Record<number, Note[]>, m: Memory): Map<number, Finding> {
  const out = new Map<number, Finding>();
  const put = (f: Finding) => f.tas.forEach((ta) => out.set(ta, f));
  GROUPS.forEach((g) => {
    const mine = rows.filter((r) => g.tas.includes(r.ta) && r.status === "Not Posted");
    if (!mine.length) return;
    const c = caseFor(g.id, TERMS);
    const tas = mine.map((r) => r.ta).sort((a, b) => a - b);
    put({
      ...g, tas, amount: sum(mine), why: c.why, doubt: c.doubt,
      checks: c.checks.filter((x) => x.source !== "Mandate"),
      act: { kind: "post", label: g.tone === "ask" ? "Lift the hold and post" : tas.length > 1 ? `Post both` : `Post ${tas[0]}` },
    });
  });
  live(rows).forEach((t) => {
    if (out.has(t.ta)) return;
    const f = one(t, rows, notes[t.ta] ?? [], m);
    if (f) put({ ...f, id: String(t.ta), tas: [t.ta], amount: t.principal });
  });
  return out;
}

/** Every finding once, the most pressing first. */
export const listOf = (found: Map<number, AssistNote>): Finding[] =>
  [...new Set((found as Map<number, Finding>).values())].sort((a, b) => TONE_RANK[a.tone] - TONE_RANK[b.tone] || b.amount - a.amount);

/** What is checked on a row with nothing to report. */
export const clearChecks = (t: Transaction, rows: Transaction[]): Check[] => {
  const before = pricedBefore(t, rows).map((o) => priceOf(o)!);
  return [
    { source: "Ledger", found: `No unposted copy of it.${before.length && priceOf(t) ? ` Priced at ${money(priceOf(t)!)}, beside ${before.map((p) => money(p)).join(", ")} earlier.` : ""}` },
    { source: "Custodian", found: inLedger(t.ta) ? custodian(t).text : "Nothing reported yet." },
    ...(kindOf(t) === "repo" ? [{ source: "Repo book", found: "It matches an open balance." }] : []),
  ];
};

/** What the people asked say back. Invented for the demo. */
export function replyFor(t: Transaction, to: string): Reply {
  if (orphanRepo(t.ta)) return { who: to, right: false, act: "delete", says: "There was no second borrow. Please delete it." };
  if (t.ta === 83846) return { who: to, right: true, says: "These are bonus shares. There was nothing to pay, so zero is right." };
  if (t.ta === 87089) {
    const values = { settleCash: cash(t.settleCash / 1000), principal: cash(t.principal / 1000) };
    return { who: to, right: false, says: `It was entered in thousands by mistake. We paid ${money(values.settleCash)}.`, fill: { values, source: `${to}: entered in thousands by mistake` } };
  }
  return { who: to, right: true, says: "Confirmed. Our record shows the same price and amount." };
}
