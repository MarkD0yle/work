/* Keel — sample data. Every name, identifier and figure is made up. */

import type { HistoryRow, Transaction, Note } from "./types";

type Row = [
  number, string, Transaction["status"], string, string, string, string, string, string,
  string, string, number, number, number?, number?,
];

const HARBOR = "Harbor Mortgage Trust";

const RAW: Row[] = [
  [99323, "Conversion", "Not Posted", "GLB-FI-A", "", "NGT-2027", "INTERNAL", "Fixed Income", "Northgate Treasury", "06/01/2024", "06/02/2024", 201, 0, 1, 201],
  [99321, "Tax-free exchange", "Posted", "GLB-FI-A", "", "NGT-2027", "INTERNAL", "Fixed Income", "Northgate Treasury", "04/01/2024", "04/02/2024", 100, 0, 1, 100],
  [99320, "Tax-free exchange", "Posted", "GLB-FI-A", "", "HMT-0431", "INTERNAL", "Fixed Income", HARBOR, "05/08/2025", "05/09/2025", 2_000_000, 0, 1, 1_780_000],
  [99319, "Purchase", "Posted", "GLB-FI-A", "", "HMT-0431", "INTERNAL", "Fixed Income", HARBOR, "01/01/2024", "01/06/2024", 1_000_000, 880_138.89, 1, 880_000],
  [99317, "Purchase", "Posted", "GLB-FI-A", "", "HMT-0431", "INTERNAL", "Fixed Income", HARBOR, "01/01/2024", "01/06/2024", 1_000_000, 880_138.89, 1, 880_000],
  [92251, "Capital Distribution", "Not Posted", "ALT-PE-14", "", "ORN-LP-II", "CUSIP", "Partnerships", "Orrin Partners LP", "03/01/2022", "03/01/2022", 0, 500_000, 1, 500_000],
  [92250, "Capital Contribution", "Not Posted", "ALT-PE-14", "", "ORN-LP-II", "CUSIP", "Partnerships", "Orrin Partners LP", "02/01/2022", "02/01/2022", 0, 3_000_000, 1, 3_000_000],
  [87334, "Security – Interportfolio", "Posted", "GLB-FI-A", "GLB-FI-B", "CLD-EQ", "CUSIP", "Common Stock", "Calder Networks Inc", "01/25/2025", "01/25/2025", 200_000, 8_400_000, 1, 8_400_000],
  [87333, "Purchase", "Posted", "GLB-FI-A", "", "CLD-EQ", "CUSIP", "Common Stock", "Calder Networks Inc", "12/31/2024", "01/05/2025", 1_000_000, 51_999_950, 1, 52_000_000],
  [87331, "Sale", "Posted", "GLB-FI-A", "", "NGT-FRN1", "INTERNAL", "Fixed Income", "Northgate Treasury", "01/20/2025", "01/25/2025", 200_000, 190_466.67, 1, 351_500],
  [87328, "Purchase", "Posted", "GLB-FI-A", "", "NGT-FRN1", "INTERNAL", "Fixed Income", "Northgate Treasury", "10/20/2024", "10/23/2024", 1_000_000, 914_255.56, 1, 1_620_000],
  [87209, "Sale", "Not Posted", "CORE-PLUS", "", "NGT-2027A", "INTERNAL", "Fixed Income", HARBOR, "04/25/2025", "04/28/2025", 100_000, 87_688.89, 1, 154_800],
  [87090, "Option – Opening Purchase", "Posted", "GLB-FI-A", "", "HMT-OPT1", "INTERNAL", "Options", HARBOR, "12/31/2024", "01/01/2025", 100, 256_300, 1, 256_300],
  [87089, "Option – Opening Purchase", "Posted", "GLB-FI-A", "", "SBL-IDX-C", "CUSIP", "Options", "Sable Index Option", "12/31/2024", "01/01/2025", 1, 4_000_000_000, 1, 7_200_000_000],
  [86865, "Maturity Repo Lend", "Posted", "GLB-FI-A", "", "HMT-REPO2", "INTERNAL", "Term Repo", HARBOR, "04/20/2025", "04/20/2025", 199_950, 199_609.38, 1, 199_950],
  [86864, "Maturity Repo Borrow", "Not Posted", "GLB-FI-A", "", "HMT-REPO2", "INTERNAL", "Term Repo", HARBOR, "04/15/2025", "04/15/2025", 1_000_000, 1_000_000, 1, 1_000_000],
  [86863, "Close Repo Lend", "Posted", "GLB-FI-A", "", "HMT-REPO2", "INTERNAL", "Term Repo", HARBOR, "02/10/2025", "02/10/2025", 20_050, 17_239.01, 1, 17_200],
  [86862, "Repo Lend", "Posted", "GLB-FI-A", "", "HMT-REPO2", "INTERNAL", "Term Repo", HARBOR, "01/16/2025", "01/16/2025", 220_000, 220_000, 1, 220_000],
  [86861, "Maturity Repo Borrow", "Posted", "GLB-FI-A", "", "HMT-REPO2", "INTERNAL", "Term Repo", HARBOR, "04/15/2025", "04/15/2025", 1_200_000, 1_198_144.22, 1, 1_200_000],
  [86859, "Repo Borrow", "Posted", "GLB-FI-A", "", "HMT-REPO2", "INTERNAL", "Term Repo", HARBOR, "01/15/2025", "01/15/2025", 1_200_000, 1_200_000, 1, 1_200_000],
  [85618, "Sale", "Posted", "CORE-PLUS", "", "NGT-PP01", "CUSIP", "Fixed Income", "Northgate Treasury", "05/25/2024", "05/28/2024", 200_000, 199_000, 1, 199_000],
  [85617, "Security – Interportfolio", "Posted", "CORE-PLUS", "GLB-FI-C", "NGT-PP01", "CUSIP", "Fixed Income", "Northgate Treasury", "05/15/2024", "05/15/2024", 1_000_000, 980_000, 1, 980_000],
  [85616, "Sale", "Posted", "CORE-PLUS", "", "NGT-PP01", "CUSIP", "Fixed Income", "Northgate Treasury", "03/31/2014", "04/05/2014", 2_000, 1_720, 1, 1_720],
  [84389, "Sale", "Posted", "GLB-FI-A", "", "ALD-NEG1", "LOCAL", "Fixed Income", "Aldwin Labs", "03/05/2025", "03/09/2025", 200, 185.77, 1, 300],
  [84387, "Purchase", "Posted", "GLB-FI-A", "", "ALD-NEG1", "LOCAL", "Fixed Income", "Aldwin Labs", "02/01/2025", "02/04/2025", 2_000, 1_720, 1, 1_700],
  [83851, "Sale", "Posted", "GLB-FI-A", "", "NGT-EQ", "CUSIP", "Common Stock", "Northgate Treasury", "12/25/2024", "12/30/2024", 10_000, 8_799.78, 1, 16_000],
  [83847, "Wash sale deferral", "Posted", "GLB-FI-A", "GLB-FI-A", "NGT-EQ", "CUSIP", "Common Stock", "Northgate Treasury", "12/15/2024", "12/15/2024", 2_000, 191_995.5, 1, 192_000],
  [83846, "Purchase", "Posted", "GLB-FI-A", "", "NGT-EQ", "CUSIP", "Common Stock", "Northgate Treasury", "12/15/2024", "12/15/2024", 5_000, 0, 0, 0],
  [83845, "Sale", "Posted", "GLB-FI-A", "", "NGT-EQ", "CUSIP", "Common Stock", "Northgate Treasury", "12/15/2024", "12/18/2024", 5_000, 47_500, 1, 47_500],
  [83844, "Purchase", "Posted", "GLB-FI-A", "", "NGT-EQ", "CUSIP", "Common Stock", "Northgate Treasury", "12/01/2024", "12/04/2024", 10_000, 90_000, 1, 90_000],
  [83843, "Purchase", "Posted", "GLB-FI-A", "", "NGT-EQ", "CUSIP", "Common Stock", "Northgate Treasury", "06/01/2024", "06/04/2024", 10_000, 100_000, 1, 100_000],
  [83826, "Security – Interportfolio", "Deleted", "GLB-FI-A", "GLB-FI-B", "BRK-C27", "LOCAL", "Fixed Income", "Brannock Industries", "03/15/2024", "03/15/2024", 2_000, 1_850.83, 1, 1_600],
  [83825, "Security – Interportfolio", "Not Posted", "GLB-FI-B", "GLB-FI-A", "BRK-A27", "LOCAL", "Fixed Income", "Brannock Industries", "12/20/2024", "12/20/2024", 10_000, 9_466.11, 1, 6_400],
  [83731, "Security – Interportfolio", "Not Posted", "CORE-PLUS", "GLB-FI-B", "BRK-C27", "LOCAL", "Fixed Income", "Brannock Industries", "12/01/2024", "12/01/2024", 10_000, 9_759.72, 1, 6_600],
  [83590, "Purchase", "Posted", "GLB-FI-A", "", "BRK-C27", "LOCAL", "Fixed Income", "Brannock Industries", "01/15/2024", "01/20/2024", 10_000, 8_927.78, 1, 7_700],
  [83589, "Security – Interportfolio", "Posted", "GLB-FI-A", "CORE-PLUS", "BRK-C27", "LOCAL", "Fixed Income", "Brannock Industries", "10/15/2024", "10/15/2024", 10_000, 8_145.83, 1, 9_600],
  [83588, "Purchase", "Not Posted", "GLB-FI-A", "", "BRK-B27", "LOCAL", "Fixed Income", "Brannock Industries", "01/15/2024", "01/20/2024", 10_000, 8_927.78, 1, 7_700],
  [83582, "Security – Interportfolio", "Posted", "GLB-FI-A", "GLB-FI-C", "BRK-B27", "LOCAL", "Fixed Income", "Brannock Industries", "10/15/2024", "10/15/2024", 10_000, 9_345.83, 1, 7_300],
  [83581, "Purchase", "Posted", "GLB-FI-A", "", "BRK-B27", "LOCAL", "Fixed Income", "Brannock Industries", "01/15/2024", "01/20/2024", 10_000, 8_927.78, 1, 7_700],
  [83580, "Security – Interportfolio", "Posted", "GLB-FI-A", "GLB-FI-B", "BRK-A27", "LOCAL", "Fixed Income", "Brannock Industries", "10/15/2024", "10/15/2024", 10_000, 9_345.83, 1, 7_300],
  [83579, "Purchase", "Posted", "GLB-FI-A", "", "BRK-A27", "LOCAL", "Fixed Income", "Brannock Industries", "01/15/2024", "01/20/2024", 10_000, 8_927.78, 1, 7_700],
  [83270, "Security – Interportfolio", "Posted", "GLB-FI-A", "CORE-PLUS", "NGT-2027A", "INTERNAL", "Fixed Income", HARBOR, "07/12/2024", "07/12/2024", 700_000, 736_166.67, 1, 1_286_200],
  [83269, "Security – Interportfolio", "Posted", "GLB-FI-A", "GLB-FI-B", "NGT-2027A", "INTERNAL", "Fixed Income", HARBOR, "07/10/2024", "07/10/2024", 300_000, 294_416.67, 1, 391_000],
  [83268, "Purchase", "Posted", "GLB-FI-A", "", "NGT-2027A", "INTERNAL", "Fixed Income", HARBOR, "04/15/2024", "04/20/2024", 1_000_000, 965_277.78, 1, 1_425_000],
  [81990, "Sale", "Posted", "GLB-FI-C", "", "NGT-2027", "INTERNAL", "Fixed Income", "Northgate Treasury", "03/01/2024", "03/04/2024", 2_200, 1_760, 1, 1_700],
  [81989, "Sale", "Posted", "GLB-FI-B", "", "NGT-2027", "INTERNAL", "Fixed Income", "Northgate Treasury", "02/20/2024", "02/25/2024", 4_300, 4_515, 1, 4_500],
];

