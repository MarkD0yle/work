/* Keel Next — filling in a transaction.
 *
 * Two sources, always named beside the field: what the person pasted or typed,
 * and what the ledger's earlier trades in that security have in common. There is
 * no model behind this demo: the text is matched against patterns and against
 * the names the ledger knows. */

import type { Transaction } from "../../keel/types";
import { PORTFOLIOS } from "../../keel/lookupData";
import { isTrade, kindOf, money, priceOf } from "../ledger";
import { pricedBefore } from "./findings";

export const BROKERS = ["MRL - Merrow & Lyle", "TDW - Tidewater Securities", "HXB - Hexham Brokerage"];
export const MANAGERS = ["HAV - Havel Asset Management", "INT - Internal desk", "QRY - Quarry Capital"];
/** The demo's present. */
export const TODAY = "2026-12-10";

export const FIELDS = ["type", "secId", "portfolio", "tradeDate", "settleDate", "units", "price", "principal", "settleCash", "broker", "manager"] as const;
export type FieldId = (typeof FIELDS)[number];
export const LABEL: Record<FieldId, string> = {
  type: "Transaction type", secId: "Security", portfolio: "Portfolio", tradeDate: "Trade date", settleDate: "Settlement date", units: "Units",
  price: "Price", principal: "Principal", settleCash: "Settlement cash", broker: "Broker", manager: "Manager",
};

/** text: in what was pasted. ledger: from earlier trades. sum: arithmetic. you: typed. */
export type From = "text" | "ledger" | "sum" | "you";
export type Value = { v: string; from: From; note: string };
export type Draft = Partial<Record<FieldId, Value>>;

/* ── Dates ────────────────────────────────────────────────────────── */

const DAY = 864e5;
const at = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
export const isoOf = (us: string) => us.replace(/(\d\d)\/(\d\d)\/(\d{4})/, "$3-$1-$2");
export const usOf = (iso: string) => iso.replace(/(\d{4})-(\d\d)-(\d\d)/, "$2/$3/$1");
/** A number of days on, moved past a weekend. */
const later = (iso: string, days: number) => {
  let t = at(iso) + days * DAY;
  while ([0, 6].includes(new Date(t).getUTCDay())) t += DAY;
  return new Date(t).toISOString().slice(0, 10);
};
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const two = (n: string | number) => String(n).padStart(2, "0");

const DATE = String.raw`(\d{4}-\d\d-\d\d|\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?: \d{4})?)`;
function toIso(s: string): string | undefined {
  if (/^\d{4}-/.test(s)) return s;
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  const named = /^(\d{1,2}) ([a-z]{3})[a-z]*(?: (\d{4}))?$/.exec(s);
  const iso = us ? `${us[3]}-${two(us[1])}-${two(us[2])}` : named ? `${named[3] ?? TODAY.slice(0, 4)}-${two(MONTHS.indexOf(named[2]) + 1)}-${two(named[1])}` : "";
  return Number.isNaN(at(iso)) ? undefined : iso;
}

/* ── Numbers ──────────────────────────────────────────────────────── */

export const num = (s: string | undefined) => (s?.trim() ? Number(s.replace(/,/g, "")) : NaN);
const SCALE: Record<string, number> = { k: 1e3, m: 1e6, mm: 1e6, mn: 1e6, million: 1e6, thousand: 1e3 };
const FIGURE = String.raw`(\d[\d,]*(?:\.\d+)?)`;

/* ── Reading the text ─────────────────────────────────────────────── */

export function readText(text: string, rows: Transaction[]): Draft {
  const d: Draft = {};
  const s = text.toLowerCase().replace(/\s+/g, " ");
  const put = (k: FieldId, v: string | undefined) => v && (d[k] = { v, from: "text", note: "From your text" });
  const find = (re: string) => new RegExp(re).exec(s);

  put("type", /\b(buy|bought|purchased?|we buy)\b/.test(s) ? "Purchase" : /\b(sell|sold|sale)\b/.test(s) ? "Sale" : undefined);
  /* The longest match wins: NGT-2027A is not NGT-2027. */
  const secs = [...new Set(rows.map((r) => r.secId))].sort((a, b) => b.length - a.length);
  const sec = secs.find((x) => s.includes(x.toLowerCase()));
  put("secId", sec);
  put("portfolio", PORTFOLIOS.find((p) => s.includes(p.code.toLowerCase()) || s.includes(p.name.toLowerCase()))?.code ?? (s.includes("alt-pe-14") ? "ALT-PE-14" : undefined));
  put("broker", BROKERS.find((b) => { const [code, name] = b.toLowerCase().split(" - "); return new RegExp(`\\b${code}\\b`).test(s) || s.includes(name.split(" ")[0]); }));
  put("manager", MANAGERS.find((b) => s.includes(b.toLowerCase().split(" - ")[1].split(" ")[0])));

  const settle = find(`(?:settl\\w*|value date)(?: date| on)?:? ${DATE}`);
  const settleIso = settle && toIso(settle[1]);
  if (settleIso) put("settleDate", settleIso);
  const rest = settle ? s.replace(settle[0], " ") : s;
  const traded = new RegExp(DATE).exec(rest);
  put("tradeDate", traded ? toIso(traded[1]) : /\btoday\b/.test(s) ? TODAY : undefined);
  const plus = /\bt ?\+ ?(\d)\b/.exec(s);
  if (plus && !d.settleDate) put("settleDate", later(d.tradeDate?.v ?? TODAY, Number(plus[1])));

  /* What is left once the codes and dates are out, so their digits are not read as amounts. */
  let bare = rest.replace(new RegExp(DATE, "g"), " ").replace(/\bt ?\+ ?\d\b/g, " ");
  if (sec) bare = bare.split(sec.toLowerCase()).join(" ");
  if (d.portfolio) bare = bare.split(d.portfolio.v.toLowerCase()).join(" ");
  const price = new RegExp(`(?:@|\\bat\\b|\\bprice\\b:?) ?\\$?${FIGURE}`).exec(bare);
  if (price) put("price", price[1].replace(/,/g, ""));
  const net = new RegExp(`(?:net|total|cash|consideration|amount)(?: amount| cash| due)?:? ?(?:usd )?\\$?${FIGURE}`).exec(bare);
  if (net) put("settleCash", num(net[1]).toFixed(2));
  const left = bare.replace(price?.[0] ?? "\0", " ").replace(net?.[0] ?? "\0", " ");
  const units = new RegExp(`${FIGURE} ?(mm|mn|m|million|k|thousand)?\\b`).exec(left);
  if (units) put("units", String(num(units[1]) * (SCALE[units[2]] ?? 1)));
  return d;
}

