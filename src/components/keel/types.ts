/* Keel — shared types. */

export type PostedStatus = "Posted" | "Not Posted" | "Deleted";

export type Transaction = {
  ta: number;
  type: string;
  status: PostedStatus;
  portfolio: string;
  toPortfolio: string;
  secId: string;
  secIdType: string;
  assetClass: string;
  issuer: string;
  tradeDate: string;
  settleDate: string;
  units: number;
  settleCash: number;
  fxRate: number;
  principal: number;
};

export type Note = {
  id: string;
  /** Memo type, e.g. "Transaction – posting". */
  type: string;
  subject: string;
  body: string;
  author: string;
  at: string;
  edited?: boolean;
};

export type HistoryRow = {
  date: string;
  type: string;
  units: number;
  ta: number;
  portfolio: string;
  currency: string;
  managerGroup: string;
  period: string;
  lot: string;
};

/** What a tab shows. `grid` tabs show a saved grid, `ta` tabs one transaction; `detail`, `smf` and `history` are per security. */
export type ViewKind = "start" | "grid" | "detail" | "smf" | "history" | "portfolio" | "ta";

export type Tab = {
  id: string;
  kind: ViewKind;
  title: string;
  /** Security the tab is about (detail / smf / history). */
  secId?: string;
  /** Saved grid name (grid tabs). */
  grid?: string;
  /** Transaction number (transaction tabs). */
  ta?: number;
  /** The portfolio a portfolio tab shows. Without one the tab sets up a new portfolio. */
  code?: string;
  groupId?: string | null;
  pinned?: boolean;
};

export type GroupColor = "blue" | "green" | "amber" | "violet" | "rose" | "cyan" | "grey";

export type TabGroup = {
  id: string;
  name: string;
  color: GroupColor;
  collapsed: boolean;
};