export const TRANSACTIONS: Transaction[] = RAW.map((r) => ({
  ta: r[0],
  type: r[1],
  status: r[2],
  portfolio: r[3],
  toPortfolio: r[4],
  secId: r[5],
  secIdType: r[6],
  assetClass: r[7],
  issuer: r[8],
  tradeDate: r[9],
  settleDate: r[10],
  units: r[11] * 1.5,
  settleCash: Math.round(r[12] * 137) / 100,
  fxRate: r[13] ?? 1,
  principal: Math.round((r[14] ?? r[12]) * 137) / 100,
}));

/** Transaction history for NGT-2027 in portfolio GLB-FI-A. Sums to 233,500 units. */
/* Sample notes, keyed by transaction number. */
export const NOTES_SAMPLE: Record<number, Note[]> = {
  99323: [
    { id: "n-1", type: "Transaction – posting", subject: "Memo to posting", body: "Held until the conversion ratio is confirmed with the agent. Do not post before the ratio is on file.", author: "Operations desk", at: "9 Dec 2026, 4:12 PM" },
  ],
  92251: [
    { id: "n-2", type: "Settlement", subject: "Distribution notice", body: "Notice received. Cash expected on settlement date.", author: "Operations desk", at: "8 Dec 2026, 11:30 AM" },
    { id: "n-3", type: "Transaction – general", subject: "", body: "Amount matches the partnership statement.", author: "Fund accounting", at: "9 Dec 2026, 9:05 AM" },
  ],
};

