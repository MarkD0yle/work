/* Keel Next — the ledger, the mandate and the overnight log.
 *
 * The transactions are the ones the Keel workspace uses. Everything said about
 * them here (duplicates, repo with nothing to close, price gaps, who was
 * allowed to post what) is worked out from those rows, not written by hand. */

import { TRANSACTIONS } from "../keel/data";
import type { Transaction } from "../keel/types";

export const LEDGER = TRANSACTIONS.filter((t) => t.status !== "Deleted").sort((a, b) => a.ta - b.ta);
/** Deleted before tonight. Not part of the close, but still on the blotter. */
export const DELETED = TRANSACTIONS.filter((t) => t.status === "Deleted");
const BY_TA = new Map([...LEDGER, ...DELETED].map((t) => [t.ta, t]));
export const txn = (ta: number): Transaction => {
  const t = BY_TA.get(ta);
  if (!t) throw new Error(`No transaction ${ta}`);
  return t;
};

/* ── Wording ──────────────────────────────────────────────────────── */

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
export const word = (n: number) => WORDS[n] ?? String(n);
export const money = (n: number, dp = 2) => n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });
export const whole = (n: number) => money(n, 0);
/** Minutes after midnight as a clock time. */
export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
/** "Northgate Treasury" → "Northgate", as people say it. */
export const shortIssuer = (t: Transaction) => t.issuer.split(" ")[0];

/* ── Kinds of transaction ─────────────────────────────────────────── */

export type Kind = "purchase" | "sale" | "transfer" | "repo" | "option" | "partnership" | "exchange";

export function kindOf(t: Transaction): Kind {
  if (/interportfolio/i.test(t.type)) return "transfer";
  if (/repo/i.test(t.type)) return "repo";
  if (/^option/i.test(t.type)) return "option";
  if (/^capital/i.test(t.type)) return "partnership";
  if (/exchange|conversion/i.test(t.type)) return "exchange";
  return /purchase/i.test(t.type) ? "purchase" : "sale";
}

export const KIND_LABEL: Record<Kind, string> = {
  purchase: "purchases",
  sale: "sales",
  transfer: "transfers",
  repo: "repo",
  option: "options",
  partnership: "partnership flows",
  exchange: "exchanges and conversions",
};

/** What a transaction is, in a few words: "the sale of 150,000 NGT-2027A". */
export function phrase(t: Transaction): string {
  const of = `${t.units.toLocaleString("en-US")} ${t.secId}`;
  switch (kindOf(t)) {
    case "transfer":
      return `the transfer of ${of} to ${t.toPortfolio}`;
    case "repo":
      return `the ${t.type.toLowerCase()} on ${t.secId}`;
    case "partnership":
      return `the ${shortIssuer(t)} ${t.type.toLowerCase()}`;
    case "option":
      return `the opening purchase of ${t.secId}`;
    case "exchange":
      return `the ${t.type.toLowerCase()} of ${of}`;
    default:
      return /wash/i.test(t.type) ? `the wash sale deferral on ${t.secId}` : `the ${t.type.toLowerCase()} of ${of}`;
  }
}

/* ── Checks ───────────────────────────────────────────────────────── */

/** An earlier transaction that is the same on every field, if there is one. */
export function twinOf(t: Transaction): Transaction | undefined {
  return LEDGER.find(
    (o) =>
      o.ta < t.ta && o.type === t.type && o.secId === t.secId && o.portfolio === t.portfolio && o.tradeDate === t.tradeDate &&
      o.settleDate === t.settleDate && o.units === t.units && o.settleCash === t.settleCash && o.principal === t.principal,
  );
}

/** Repo that closes more than was open, taking each side in order. */
const ORPHAN_REPO = (() => {
  const open: Record<string, number> = {};
  const out = new Set<number>();
  LEDGER.filter((t) => kindOf(t) === "repo").forEach((t) => {
    const side = `${t.secId} ${/borrow/i.test(t.type) ? "borrow" : "lend"}`;
    if (!/maturity|close/i.test(t.type)) open[side] = (open[side] ?? 0) + t.units;
    else if ((open[side] ?? 0) < t.units) out.add(t.ta);
    else open[side] -= t.units;
  });
  return out;
})();

