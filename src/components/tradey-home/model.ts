/* TradeY Home — data model and mock data.
 *
 * The home page knows about three kinds of thing:
 *
 *   - Areas   the main parts of the product (Pre-trade, Post-trade, ...).
 *             Fixed. Each lists its most-used tasks and what you can create.
 *   - Items   things a person works on inside an area: a saved analysis,
 *             a pre-trade estimate, a report, an exception run, an upload.
 *   - Visits  a record that someone opened or changed an item, and when.
 *             Recently used is built from visits; favourites are a list of
 *             item ids the person picked. The two never fill each other.
 */

export type AreaId = "pretrade" | "posttrade" | "exceptions" | "inbox" | "peer";

export type ItemType = "estimate" | "analysis" | "report" | "exception" | "upload" | "scorecard";

export type Tone = "neutral" | "warning" | "negative" | "info";

/** A task either stays a prototype toast or opens another page in this app. */
export type Task = { id: string; label: string; to?: PageLink };

/** Another page in this app, plus what to hand it (see lib/navigation). */
export type PageLink = { slug: string; params?: Record<string, string> };

export type Area = {
  id: AreaId;
  name: string;
  /** One line: what you come here to do. */
  purpose: string;
  /** Most-used tasks inside the area, deep links. */
  tasks: Task[];
  /** Something that needs a person, if anything. Never a KPI. */
  signal?: { label: string; tone: Tone };
};

export type Item = {
  id: string;
  name: string;
  type: ItemType;
  area: AreaId;
  /** Short scope line: asset class, pair, period. */
  context: string;
  /** Who made it, if not you. */
  owner?: string;
  /** The Reports inbox thread this item is, when it is one. Opening it
   *  opens the inbox on that thread instead of a stand-alone screen. */
  inbox?: string;
  /** Work left to do on it, if any. */
  progress?: { done: number; total: number; label: string };
};

export type Verb = "opened" | "edited" | "ran" | "commented on" | "created" | "uploaded" | "shared";

export type Visit = {
  itemId: string;
  verb: Verb;
  /** Minutes before "now". */
  ago: number;
};

export type CreateOption = {
  id: string;
  area: AreaId;
  type: ItemType;
  label: string;
  hint: string;
  /** Starting points offered in the create dialog. */
  templates: string[];
  /** Created somewhere else: picking it opens that page instead of the dialog. */
  opens?: PageLink;
  /** What the item's context line will say. */
  scopeLabel: string;
  scopes: string[];
};

export const ME = { first: "Mark", initials: "MD", desk: "FX Execution · London", tz: "Europe/London" };

/* ------------------------------------------------------------------ *
 * Areas
 * ------------------------------------------------------------------ */

export const AREAS: Area[] = [
  {
    id: "pretrade",
    name: "Pre-trade",
    purpose: "Estimate cost and choose a strategy before you trade.",
    tasks: [
      { id: "pt-new", label: "New estimate" },
      { id: "pt-compare", label: "Compare strategies" },
      { id: "pt-liq", label: "Liquidity calendar" },
      { id: "pt-saved", label: "Saved estimates" },
    ],
  },
  {
    id: "posttrade",
    name: "Post-trade analytics",
    purpose: "See what execution cost, and why.",
    tasks: [
      { id: "tca-trend", label: "Trend" },
      { id: "tca-cost", label: "Cost breakdown" },
      { id: "tca-bench", label: "Benchmarks" },
      { id: "tca-rfq", label: "RFQ analysis" },
    ],
  },
  {
    id: "exceptions",
    name: "Exceptions",
    purpose: "Trades that broke a rule and need a comment.",
    tasks: [
      { id: "ex-open", label: "Open exceptions", to: { slug: "reports-inbox", params: { tab: "exception" } } },
      { id: "ex-rules", label: "Exception rules" },
      { id: "ex-history", label: "Comment history" },
    ],
  },
  {
    id: "inbox",
    name: "Reports inbox",
    purpose: "Every report run and file load, threaded like mail.",
    tasks: [
      { id: "ib-all", label: "All reports", to: { slug: "reports-inbox", params: { tab: "all" } } },
      { id: "ib-files", label: "File loads", to: { slug: "reports-inbox", params: { tab: "processing" } } },
      { id: "ib-post", label: "Post-trade uploads", to: { slug: "reports-inbox", params: { tab: "posttrade" } } },
      { id: "ib-reg", label: "Regulatory packs", to: { slug: "reports-inbox", params: { tab: "regulatory" } } },
    ],
    // The signal is worked out from the inbox's own threads on the page.
  },
  {
    id: "peer",
    name: "Peer & counterparties",
    purpose: "Compare with the anonymised peer group and your LPs.",
    tasks: [
      { id: "pe-rank", label: "Peer ranking" },
      { id: "pe-score", label: "Counterparty scorecards" },
      { id: "pe-algo", label: "Algo wheel" },
    ],
  },
];