export const HISTORY_SAMPLE: HistoryRow[] = [
  { date: "04/02/2024", type: "Exchange – disposal", units: -500, ta: 99321, portfolio: "GLB-FI-A", currency: "USD", managerGroup: "Core", period: "Open", lot: "" },
  { date: "02/05/2024", type: "Intercompany sale", units: -6_000, ta: 81987, portfolio: "GLB-FI-A", currency: "USD", managerGroup: "Core", period: "Open", lot: "" },
  { date: "02/03/2024", type: "Internal sale", units: -3_500, ta: 81986, portfolio: "GLB-FI-A", currency: "USD", managerGroup: "Core", period: "Open", lot: "" },
  { date: "02/02/2024", type: "Internal sale", units: -4_000, ta: 81985, portfolio: "GLB-FI-A", currency: "USD", managerGroup: "Core", period: "Open", lot: "" },
  { date: "02/01/2024", type: "Internal sale", units: -2_500, ta: 81984, portfolio: "GLB-FI-A", currency: "USD", managerGroup: "Core", period: "Open", lot: "" },
  { date: "01/20/2024", type: "Purchase", units: 250_000, ta: 81983, portfolio: "GLB-FI-A", currency: "USD", managerGroup: "Core", period: "Open", lot: "1" },
];

const OUTFLOW = /sale|maturity|close|interportfolio|distribution/i;