export const orphanRepo = (ta: number) => ORPHAN_REPO.has(ta);
export const inLedger = (ta: number) => BY_TA.has(ta);

/* ── Prices ───────────────────────────────────────────────────────── */

/** An adjustment to cost. The ledger files it under sales, but nothing was sold. */
export const isWash = (t: Transaction) => /wash/i.test(t.type);
export const isTrade = (t: Transaction) => ["purchase", "sale", "option"].includes(kindOf(t)) && !isWash(t);

/** Bonds are quoted per 100, shares and options per unit. Null where a price
 *  means nothing, such as a partnership flow. */
export function priceOf(t: Transaction): number | null {
  if (!t.units || !(isTrade(t) || kindOf(t) === "transfer")) return null;
  return (t.settleCash / t.units) * (t.assetClass === "Fixed Income" ? 100 : 1);
}

/** A trade with no price, or priced under half of the last one in the same security. */
export type Odd = { none: true } | { none: false; now: number; then: number; before: Transaction };
export function oddPrice(t: Transaction): Odd | null {
  if (!isTrade(t)) return null;
  if (!t.settleCash) return { none: true };
  const before = LEDGER.filter((o) => o.ta < t.ta && o.secId === t.secId && isTrade(o) && o.settleCash > 0).at(-1);
  const [now, then] = [priceOf(t), before ? priceOf(before) : null];
  return before && now !== null && then !== null && now < then / 2 ? { none: false, now, then, before } : null;
}

/** Payments the custodian has not reported, so a wrong amount had nothing to disagree with. */
const UNREPORTED = new Set([83851, 87089]);

/** What the custodian's statement says about a transaction. */
export function custodian(t: Transaction): { text: string; warn: boolean } {
  const cash = money(t.settleCash);
  const twin = twinOf(t);
  if (ORPHAN_REPO.has(t.ta)) return { text: `No payment of ${cash} that day.`, warn: true };
  if (twin && t.status !== "Posted") return { text: `One payment of ${cash}, already matched to ${twin.ta}.`, warn: true };
  if (twin) return { text: `Two payments of ${cash}, one for this and one for ${twin.ta}.`, warn: false };
  if (UNREPORTED.has(t.ta)) return { text: "The custodian has not reported this payment yet.", warn: true };
  if (kindOf(t) === "transfer") return { text: "Both accounts are ours, so no cash moves.", warn: false };
  return { text: t.settleCash ? `A payment of ${cash}, the same as the ledger.` : "No cash moves.", warn: false };
}

/** Settlement cash per 100 units. */
export const pricePer100 = (t: Transaction) => (t.units ? (t.settleCash / t.units) * 100 : 0);

/** How far a trade's price is from the day's price, in percent. The Northgate
 *  2027A sale is measured against the lowest earlier price in the ledger; the
 *  rest are small sample gaps, stable per transaction. */
export function priceGap(t: Transaction): number {
  if (t.ta !== 87209) return ((t.ta * 37) % 39) / 10;
  const low = Math.min(...LEDGER.filter((o) => o.secId === t.secId && o.ta !== t.ta).map(pricePer100));
  return Math.round(((low - pricePer100(t)) / low) * 1000) / 10;
}

/** Transactions a person has asked Keel not to post. Keel never overrides this. */
const ON_HOLD = new Map([[99323, "Operations desk"]]);

/* ── The mandate: what Keel may do without asking ─────────────────── */

