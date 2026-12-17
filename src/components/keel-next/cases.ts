/* Keel Next — the decisions Keel brings to a person.
 *
 * Eight transactions are waiting, but a person sees five decisions: items with
 * one cause are one question, and the sale Keel can settle by asking the
 * custodian is not a question at all.
 *
 * The wording is scripted. Every figure it quotes comes from the ledger. */

import { LEDGER, NIGHT, clock, entriesFor, kindOf, money, priceGap, pricePer100, txn, whole, type Entry, type LogKind } from "./ledger";

export type CaseId = "repo" | "twin" | "orrin" | "notice" | "transfers";
export type Fate = Extract<LogKind, "posted" | "returned" | "deleted" | "carried">;

/** The words in a proposal the person can change before agreeing. */
export type Terms = { orrin: "capital" | "income"; learn: "stop" | "keep"; limit: number };
export const TERMS: Terms = { orrin: "capital", learn: "stop", limit: 25_000 };

/** Whether the person has changed the words of a proposal. */
export const amended = (id: CaseId, t: Terms) =>
  id === "orrin" ? t.orrin !== TERMS.orrin : id === "transfers" ? t.learn !== TERMS.learn || (t.learn === "stop" && t.limit !== TERMS.limit) : false;

export type Option = { label: string; fate: Fate; done: string };
export type Case = {
  id: CaseId;
  tas: number[];
  /** One line under the proposal in the list. */
  short: string;
  why: string;
  checks: { source: string; found: string }[];
  /** What would make the proposal wrong. */
  doubt: string;
  /** What agreeing does to the books. */
  effect: string;
  entries: Entry[];
  agree: Option;
  other: Option;
  asks: { q: string; a: string; match: RegExp }[];
};

const principal = (tas: number[]) => tas.reduce((a, ta) => a + txn(ta).principal, 0);
export const caseValue = (c: Case) => principal(c.tas);

const borrow = txn(86859);
const matured = txn(86861);
const orphan = txn(86864);
const call = txn(92250);
const dist = txn(92251);
const conversion = txn(99323);
/** When the London desk kept the Harbor pair: the precedent for the Brannock one. */
const keptAt = clock(NIGHT.find((e) => e.id === "p99319")?.at ?? 0);

export const TRANSFERS = LEDGER.filter((t) => kindOf(t) === "transfer");
export const transfersUnder = (limit: number) => TRANSFERS.filter((t) => t.principal <= limit).length;

export const CASE_ORDER: CaseId[] = ["repo", "twin", "orrin", "notice", "transfers"];

/** The proposal as a line in a list. Verb first, so it reads as what will happen. */
export const TITLE: Record<CaseId, string> = {
  repo: "Return the Harbor repo maturity to the desk",
  twin: "Delete the second Brannock purchase",
  orrin: "Post the Orrin contribution and distribution",
  notice: "Lift the hold on the Northgate conversion",
  transfers: "Post the two Brannock transfers",
};

