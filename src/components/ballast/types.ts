/* Ballast — domain types.
 *
 * A pay call moves along one path: new → agreed → instructed → settled.
 * A dispute is not a status. It rides alongside: you agree and move the
 * undisputed amount while the difference stays open, which is how CSA
 * disputes work in practice. Receive calls (we called them) only track
 * awaiting → settled. All amounts are USD equivalent, in whole dollars. */

export type AssetClass = "cash" | "govt" | "supra" | "corp" | "equity";

export type Agreement = {
  id: string;
  counterparty: string;
  /** CSA = bilateral, CCP = cleared. CCP calls cannot be disputed. */
  kind: "CSA" | "CCP";
  /** Minimum transfer amount. */
  mta: number;
  /** Cut-off for same-day instruction, minutes after midnight (London). */
  cutoff: number;
  eligible: AssetClass[];
};

export type Asset = {
  id: string;
  name: string;
  code: string;
  cls: AssetClass;
  /** Haircut as a fraction: 0.04 = 4%. */
  haircut: number;
  /** Annual funding cost of pledging it, in basis points. */
  costBp: number;
  /** Market value free to pledge. */
  available: number;
};

export type Allocation = {
  assetId: string;
  /** Market value pledged. */
  mv: number;
};

export type CallStatus = "new" | "agreed" | "instructed" | "settled" | "awaiting";

export type Call = {
  id: string;
  agreementId: string;
  direction: "pay" | "receive";
  /** Their number (pay) or our demand (receive). */
  called: number;
  /** Our own calculation of the exposure. */
  ours: number;
  /** Amount we agreed to move. Set on agree. */
  agreed?: number;
  /** Amount still in dispute. */
  disputed?: number;
  disputeReason?: string;
  status: CallStatus;
  /** Minutes after midnight it arrived. */
  receivedAt: number;
  /** Days the dispute has been open before today. */
  disputeAgeDays?: number;
  allocations: Allocation[];
};

export type ActivityKind = "call" | "dispute" | "collateral" | "system";

export type Activity = {
  id: string;
  /** Minutes after midnight. */
  at: number;
  kind: ActivityKind;
  title: string;
  detail?: string;
  callId?: string;
  actor: string;
  tone?: "neutral" | "positive" | "negative" | "warning" | "info";
};

export type Screen = "today" | "calls" | "inventory" | "activity";

export type State = {
  /** Simulated clock, minutes after midnight. */
  clock: number;
  calls: Call[];
  assets: Asset[];
  activity: Activity[];
  seq: number;
};