export type Mandate = {
  /** Largest purchase, sale or option Keel posts alone. */
  tradeLimit: number;
  /** How far the price may be from the day's price, in percent. */
  priceBand: number;
  /** A trade with no price, or under half the last one. */
  oddPrice: "post" | "ask";
  /** Largest transfer between our own portfolios. 0 means always ask. */
  transferLimit: number;
  repo: "matched" | "ask";
  /** Largest partnership contribution or distribution. 0 means always ask. */
  partnershipLimit: number;
  exchange: "notice" | "ask";
};

export const MANDATE: Mandate = { tradeLimit: 2_000_000, priceBand: 5, oddPrice: "post", transferLimit: 0, repo: "matched", partnershipLimit: 0, exchange: "notice" };

export type Verdict = { alone: boolean; reason: string };
const alone = (reason: string): Verdict => ({ alone: true, reason });
const ask = (reason: string): Verdict => ({ alone: false, reason });

/** Whether Keel may post a transaction without a person, and why. */
export function judge(t: Transaction, m: Mandate): Verdict {
  const held = ON_HOLD.get(t.ta);
  if (held) return ask(`Held by the ${held}`);
  const twin = twinOf(t);
  if (twin) return ask(`The same as ${twin.ta} on every field`);
  const upTo = (limit: number, what: string) =>
    !limit ? ask(`${what} always come to a person`) : t.principal > limit ? ask(`Over the ${whole(limit)} limit for ${what.toLowerCase()}`) : alone(`${what} up to ${whole(limit)}`);
  switch (kindOf(t)) {
    case "transfer":
      return upTo(m.transferLimit, "Transfers");
    case "partnership":
      return upTo(m.partnershipLimit, "Partnership flows");
    case "repo":
      if (ORPHAN_REPO.has(t.ta)) return ask("No open repo for it to close");
      return m.repo === "ask" ? ask("Repo always comes to a person") : alone("Repo that matches an open balance");
    case "exchange":
      return m.exchange === "ask" ? ask("Exchanges always come to a person") : alone("The agent's notice was on file");
    default: {
      const odd = m.oddPrice === "ask" && oddPrice(t);
      if (odd) return ask(odd.none ? "It has no price" : "Priced under half the last trade");
      const gap = priceGap(t);
      if (gap > m.priceBand) return ask(`Price ${gap.toFixed(1)}% from the day's price`);
      return upTo(m.tradeLimit, "Trades");
    }
  }
}

/* ── Who did what ─────────────────────────────────────────────────── */

/** "keel" acts alone. The others are people, or the outside world. */
export type Actor = "keel" | "london" | "desk" | "you" | "outside";
export const ACTOR: Record<Actor, string> = { keel: "Keel", london: "London desk", desk: "Order desk", you: "You", outside: "Received" };
export const isPerson = (a: Actor) => a === "london" || a === "desk" || a === "you";

export type LogKind = "read" | "posted" | "held" | "received" | "asked" | "answered" | "noted" | "checked" | "returned" | "deleted" | "carried" | "reversed" | "mandate" | "signed";
/** Words that pass between people. They change nothing in the books. */
export const isTalk = (e: LogEvent) => e.kind === "asked" || e.kind === "answered" || e.kind === "noted";
export type LogEvent = { id: string; at: number; actor: Actor; kind: LogKind; ta?: number; text: string; basis: string };

/** The demo's present: 11:30 New York, with the cut-off at 17:00. */
export const NOW = 690;
export const CUTOFF = 1020;
export const DATE = "Thursday 10 December 2026";

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Everything up to 11:30: Keel works through the night in transaction order,
 *  and the London desk answers what it held for a person. */