export const AREA_BY_ID = Object.fromEntries(AREAS.map((a) => [a.id, a])) as Record<AreaId, Area>;

/* ------------------------------------------------------------------ *
 * Items
 * ------------------------------------------------------------------ */

export const TYPE_LABEL: Record<ItemType, string> = {
  estimate: "Estimate",
  analysis: "Analysis",
  report: "Report",
  exception: "Exception run",
  upload: "Upload",
  scorecard: "Scorecard",
};

export const ITEMS: Item[] = [
  {
    id: "it-est-eurusd",
    name: "EURUSD 250M · TWAP vs risk transfer",
    type: "estimate",
    area: "pretrade",
    context: "FX spot · Draft, not saved",
    progress: { done: 2, total: 3, label: "strategies priced" },
  },
  {
    id: "it-exc-spread",
    name: "Spread cost outliers · 23 Oct",
    type: "exception",
    area: "exceptions",
    context: "FX · 42 trades over 10 bps",
    inbox: "e-spread",
    progress: { done: 24, total: 42, label: "reviewed" },
  },
  { id: "it-ana-monthly", name: "Monthly cost by counterparty", type: "analysis", area: "posttrade", context: "FX · Oct 2026" },
  { id: "it-ana-slip", name: "Slippage vs arrival, G10", type: "analysis", area: "posttrade", context: "FX · Last 90 days" },
  { id: "it-rep-board", name: "Best execution committee pack", type: "report", area: "inbox", context: "All assets · Quarterly", inbox: "r-committee" },
  { id: "it-rep-daily", name: "Daily FX cost summary", type: "report", area: "inbox", context: "FX · Every day 07:00", inbox: "a-cost" },
  { id: "it-score-lp", name: "LP scorecard · Top 12", type: "scorecard", area: "peer", context: "FX · Rolling 6M" },
  { id: "it-peer-rank", name: "Peer ranking · Forwards", type: "analysis", area: "peer", context: "FX forwards · Q3 2026" },
  { id: "it-up-fwd", name: "FX forwards · October", type: "upload", area: "inbox", context: "fx_forwards_oct.csv · Processing", inbox: "t-fwd" },
  { id: "it-exc-exec", name: "Execution threshold failures", type: "exception", area: "exceptions", context: "FX · Daily 08:15", inbox: "e-exec" },
  { id: "it-est-gbp", name: "GBPUSD 80M · fixing vs algo", type: "estimate", area: "pretrade", context: "FX spot · Saved" },
  { id: "it-ana-rfq", name: "RFQ hit rate by panel", type: "analysis", area: "posttrade", context: "FX · Last 30 days", owner: "Priya N." },
  { id: "it-up-rates", name: "Rates blotter · 22 Oct", type: "upload", area: "inbox", context: "rates_blotter_2210.xlsx · 41 rows rejected", owner: "J. Patel", inbox: "t-rates" },
  { id: "it-est-usdjpy", name: "USDJPY 120M · forward roll", type: "estimate", area: "pretrade", context: "FX forward · Saved" },
  { id: "it-ana-fixing", name: "WM/R fixing cost", type: "analysis", area: "posttrade", context: "FX · YTD" },
  { id: "it-score-algo", name: "Algo wheel · Oct review", type: "scorecard", area: "peer", context: "FX algos · Oct 2026" },
];

/* ------------------------------------------------------------------ *
 * Personal state: what this person pinned and what they touched.
 * ------------------------------------------------------------------ */

export const DEFAULT_FAVOURITES = [
  "it-ana-monthly",
  "it-rep-daily",
  "it-score-lp",
  "it-ana-slip",
  "it-rep-board",
  "it-est-gbp",
];