/** Transaction history for a security, newest first. NGT-2027 has a written
 *  sample; the rest is built from the security's rows in the trade blotter. */
export function historyFor(secId: string): HistoryRow[] {
  if (secId === "NGT-2027") return HISTORY_SAMPLE;
  const iso = (d: string) => d.slice(6) + d.slice(0, 2) + d.slice(3, 5);
  const moves = TRANSACTIONS.filter((t) => t.secId === secId && t.status !== "Deleted")
    .sort((a, b) => iso(a.settleDate).localeCompare(iso(b.settleDate)) || a.ta - b.ta)
    .map((t) => ({ t, units: OUTFLOW.test(t.type) ? -t.units : t.units }));
  // Start with enough units that the position never goes negative or ends at zero.
  let running = 0;
  let lowest = 0;
  for (const m of moves) lowest = Math.min(lowest, (running += m.units));
  const opening = -lowest + (running - lowest === 0 ? 1_000 : 0);
  const base = { portfolio: moves[0]?.t.portfolio ?? "GLB-FI-A", currency: "USD", managerGroup: "Core", period: "Open" };
  const out: HistoryRow[] = moves.map(({ t, units }) => ({
    ...base, date: t.settleDate, type: t.type, units, ta: t.ta, portfolio: t.portfolio, lot: "",
  }));
  if (opening) out.unshift({ ...base, date: "01/01/2014", type: "Opening position", units: opening, ta: 80_000, lot: "1" });
  return out.reverse();
}