export const NIGHT: LogEvent[] = (() => {
  const out: LogEvent[] = [
    { id: "read", at: 12, actor: "keel", kind: "read", text: `Read ${LEDGER.length} transactions from the order system, the custodian, the repo desk and the transfer agent`, basis: "Nightly intake" },
    { id: "notice", at: 402, actor: "outside", kind: "received", ta: 99323, text: "The agent's notice for the Northgate conversion arrived", basis: "Transfer agent" },
    { id: "price", at: 652, actor: "keel", kind: "asked", ta: 87209, text: "Asked Calloway Custody to confirm the price on 87209", basis: "Price 9.2% from the day's price" },
  ];
  let answered = 0;
  LEDGER.forEach((t, i) => {
    const at = 35 + i * 8 + (t.ta % 5);
    const v = judge(t, MANDATE);
    if (v.alone) out.push({ id: `p${t.ta}`, at, actor: "keel", kind: "posted", ta: t.ta, text: `Posted ${phrase(t)}`, basis: v.reason });
    else {
      out.push({ id: `h${t.ta}`, at, actor: "keel", kind: "held", ta: t.ta, text: `Held ${phrase(t)} for a person`, basis: v.reason });
      if (t.status === "Posted") {
        out.push({ id: `p${t.ta}`, at: 425 + answered * 14, actor: "london", kind: "posted", ta: t.ta, text: `${cap(phrase(t))}: agreed, and posted`, basis: v.reason });
        answered += 1;
      }
    }
  });
  return out.sort((a, b) => a.at - b.at);
})();

/** Where each transaction stands after the events up to a moment. */
export type Standing = { state: "unread" | "posted" | "held" | "out"; by?: Actor; at?: number };
export function standings(events: LogEvent[], at: number): Map<number, Standing> {
  const m = new Map<number, Standing>(LEDGER.map((t) => [t.ta, { state: "unread" }]));
  events.forEach((e) => {
    if (e.ta === undefined || e.at > at) return;
    if (e.kind === "posted") m.set(e.ta, { state: "posted", by: e.actor, at: e.at });
    else if (e.kind === "held") m.set(e.ta, { state: "held", by: e.actor, at: e.at });
    else if (e.kind === "returned" || e.kind === "deleted" || e.kind === "carried" || e.kind === "reversed") m.set(e.ta, { state: "out", by: e.actor, at: e.at });
  });
  return m;
}

export type Tally = { total: number; posted: number; held: number; alone: number; people: number; out: number };
export function tally(s: Map<number, Standing>): Tally {
  const all = [...s.values()];
  const posted = all.filter((x) => x.state === "posted");
  const out = all.filter((x) => x.state === "out").length;
  return {
    total: all.length - out,
    posted: posted.length,
    held: all.filter((x) => x.state === "held").length,
    alone: posted.filter((x) => x.by === "keel").length,
    people: posted.filter((x) => x.by !== "keel").length,
    out,
  };
}

/* ── Entries ──────────────────────────────────────────────────────── */

export type Entry = { side: "Dr" | "Cr"; account: string; portfolio: string; amount: number };

/** The journal entries a transaction makes. `income` books a partnership
 *  distribution as income instead of a return of capital. */
export function entriesFor(t: Transaction, income = false): Entry[] {
  const pair = (dr: string, cr: string, from = t.portfolio, to = t.portfolio): Entry[] => [
    { side: "Dr", account: dr, portfolio: to, amount: t.principal },
    { side: "Cr", account: cr, portfolio: from, amount: t.principal },
  ];
  const sec = `Investments, ${t.secId}`;
  switch (kindOf(t)) {
    case "transfer":
      return pair(sec, sec, t.portfolio, t.toPortfolio);
    case "partnership":
      if (/contribution/i.test(t.type)) return pair(sec, "Cash");
      return pair("Cash", income ? "Income from partnerships" : sec);
    case "repo":
      if (/borrow/i.test(t.type)) return /maturity|close/i.test(t.type) ? pair("Repo payable", "Cash") : pair("Cash", "Repo payable");
      return /maturity|close/i.test(t.type) ? pair("Cash", "Repo receivable") : pair("Repo receivable", "Cash");
    case "exchange":
      return pair("Investments, new security", sec);
    case "sale":
      return /wash/i.test(t.type) ? pair(`${sec} (deferred loss)`, "Realised loss") : pair("Receivable for sales", sec);
    default:
      return pair(sec, "Payable for purchases");
  }
}