export const DEFAULT_VISITS: Visit[] = [
  { itemId: "it-est-eurusd", verb: "edited", ago: 18 },
  { itemId: "it-exc-spread", verb: "commented on", ago: 52 },
  { itemId: "it-ana-rfq", verb: "opened", ago: 95 },
  { itemId: "it-up-fwd", verb: "uploaded", ago: 120 },
  { itemId: "it-ana-monthly", verb: "ran", ago: 60 * 20 },
  { itemId: "it-up-rates", verb: "opened", ago: 60 * 22 },
  { itemId: "it-exc-exec", verb: "commented on", ago: 60 * 26 },
  { itemId: "it-est-usdjpy", verb: "created", ago: 60 * 50 },
  { itemId: "it-ana-fixing", verb: "edited", ago: 60 * 75 },
  { itemId: "it-score-algo", verb: "shared", ago: 60 * 98 },
  { itemId: "it-peer-rank", verb: "opened", ago: 60 * 120 },
];

/** Shown to someone with no history yet: popular starting points. */
export const STARTERS: { itemId: string; why: string }[] = [
  { itemId: "it-ana-monthly", why: "Most opened analysis on your desk" },
  { itemId: "it-rep-daily", why: "Sent to the FX desk every morning" },
  { itemId: "it-score-lp", why: "Used weekly by FX execution" },
];

/* ------------------------------------------------------------------ *
 * Create
 * ------------------------------------------------------------------ */

export const CREATE_OPTIONS: CreateOption[] = [
  {
    id: "new-estimate",
    area: "pretrade",
    type: "estimate",
    label: "Pre-trade estimate",
    hint: "Cost and risk for an order before you send it",
    templates: ["Blank", "Compare TWAP, VWAP and risk transfer", "Fixing vs algo"],
    scopeLabel: "Instrument",
    scopes: ["EURUSD spot", "GBPUSD spot", "USDJPY forward", "EURGBP spot"],
  },
  {
    id: "new-analysis",
    area: "posttrade",
    type: "analysis",
    label: "Post-trade analysis",
    hint: "A saved view of execution cost you can come back to",
    templates: ["Blank", "Cost by counterparty", "Slippage vs arrival", "RFQ hit rate"],
    scopeLabel: "Period",
    scopes: ["Last 30 days", "Last 90 days", "Month to date", "Year to date"],
  },
  {
    id: "new-exception",
    area: "exceptions",
    type: "exception",
    label: "Exception rule",
    hint: "Flag trades that break a threshold, every day",
    templates: ["Blank", "Spread outliers", "Q Best underperformance", "Late fills"],
    scopeLabel: "Asset class",
    scopes: ["FX", "Fixed income", "Equities"],
  },
  {
    id: "new-report",
    area: "inbox",
    type: "report",
    label: "Scheduled report",
    hint: "Run on a schedule and send to a list",
    templates: ["Blank", "Daily digest", "Monthly client pack", "Best execution pack"],
    scopeLabel: "Frequency",
    scopes: ["Daily", "Weekly", "Monthly", "Quarterly"],
  },
  {
    id: "new-scorecard",
    area: "peer",
    type: "scorecard",
    label: "Counterparty scorecard",
    hint: "Rank liquidity providers on cost and fill",
    templates: ["Blank", "Top 12 LPs", "Algo providers"],
    scopeLabel: "Window",
    scopes: ["Rolling 3M", "Rolling 6M", "Rolling 12M"],
  },
  {
    id: "new-upload",
    area: "inbox",
    type: "upload",
    label: "Trade upload",
    hint: "Run post-trade TCA on a file of trades",
    templates: ["CSV with header row", "FIX drop copy", "Excel (first sheet)"],
    // Uploads are tracked in the Reports inbox, so New sends you there.
    opens: { slug: "reports-inbox", params: { tab: "posttrade" } },
    scopeLabel: "Mapping",
    scopes: ["Default mapping", "OMS drop copy", "Custodian file"],
  },
];

/* ------------------------------------------------------------------ *
 * Time helpers
 * ------------------------------------------------------------------ */

export type Bucket = "Today" | "Yesterday" | "Earlier this week" | "Older";