export type SecurityInfo = {
  secId: string;
  secIdType: string;
  issuer: string;
  issuerId: string;
  assetClass: string;
  currency: string;
  maturity: string;
};

export function securityInfo(secId: string): SecurityInfo {
  const row = TRANSACTIONS.find((t) => t.secId === secId);
  return {
    secId,
    secIdType: row?.secIdType ?? "INTERNAL",
    issuer: row?.issuer ?? "Northgate Treasury",
    issuerId: secId === "NGT-2027" ? "NGT" : secId.slice(0, 6),
    assetClass: row?.assetClass ?? "Fixed Income",
    currency: "USD",
    maturity: "11/02/2024",
  };
}

/* ── Sidebar: saved views ─────────────────────────────────────────── */

export type GridGroup = { id: string; name: string; items: string[]; isDefault?: boolean };

export const FAVOURITES = ["Portfolio summary", "Trade blotter"];

export const GRID_GROUPS: GridGroup[] = [
  { id: "daily", name: "Daily close", items: ["Trade blotter", "Open positions", "Cash activity"], isDefault: true },
  { id: "fi", name: "Fixed income", items: ["Bond holdings", "Accrued income", "Maturity ladder"] },
  { id: "repo", name: "Repo desk", items: ["Repo book", "Term repo"] },
  { id: "alts", name: "Alternatives", items: ["Partnerships", "Capital calls"] },
  { id: "ca", name: "Corporate actions", items: ["Pending elections"] },
  { id: "tax", name: "Tax lots", items: ["Lot detail", "Wash sales"] },
  { id: "me", name: "Month-end", items: ["Accruals review", "Unposted items"] },
  { id: "rates", name: "Reference rates", items: ["FX rates"] },
  { id: "arch", name: "Archive", items: [] },
];

/** Which transactions each saved view lists. Views not named here list them all. */
const VIEW_ROWS: Record<string, (t: Transaction) => boolean> = {
  "Cash activity": (t) => t.settleCash !== 0 && t.status !== "Deleted",
  "Bond holdings": (t) => t.assetClass === "Fixed Income",
  "Repo book": (t) => t.assetClass === "Term Repo",
  "Term repo": (t) => t.assetClass === "Term Repo",
  Partnerships: (t) => t.assetClass === "Partnerships",
  "Capital calls": (t) => /^Capital/.test(t.type),
  "Pending elections": (t) => /exchange|conversion/i.test(t.type),
  "Wash sales": (t) => t.secId === "NGT-EQ",
  "Unposted items": (t) => t.status === "Not Posted",
  "Unposted transactions": (t) => t.status === "Not Posted",
  "Review queue": (t) => t.status === "Not Posted",
  "Pending deletes": (t) => t.status === "Deleted",
};
/** Grids whose ledger holds more rows than a grid shows: the row limit applies. */
export const VIEW_TOTALS: Record<string, number> = { "All transactions": 40_234 };

export const inView = (view: string | undefined) => VIEW_ROWS[view ?? ""] ?? (() => true);

export const SYSTEM_GRIDS: GridGroup[] = [
  { id: "sys-sec", name: "Securities", items: ["All transactions", "Security master list", "Issuers"] },
  { id: "sys-acc", name: "Accounting", items: ["General ledger", "Trial balance", "Journal entries"] },
  { id: "sys-cash", name: "Cash", items: ["Cash balances", "Cash projections"] },
];

export const SHARED_GRIDS: GridGroup[] = [
  { id: "sh-ops", name: "Operations", items: ["Unposted transactions", "Pending deletes", "Review queue"] },
  { id: "sh-rep", name: "Reporting", items: ["Maturities next 30 days", "Impaired securities"] },
];
