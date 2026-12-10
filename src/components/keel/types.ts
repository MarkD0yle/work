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

/** What a tab shows. `grid` tabs show a saved grid; the rest are per security. */
export type ViewKind = "start" | "grid" | "detail" | "smf" | "history" | "portfolio";

export type Tab = {
  id: string;
  kind: ViewKind;
  title: string;
  /** Security the tab is about (detail / smf / history). */
  secId?: string;
  /** Saved grid name (grid tabs). */
  grid?: string;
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

export type Split = {
  left: string;
  right: string;
  /** Which pane has focus. The ribbon follows the focused pane. */
  focus: "left" | "right";
  /** Width of the left pane, 0–1. */
  ratio: number;
};