/* ── Filling from the ledger ──────────────────────────────────────── */

const most = <T,>(list: T[]): { v: T; n: number } | undefined => {
  const m = new Map<T, number>();
  list.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1));
  return [...m].map(([v, n]) => ({ v, n })).sort((a, b) => b.n - a.n)[0];
};

export const per = (secId: string | undefined, rows: Transaction[]) => (rows.find((r) => r.secId === secId)?.assetClass === "Fixed Income" ? 100 : 1);

/** Earlier trades a new one in this security can be filled from. */
export const historyOf = (secId: string | undefined, rows: Transaction[]) =>
  rows.filter((r) => r.secId === secId && r.status !== "Deleted" && isTrade(r) && r.settleCash > 0).sort((a, b) => b.ta - a.ta);

/** Adds what can be worked out to what is known. Never overwrites, and never invents a price or a size. */
export function complete(known: Draft, rows: Transaction[]): Draft {
  const d: Draft = { ...known };
  const put = (k: FieldId, v: string | undefined, from: From, note: string) => {
    if (v && !d[k]) d[k] = { v, from, note };
  };
  const sec = d.secId?.v;
  const past = historyOf(sec, rows);
  const kind = d.type?.v.toLowerCase();
  const like = past.filter((r) => kindOf(r) === kind);
  const of = like.length ? like : past;
  const what = `${sec} ${like.length ? `${kind}s` : "trades"}`;

  const usual = (list: string[]) => {
    const top = most(list);
    return top && { v: top.v, note: list.length === 1 ? `As on ${of[0].ta}, the only earlier one` : `On ${top.n} of ${list.length} earlier ${what}` };
  };
  const portfolio = usual(of.map((r) => r.portfolio));
  put("portfolio", portfolio?.v, "ledger", portfolio?.note ?? "");
  put("tradeDate", TODAY, "ledger", "Today's ledger date");
  const days = most(of.map((r) => Math.round((at(isoOf(r.settleDate)) - at(isoOf(r.tradeDate))) / DAY)));
  if (days && d.tradeDate?.v) {
    const on = later(d.tradeDate.v, days.v);
    const moved = at(on) !== at(d.tradeDate.v) + days.v * DAY;
    put("settleDate", on, "ledger", `${sec} usually settles ${days.v} days after${moved ? ", moved past the weekend" : ""}`);
  }
  const broker = usual(of.map((r) => BROKERS[r.ta % BROKERS.length]));
  put("broker", broker?.v, "ledger", broker?.note ?? "");
  const manager = usual(of.map((r) => MANAGERS[r.ta % MANAGERS.length]));
  put("manager", manager?.v, "ledger", manager?.note ?? "");

  const each = per(sec, rows);
  const [u, p, c] = [num(d.units?.v), num(d.price?.v), num(d.settleCash?.v)];
  const basis = each === 100 ? "Units × price ÷ 100" : "Units × price";
  if (u > 0 && p > 0) put("principal", ((u * p) / each).toFixed(2), "sum", basis);
  if (u > 0 && c > 0 && !d.price) put("price", String(Math.round(((c * each) / u) * 1e6) / 1e6), "sum", "Settlement cash ÷ units");
  if (!d.principal && c > 0) put("principal", c.toFixed(2), "sum", "The same as settlement cash");
  if (d.principal) put("settleCash", d.principal.v, "sum", "The same as principal, before fees");
  return d;
}

/** A price to offer, never to fill: prices move. */
export const lastPrice = (secId: string | undefined, rows: Transaction[]) => {
  const last = secId ? pricedBefore({ ta: Infinity, secId }, rows).at(-1) : undefined;
  return last && { v: money(priceOf(last)!), ta: last.ta, date: last.tradeDate };
};

/** The draft as a row, once it has enough to check. */
export function rowOf(d: Draft, rows: Transaction[]): Transaction | null {
  if (!d.type?.v || !d.secId?.v || !d.portfolio?.v || !d.tradeDate?.v || !d.settleDate?.v || !(num(d.units?.v) > 0) || !(num(d.settleCash?.v) > 0)) return null;
  const like = rows.find((r) => r.secId === d.secId?.v);
  if (!like) return null;
  return {
    ta: Math.max(...rows.map((r) => r.ta)) + 1, type: d.type.v, status: "Not Posted", portfolio: d.portfolio.v, toPortfolio: "", secId: d.secId.v, secIdType: like.secIdType,
    assetClass: like.assetClass, issuer: like.issuer, tradeDate: usOf(d.tradeDate.v), settleDate: usOf(d.settleDate.v), units: num(d.units?.v), settleCash: num(d.settleCash?.v), fxRate: 1,
    principal: num(d.principal?.v) || num(d.settleCash?.v),
  };
}