/** "Now" is 10:40; minutes since midnight decide today vs yesterday. */
const MINUTES_TODAY = 10 * 60 + 40;

export function bucketOf(ago: number): Bucket {
  if (ago < MINUTES_TODAY) return "Today";
  if (ago < MINUTES_TODAY + 24 * 60) return "Yesterday";
  if (ago < MINUTES_TODAY + 6 * 24 * 60) return "Earlier this week";
  return "Older";
}

export function agoLabel(ago: number): string {
  if (ago < 1) return "Just now";
  if (ago < 60) return `${Math.round(ago)} min ago`;
  if (ago < MINUTES_TODAY) return `${Math.floor(ago / 60)} h ago`;
  const days = Math.ceil((ago - MINUTES_TODAY) / (24 * 60));
  if (days <= 1) return "Yesterday";
  return `${days} days ago`;
}

export function greeting(): string {
  return "Good morning";
}

/* ------------------------------------------------------------------ *
 * Design notes — shown on the page when "Design notes" is on.
 * Numbers match the markers drawn on each region.
 * ------------------------------------------------------------------ */

export type Principle = { n: number; title: string; body: string; region: string };

export const PRINCIPLES: Principle[] = [
  {
    n: 1,
    region: "Continue",
    title: "Resume before you explore",
    body:
      "The first thing on the page is the single most likely next step: the last unfinished item, with how far through it you are. One item, not a list. Underneath, the Reports inbox shows what needs this person.",
  },
  {
    n: 2,
    region: "Favourites",
    title: "Favourites are chosen; recents are recorded",
    body:
      "Keep the two apart. Never fill favourites automatically. Pin from anywhere an item appears (star), keep the order the person chose, and let them reorder by drag or keyboard. Cap the visible set so it stays a shortlist.",
  },
  {
    n: 3,
    region: "Recently used",
    title: "Recents say what you did, not just what you opened",
    body:
      "Each row carries a verb and time (\"You commented on · 52 min ago\"), grouped by Today / Yesterday / This week. People recall by when and by what they did. Rows can be pinned or removed, and the list can be cleared.",
  },
  {
    n: 4,
    region: "Explore TradeY",
    title: "Signals, not stats",
    body:
      "Areas show a count only when it needs someone (\"18 trades to review\"). No KPIs or charts here: home is a way in, not another dashboard. Numbers that inform rather than prompt belong inside the area.",
  },
  {
    n: 5,
    region: "Explore TradeY",
    title: "Doors open onto tasks",
    body:
      "Each area card links to its three or four most-used tasks, not just the area's landing page. That removes a click for the common case and teaches what the area can do.",
  },
  {
    n: 6,
    region: "New",
    title: "One way to create, the same everywhere",
    body:
      "A single New button lists everything you can make, grouped by area, with the same dialog each time: start point, scope, name. The dialog offers \"Add to favourites\" at the moment of creation, and the new item goes to the top of Recently used.",
  },
  {
    n: 7,
    region: "Search",
    title: "Every destination is three ways in",
    body:
      "Navigation, home and search (⌘K) reach the same places. Search covers areas, tasks, your items and actions such as \"New estimate\". It is a shortcut, never the only route.",
  },
  {
    n: 8,
    region: "Empty states",
    title: "Empty states teach",
    body:
      "A new user has no history. Replace Continue with a short start guide, offer popular items to pin, and say what will appear in Recently used. Switch \"Preview as\" to New user to see it.",
  },
  {
    n: 9,
    region: "Everywhere",
    title: "Undo over confirm",
    body:
      "Unpinning, removing a recent or clearing the list happens at once, with Undo in a toast. Confirmation dialogs are for actions that cannot be reversed.",
  },
  {
    n: 10,
    region: "Everywhere",
    title: "The page remembers",
    body:
      "Favourite order, filters, layout and hidden sections persist per person. A home page that resets itself each visit loses trust quickly.",
  },
  {
    n: 11,
    region: "Reports inbox",
    title: "Home reads the inbox; it doesn't copy it",
    body:
      "Report runs and file loads already live in the Reports inbox, threaded like mail with read state. Home shows the newest few (Needs you / File loads / Unread) using the inbox's own rules, and every row opens the inbox on that thread. One source of truth, so the two never disagree.",
  },
];