export function caseFor(id: CaseId, terms: Terms): Case {
  switch (id) {
    case "repo":
      return {
        id,
        tas: [86864],
        short: "The borrow it would close has already closed.",
        why: `Only one borrow was ever opened on HMT-REPO2, for ${money(borrow.principal)}. 86861 closed all of it on 04/15/2025, and 86864 arrived the same day trying to close another ${money(orphan.principal)}.`,
        checks: [
          { source: "Ledger", found: `86859 opened ${money(borrow.principal)}; 86861 closed ${money(matured.principal)}. Nothing is left open.` },
          { source: "Custodian", found: `One payment that day, for ${money(matured.settleCash)}. It belongs to 86861.` },
          { source: "Lending side", found: "86862, 86863 and 86865 open and close to zero, so it was not booked on the wrong side." },
        ],
        doubt: "A second borrow that the desk agreed but never sent to Keel. Returning it asks them exactly that.",
        effect: `No entries. 86864 leaves today's close and goes back to the repo desk with this page attached.`,
        entries: [],
        agree: { label: "Return to the desk", fate: "returned", done: "Returned the repo maturity 86864 to the desk" },
        other: { label: "Post it anyway", fate: "posted", done: "Posted the repo maturity 86864 against Keel's advice" },
        asks: [
          { q: "What happens if I post it?", match: /\b(if|anyway|happens|post)\b/i, a: `GLB-FI-A would show ${money(orphan.principal)} paid out that the custodian never paid, and repo payable would go below zero by the same amount. Tomorrow's cash reconciliation would fail on it.` },
          { q: "Who booked it?", match: /\b(who|booked|entered|came from)\b/i, a: "It came in on the repo desk's file at 00:12 with no ticket number. 86861, on the same file, has one." },
        ],
      };
    case "twin":
      return {
        id,
        tas: [83588],
        short: "It matches 83581 on every field.",
        why: "Both are the purchase of 15,000 BRK-B27 for GLB-FI-A on 01/15/2024, at the same cash and the same principal. Only 83581 has a broker ticket behind it.",
        checks: [
          { source: "Ledger", found: "Nine of nine fields are the same. 83581 is already posted." },
          { source: "Broker", found: "One ticket for this trade, not two." },
          { source: "Earlier decision", found: `At ${keptAt} the London desk kept a pair that looked like this, 99317 and 99319. Those had two tickets.` },
        ],
        doubt: "A second broker ticket that has not reached Keel. If one arrives, Keel will bring 83588 back.",
        effect: "No entries. 83588 is marked deleted and stays in the record.",
        entries: [],
        agree: { label: "Delete 83588", fate: "deleted", done: "Deleted 83588, a duplicate of 83581" },
        other: { label: "Keep both", fate: "posted", done: "Kept both Brannock purchases and posted 83588" },
        asks: [
          { q: "Why was the Harbor pair kept?", match: /\b(harbor|pair|99317|99319|london|kept|why)\b/i, a: `99317 and 99319 are also identical, but the broker sent two tickets: the order was filled in two equal halves. The London desk agreed at ${keptAt}. This pair has one ticket.` },
          { q: "Can it be undone?", match: /\b(undo|undone|reverse|restore|back)\b/i, a: "Yes. Deleting marks the transaction; it stays in the record and can be restored until the close is signed." },
        ],
      };
    case "orrin": {
      const income = terms.orrin === "income";
      return {
        id,
        tas: [92250, 92251],
        short: "Partnership flows always come to a person.",
        why: income
          ? `You have chosen income. The partnership's statement calls all ${money(dist.principal)} a return of capital, so Keel will record that you decided otherwise.`
          : `The partnership's statement calls all ${money(dist.principal)} a return of capital. That lowers what the holding cost; it is not income.`,
        checks: [
          { source: "Statement", found: `Contribution ${money(call.principal)}, distribution ${money(dist.principal)}. Both match the ledger.` },
          { source: "Custodian", found: "Both amounts moved, on 02/01/2022 and 03/01/2022." },
          { source: "Fund accounting", found: "Note from 9 Dec: “Amount matches the partnership statement.”" },
        ],
        doubt: "A corrected year-end tax statement. Partnerships sometimes relabel a distribution after the fact.",
        effect: income
          ? `Income rises by ${money(dist.principal)}. The holding stays at cost, ${money(call.principal)}.`
          : `The holding ends at ${money(call.principal - dist.principal)}. Income does not change.`,
        entries: [...entriesFor(call), ...entriesFor(dist, income)],
        agree: { label: "Post both", fate: "posted", done: `Posted the Orrin contribution and distribution, as ${income ? "income" : "a return of capital"}` },
        other: { label: "Carry to tomorrow", fate: "carried", done: "Carried the Orrin contribution and distribution to tomorrow" },
        asks: [
          { q: "What if it were income?", match: /\b(income|if|instead)\b/i, a: `Income in ALT-PE-14 would rise by ${money(dist.principal)} and the holding would stay at ${money(call.principal)}. Change the underlined words in the proposal to see the entries.` },
          { q: "Why does this need me?", match: /\b(why|need|me|ask)\b/i, a: "Your mandate sends every partnership flow to a person, whatever its size. You can change that in Mandate." },
        ],
      };
    }
    case "notice":
      return {
        id,
        tas: [99323],
        short: "The notice the Operations desk was waiting for arrived at 06:42.",
        why: "On 9 December the Operations desk asked Keel to hold this until the conversion ratio was on file. It is now. A person placed the hold, so only a person can lift it.",
        checks: [
          { source: "Transfer agent", found: `Notice received 06:42. Rate: 0.913333 for each unit.` },
          { source: "Arithmetic", found: `${conversion.units} units at 0.913333 is ${money(conversion.principal)}. That is the amount in the ledger.` },
          { source: "Earlier exchange", found: "99321, posted for this security in April 2024, used the same rate." },
        ],
        doubt: "The Operations desk may have been waiting for something else too. Their note mentions only the ratio.",
        effect: `The hold is lifted and 99323 posts at ${money(conversion.principal)}.`,
        entries: entriesFor(conversion),
        agree: { label: "Lift the hold and post", fate: "posted", done: "Lifted the hold on the Northgate conversion and posted it" },
        other: { label: "Keep holding", fate: "carried", done: "Kept the hold on 99323 and carried it to tomorrow" },
        asks: [
          { q: "Who placed the hold?", match: /\b(who|hold|placed)\b/i, a: "The Operations desk, on 9 December at 4:12 PM: “Held until the conversion ratio is confirmed with the agent.”" },
          { q: "Why not lift it yourself?", match: /\b(why|yourself|lift|alone)\b/i, a: "A person's instruction outranks the mandate. Keel can say the reason for a hold is gone, but it cannot remove one." },
        ],
      };
    case "transfers": {
      const stop = terms.learn === "stop";
      const n = transfersUnder(terms.limit);
      return {
        id,
        tas: [83731, 83825],
        short: "People have agreed to every transfer Keel has asked about.",
        why: `Each one moves units that an earlier transfer put there, so the sending portfolio holds enough. The London desk agreed to all seven transfers Keel brought them this morning.`,
        checks: [
          { source: "Holdings", found: "83589 put 15,000 BRK-C27 in CORE-PLUS. 83580 put 15,000 BRK-A27 in GLB-FI-B." },
          { source: "Custodian", found: "Both moves are between our own accounts, so no cash moves." },
          { source: "Mandate", found: `${n} of the ${TRANSFERS.length} transfers in this ledger are ${whole(terms.limit)} or less.` },
        ],
        doubt: "A transfer used to move a loss between portfolios. Keel still checks the price on every one and asks when it is out of line.",
        effect: stop
          ? `Both post. From now on, transfers up to ${whole(terms.limit)} post without asking: ${n} of today's ${TRANSFERS.length} would have.`
          : "Both post. The mandate does not change, so the next one will come to you too.",
        entries: [...entriesFor(txn(83731)), ...entriesFor(txn(83825))],
        agree: { label: stop ? "Post both and update mandate" : "Post both", fate: "posted", done: "Posted the two Brannock transfers" },
        other: { label: "Carry to tomorrow", fate: "carried", done: "Carried the two Brannock transfers to tomorrow" },
        asks: [
          { q: "Can I change the mandate later?", match: /\b(change|later|mandate|undo)\b/i, a: "Any time, in Mandate. It shows which of today's transactions would be treated differently before you put a change in force." },
          { q: "Which transfers were bigger?", match: /\b(bigger|large|which|over)\b/i, a: `${TRANSFERS.length - n} are over ${whole(terms.limit)}. The largest is 87334, ${money(txn(87334).principal)} of CLD-EQ. Those would still come to a person.` },
        ],
      };
    }
  }
}

/** The sale Keel is settling with the custodian, without a person. */
export const CHASE = {
  ta: 87209,
  price: pricePer100(txn(87209)).toFixed(2),
  gap: priceGap(txn(87209)).toFixed(1),
};
