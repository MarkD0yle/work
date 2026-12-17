/* Gallery metadata.
 *
 * The File Gallery (src/pages/gallery.tsx) showcases every page in the app as
 * a thumbnail card — Dribbble / Pinterest style. Each page needs a short
 * description, a few filter tags, and a visual "motif" used to draw an
 * abstract thumbnail (we have no real screenshots, so each card paints a
 * stylised preview hinting at the page's shape).
 *
 * Pages are auto-discovered, so anything missing here falls back to a sane
 * default derived from its section — new files still get a card. */

export type Motif =
  | "grid"
  | "chart"
  | "heatmap"
  | "form"
  | "calendar"
  | "flow"
  | "treemap"
  | "panel"
  | "ribbon";

export type GalleryMeta = {
  description: string;
  tags: string[];
  motif: Motif;
};

/* Per-section accent — drives the thumbnail gradient and the section pill. */
export type Accent = { from: string; to: string };

export const SECTION_ACCENT: Record<string, Accent> = {
  operations: { from: "#6366f1", to: "#3b82f6" }, // indigo → blue
  risk: { from: "#f43f5e", to: "#f59e0b" }, // rose → amber
  trading: { from: "#10b981", to: "#14b8a6" }, // emerald → teal
  forms: { from: "#8b5cf6", to: "#d946ef" }, // violet → fuchsia
  wealth: { from: "#f59e0b", to: "#059669" }, // amber → emerald
  patterns: { from: "#06b6d4", to: "#6366f1" }, // cyan → indigo
  library: { from: "#171717", to: "#525252" }, // neutral
  processing: { from: "#0ea5e9", to: "#22d3ee" }, // sky → cyan
  pitch: { from: "#0ea5e9", to: "#22c55e" }, // sky → green
  dashboards: { from: "#0f766e", to: "#4f46e5" }, // teal → indigo
  other: { from: "#64748b", to: "#475569" }, // slate
};

export function accentForSection(section: string): Accent {
  return SECTION_ACCENT[section] ?? SECTION_ACCENT.other;
}

/* Reasonable default motif per section, used for unmapped pages. */
const DEFAULT_MOTIF: Record<string, Motif> = {
  operations: "panel",
  risk: "chart",
  trading: "grid",
  forms: "form",
  wealth: "panel",
  patterns: "panel",
  library: "grid",
  processing: "flow",
  pitch: "flow",
  dashboards: "chart",
  other: "panel",
};

export const GALLERY_META: Record<string, GalleryMeta> = {
  // Claim Processing
  "div-claim-automation": {
    description:
      "Interactive dividend-processing prototype: rules, maker-checker approvals, events, entitlements and claims wired end-to-end.",
    tags: ["prototype", "workflow", "maker-checker"],
    motif: "flow",
  },

  // Operations
  "data-processing-hub": {
    description:
      "Support console for daily FMR, MDM and MRD loads: status and failed counts by source, an AG Grid of records, plain-language failure details, and replay of a whole file or load with tracked progress.",
    tags: ["monitoring", "data loads", "support", "ag-grid", "replay"],
    motif: "grid",
  },
  "ops-overview": {
    description:
      "Operational control tower rolling up pipelines and monitors into one situational view.",
    tags: ["overview", "monitoring", "ops"],
    motif: "panel",
  },
  oversight: {
    description:
      "Supervisory oversight dashboard that aggregates desk health for management sign-off.",
    tags: ["oversight", "dashboard", "management"],
    motif: "panel",
  },
  "my-queue": {
    description:
      "Your personal action queue — red and amber monitors that are unowned or acked by you.",
    tags: ["queue", "ops", "actions"],
    motif: "grid",
  },
  "nav-signoff": {
    description:
      "NAV review and sign-off workflow with staged approvals and an audit trail.",
    tags: ["nav", "sign-off", "approval"],
    motif: "form",
  },
  reconciliation: {
    description:
      "Reconciliation workspace that matches and explains breaks across upstream sources.",
    tags: ["recon", "breaks", "matching"],
    motif: "grid",
  },
  "trade-investigation": {
    description:
      "Investigate a trade end to end with a forensic timeline and contextual evidence.",
    tags: ["investigation", "forensic", "trades"],
    motif: "flow",
  },
  "payments-center": {
    description:
      "Payments processing center with release queues, approvals and exception handling.",
    tags: ["payments", "queues", "approvals"],
    motif: "flow",
  },
  "corp-actions": {
    description:
      "Corporate actions tracker covering election windows, entitlements and impacts.",
    tags: ["corp actions", "events", "elections"],
    motif: "flow",
  },
  "settlement-timeline": {
    description:
      "Settlement lifecycle laid out as a timeline from trade capture through to settle.",
    tags: ["settlement", "timeline", "lifecycle"],
    motif: "flow",
  },

  // Risk & Exposure
  "credit-exposure": {
    description:
      "Credit exposure dashboard with limits, utilisation and trend lines by counterparty.",
    tags: ["credit", "exposure", "limits"],
    motif: "chart",
  },
  "counterparty-360": {
    description:
      "A single pane on a counterparty — exposure, limits and recent activity together.",
    tags: ["counterparty", "profile", "360"],
    motif: "panel",
  },
  "limit-monitor": {
    description:
      "Real-time limit monitoring with utilisation bars and breach alerting.",
    tags: ["limits", "alerts", "real-time"],
    motif: "chart",
  },
  "stress-scenarios": {
    description:
      "Run stress scenarios and read the P&L impact across portfolios side by side.",
    tags: ["stress", "scenarios", "p&l"],
    motif: "chart",
  },
  "exposure-treemap": {
    description:
      "Treemap of exposure concentration, sized by counterparty and grouped by sector.",
    tags: ["treemap", "concentration", "exposure"],
    motif: "treemap",
  },
  oprisk: {
    description:
      "Operational risk register tracking incidents, controls and residual ratings.",
    tags: ["op risk", "incidents", "controls"],
    motif: "grid",
  },
  "xva-desk": {
    description:
      "XVA desk view of CVA / DVA / FVA charges across netting sets and portfolios.",
    tags: ["xva", "derivatives", "valuation"],
    motif: "chart",
  },

  // Trading & Liquidity
  blotter: {
    description:
      "High-density trade blotter with live status, sortable columns and inline drilldown.",
    tags: ["ag-grid", "trades", "live"],
    motif: "grid",
  },
  "devextreme-blotter": {
    description:
      "Cross-asset execution blotter on DevExtreme DataGrid — banded columns, master detail and live prints.",
    tags: ["devextreme", "trades", "live"],
    motif: "grid",
  },
  "tca-execution": {
    description:
      "Transaction cost analysis benchmarking execution quality against arrival and VWAP.",
    tags: ["tca", "execution", "benchmarks"],
    motif: "chart",
  },
  "tradey-home": {
    description:
      "A personal TradeY start page: continue where you left off, favourites and recents, area doors with top tasks, one New menu and ⌘K.",
    tags: ["tradey", "home", "favourites", "navigation"],
    motif: "panel",
  },
  "tradey-exceptions": {
    description:
      "Visual uplift of the TradeY exception reports — a scannable report list plus a KPI-led results view with one sign convention.",
    tags: ["tca", "exceptions", "best-execution", "redesign"],
    motif: "chart",
  },
  "reports-inbox": {
    description:
      "TradeY reports as a mail-style inbox: each report definition is a thread of runs, with exceptions, post-trade uploads, regulatory packs and the processing jobs they depend on.",
    tags: ["tradey", "reports", "inbox", "scheduling"],
    motif: "panel",
  },
  "liquidity-ladder": {
    description:
      "Liquidity ladder bucketed by maturity and currency, with cumulative gap.",
    tags: ["liquidity", "ladder", "maturity"],
    motif: "chart",
  },
  "repo-financing": {
    description:
      "Repo financing book showing rates, haircuts and the collateral behind each trade.",
    tags: ["repo", "financing", "collateral"],
    motif: "chart",
  },
  "collateral-optimizer": {
    description:
      "Optimise collateral allocation across agreements under eligibility constraints.",
    tags: ["collateral", "optimisation", "eligibility"],
    motif: "chart",
  },
  ccymgmt: {
    description:
      "Currency management workspace for FX rates, positions and exposure.",
    tags: ["fx", "currency", "positions"],
    motif: "panel",
  },
  heatmap: {
    description:
      "Interactive exception heatmap across time of day and category, with drilldown.",
    tags: ["heatmap", "exceptions", "drilldown"],
    motif: "heatmap",
  },
  "tracs-heatmap": {
    description:
      "TRACS exception heatmap surfacing hotspots by stage and time window.",
    tags: ["heatmap", "tracs", "hotspots"],
    motif: "heatmap",
  },

  // Forms & Flows
  "client-onboarding": {
    description:
      "Multi-step client onboarding wizard with inline validation and a review step.",
    tags: ["onboarding", "wizard", "kyc"],
    motif: "form",
  },
  "counterparty-onboarding": {
    description:
      "Counterparty onboarding with document checks and a structured approval path.",
    tags: ["onboarding", "documents", "approval"],
    motif: "form",
  },
  "fund-connect": {
    description:
      "Client onboarding form with Excel import, a maker-checker state machine and a field-level audit trail.",
    tags: ["import", "review", "audit", "forms"],
    motif: "form",
  },
  "fund-connect-2": {
    description:
      "Primary-market ETF register with the creation flow behind it: upload wizard, reject-with-comments loop, delta review, effective-date activation.",
    tags: ["grid", "import", "review", "workflow"],
    motif: "grid",
  },
  "ete-fund-configuration": {
    description:
      "Fund Connect 2 workspace that configures an ETE fund around its hierarchy: Order Types first, Settlement Periods T+0 to T+5 inside each one, a docked editor instead of nested modals, and a review of errors, warnings and before/after changes with maker-checker approval.",
    tags: ["configuration", "order types", "settlement", "review", "workflow", "forms"],
    motif: "form",
  },
  "accordion-modal-forms": {
    description:
      "Accordion form whose section opens a 50+ radio modal and saves it back as an inline entry — three treatments: grouped list, paged questionnaire, matrix. Plus four ways to avoid a modal on a modal: inline row editor, docked side panel, drill-in view, and a spreadsheet-import review with an attention queue and field × class matrix.",
    tags: ["accordion", "modal", "radio", "forms", "side panel", "drill-in", "import"],
    motif: "form",
  },
  "sign-up": {
    description: "Account sign-up flow with password rules and field validation.",
    tags: ["sign-up", "auth", "validation"],
    motif: "form",
  },
  settings: {
    description: "Application settings and preferences grouped into clear sections.",
    tags: ["settings", "preferences", "config"],
    motif: "form",
  },

  // FI Terminal — five linked, Bloomberg-style fixed income screens
  "fi-credit-heatmap": {
    description:
      "Credit spread heat map: sector × tenor by OAS, 1D/1W/1M change or 3M z-score, with top movers and a bucket drill-down that hands any bond to the RFQ.",
    tags: ["fixed income", "credit", "heatmap", "terminal"],
    motif: "heatmap",
  },
  "fi-rfq-ticket": {
    description:
      "Multi-dealer RFQ: buy or sell a corporate bond in competition with up to five dealers, live quote stack against a countdown, lift/hit best, trade confirmation.",
    tags: ["fixed income", "rfq", "execution", "terminal"],
    motif: "panel",
  },
  "fi-bond-ticket": {
    description:
      "Bond order ticket with linked price ↔ yield ↔ spread, fund allocation, trade economics, blocking pre-trade checks and a two-step confirm.",
    tags: ["fixed income", "order ticket", "pre-trade", "terminal"],
    motif: "form",
  },
  "fi-bwic": {
    description:
      "BWIC list sale: 14 lines × 6 dealers bid grid shaded against mark, best/cover per line, reserve rule with PM override, dealer scorecard and award.",
    tags: ["fixed income", "bwic", "list trading", "terminal"],
    motif: "heatmap",
  },
  "fi-rates-rv": {
    description:
      "Treasury relative value: fitted curve with rich/cheap residuals, curve-spread heat matrix, butterflies, and a DV01-neutral switch builder.",
    tags: ["fixed income", "rates", "relative value", "terminal"],
    motif: "chart",
  },

  // FI Studio — the same five screens, friendly and plain-spoken (shared model)
  "fi-studio-credit-map": {
    description:
      "Friendly credit heat map: a plain-English take on today's moves, sector × maturity spreads, a bucket that explains itself, and Buy / Sell / Order on every bond.",
    tags: ["fixed income", "credit", "heatmap", "studio"],
    motif: "heatmap",
  },
  "fi-studio-rfq": {
    description:
      "Get quotes in four steps: choose a bond, pick dealers, watch quotes slide in against a countdown ring with the best price called out, then trade.",
    tags: ["fixed income", "rfq", "execution", "studio"],
    motif: "panel",
  },
  "fi-studio-ticket": {
    description:
      "Order ticket that reads your order back as a sentence, links price, yield and spread side by side, and turns pre-trade checks into a checklist.",
    tags: ["fixed income", "order ticket", "pre-trade", "studio"],
    motif: "form",
  },
  "fi-studio-bwic": {
    description:
      "Sell a list: countdown and proceeds up front, every bid tinted against our mark with stars for the best, Sell / Keep switches and a dealer scorecard.",
    tags: ["fixed income", "bwic", "list trading", "studio"],
    motif: "heatmap",
  },
  "fi-studio-rv": {
    description:
      "Curve ideas: which Treasuries look cheap or rich, stretched curve spreads and butterflies, and a switch builder that keeps rate risk the same.",
    tags: ["fixed income", "rates", "relative value", "studio"],
    motif: "chart",
  },

  // Global Markets — trade lifecycle
  "gm-rfq-inbox": {
    description:
      "Sales & origination — an RFQ inbox with client tiering and a live quote composer for the incoming enquiry.",
    tags: ["rfq", "sales", "pre-trade", "lifecycle"],
    motif: "panel",
  },
  "gm-pretrade-checks": {
    description:
      "Pre-trade controls — a gate rail of credit, limit and compliance checks that must clear before an order releases.",
    tags: ["compliance", "limits", "pre-trade", "lifecycle"],
    motif: "form",
  },
  "gm-execution-desk": {
    description:
      "Execution — a dark desk terminal with order ticket, market depth and a live prints tape.",
    tags: ["execution", "depth", "orders", "lifecycle"],
    motif: "grid",
  },
  "gm-trade-capture": {
    description:
      "Capture & booking — trades flowing across an enrichment pipeline board, with exceptions pulled out for repair.",
    tags: ["booking", "enrichment", "exceptions", "lifecycle"],
    motif: "flow",
  },
  "gm-confirmation-matching": {
    description:
      "Confirmation — a field-by-field match of our record against the counterparty's, mismatches called out for action.",
    tags: ["confirmation", "matching", "affirmation", "lifecycle"],
    motif: "grid",
  },
  "gm-clearing-margin": {
    description:
      "Clearing — CCP submission lanes with novation status and the margin calls each clearing house is asking for.",
    tags: ["clearing", "ccp", "margin", "lifecycle"],
    motif: "flow",
  },
  "gm-settlement-fails": {
    description:
      "Settlement — a fails workbench with ageing buckets, CSDR penalty accrual and a resolution rail per fail.",
    tags: ["settlement", "fails", "csdr", "lifecycle"],
    motif: "grid",
  },
  "gm-asset-servicing": {
    description:
      "Asset servicing — a fortnight schedule of coupons, dividends and rate resets across the book, with event detail.",
    tags: ["coupons", "dividends", "resets", "lifecycle"],
    motif: "calendar",
  },
  "gm-lifecycle-events": {
    description:
      "In-life events — a trade's amendments, novations and compression runs on one audit timeline with before/after deltas.",
    tags: ["novation", "compression", "audit", "lifecycle"],
    motif: "flow",
  },
  "gm-maturity-roll": {
    description:
      "Maturity — an expiry horizon board of positions rolling off, each with a roll, exercise or expire decision.",
    tags: ["maturity", "expiry", "roll", "lifecycle"],
    motif: "chart",
  },

  // Wealth & Clients
  "client-overview": {
    description:
      "Advisor's book at a glance — households, AUM, net new money and who's due a review.",
    tags: ["clients", "overview", "advisory"],
    motif: "panel",
  },
  "portfolio-performance": {
    description:
      "Time-weighted returns against benchmark, period table, monthly grid and attribution.",
    tags: ["performance", "returns", "benchmark"],
    motif: "chart",
  },
  "wealth-summary": {
    description:
      "Household net-worth statement — assets versus liabilities with a balance-sheet breakdown.",
    tags: ["wealth", "net worth", "balance sheet"],
    motif: "panel",
  },
  "asset-allocation": {
    description:
      "Current versus target allocation with drift bands and suggested rebalancing trades.",
    tags: ["allocation", "rebalance", "drift"],
    motif: "treemap",
  },
  "financial-goals": {
    description:
      "Goal-based planning — funding progress, projections and on-track status per goal.",
    tags: ["goals", "planning", "projection"],
    motif: "chart",
  },

  "highcharts-gallery": {
    description:
      "Ten Highcharts types over one trading book — drilldown columns, stacked area, bubbles, heatmap, treemap, sankey, gauge, radar, waterfall and candlestick, each with its own controls.",
    tags: ["highcharts", "charts", "interactive", "analytics"],
    motif: "chart",
  },

  // Patterns & Tools
  "pattern-library": {
    description:
      "The shared pattern library: 22 patterns extracted from ~100 screens, each with rules, sources and a live demo.",
    tags: ["patterns", "design system", "components"],
    motif: "grid",
  },
  "pattern-gallery": {
    description:
      "A live harness wiring the reusable UI patterns — grid, context panel and modal.",
    tags: ["patterns", "components", "ui"],
    motif: "panel",
  },
  "brief-builder": {
    description:
      "Pick a base screen, patterns and house rules, and copy one prompt your AI assistant can follow.",
    tags: ["tool", "ai", "prompt"],
    motif: "form",
  },
  "drift-radar": {
    description:
      "Which screens have drifted from the design rules: rounded corners, hex colours and inline styles, with a fix prompt for each.",
    tags: ["tool", "ai", "design system"],
    motif: "grid",
  },
  "demo-reel": {
    description:
      "Queue up screens and play them full screen for a stakeholder walk-through.",
    tags: ["tool", "demo", "presentation"],
    motif: "flow",
  },
  "side-by-side": {
    description:
      "Two screens next to each other at the same scale, for comparing variants.",
    tags: ["tool", "compare", "review"],
    motif: "panel",
  },
  "whats-new": {
    description:
      "Every feature note and new screen, newest first, with a guided tour of the latest.",
    tags: ["tool", "changelog", "tour"],
    motif: "calendar",
  },
  "pattern-atlas": {
    description:
      "Explore every pattern three ways — Pinterest-style masonry, section boards and a keyboard-friendly list, with search, sort, tag facets and a recently-added rail.",
    tags: ["explorer", "gallery", "navigation"],
    motif: "treemap",
  },
  "right-panel-patterns": {
    description:
      "Ten contextual right panels from across global markets — ticket, tabs, triage, live depth, copilot and more.",
    tags: ["patterns", "panel", "trading", "ui"],
    motif: "panel",
  },
  "left-sidebar-patterns": {
    description:
      "Ten left sidebars for one fund services platform — grouped, rail, tree, fund scope, NAV cycle, work queue, search, terminal and role.",
    tags: ["patterns", "navigation", "sidebar", "fund-ops"],
    motif: "panel",
  },
  "ribbon-patterns": {
    description:
      "An Excel-style ribbon with Linear's restraint — contextual tabs for column, rows and chart, key tips, command search, folding groups and three densities.",
    tags: ["patterns", "toolbar", "ribbon", "ui"],
    motif: "ribbon",
  },
  "advanced-filter": {
    description:
      "AG Grid Enterprise's own Advanced Filter, restyled — expression bar in the toolbar, builder docked as a side panel, saved filters as filter models.",
    tags: ["patterns", "ag-grid", "filter", "fund-ops"],
    motif: "grid",
  },
  "ai-assistant": {
    description:
      "AI chat for a wealth desk — floating, docked or full screen, with guiding prompts, inline charts and tables, cited sources and a context panel.",
    tags: ["patterns", "ai", "chat", "panel"],
    motif: "panel",
  },
  "order-config-patterns": {
    description:
      "One accordion, table and add-dropdown with a three-part form, shown four ways — modal on modal, side panel, inline row and drill-in.",
    tags: ["patterns", "forms", "panel", "ui"],
    motif: "form",
  },
  "github-cheatsheet": {
    description:
      "Handy reference of the Git and GitHub commands you reach for most often.",
    tags: ["git", "reference", "cheatsheet"],
    motif: "grid",
  },
  "date-picker-business-day": {
    description:
      "Business-day date picker that honours holiday calendars when stepping dates.",
    tags: ["date", "calendar", "component"],
    motif: "calendar",
  },
  "date-picker-settlement": {
    description: "Settlement-date picker with T+n logic baked into the selection.",
    tags: ["date", "settlement", "component"],
    motif: "calendar",
  },
  "date-picker-range": {
    description:
      "Range date picker with presets and a dual-month view for quick spans.",
    tags: ["date", "range", "component"],
    motif: "calendar",
  },
  "kpi-trend-patterns": {
    description:
      "Three ways to show a KPI's trend: sparklines with a usual range, target tracks, and a breakdown of what drove the change.",
    tags: ["stats", "kpi", "trend", "component"],
    motif: "chart",
  },

  // Dashboards
  "loan-book-health": {
    description:
      "Retail lending book health: vintage delinquency curves, a roll-rate matrix and DPD buckets, filtered from a facet rail.",
    tags: ["dashboard", "lending", "credit risk", "delinquency"],
    motif: "chart",
  },
  "aml-alert-operations": {
    description:
      "Transaction-monitoring operations, from alert funnel to SAR, with backlog ageing, scenario productivity and a bulk-action investigator queue.",
    tags: ["dashboard", "aml", "compliance", "queue"],
    motif: "flow",
  },
  "fraud-control-room": {
    description:
      "Dark, live card-fraud wall: ticking counters, fraud bps against baseline, an hour-by-merchant heatmap and a streaming decision feed.",
    tags: ["dashboard", "fraud", "payments", "live"],
    motif: "heatmap",
  },
  "capital-adequacy": {
    description:
      "Regulatory capital report: ratios against the requirement stack, a CET1 bridge, RWA by business and leverage and liquidity trends.",
    tags: ["dashboard", "capital", "regulatory", "basel"],
    motif: "chart",
  },
  "claims-reserving": {
    description:
      "Insurance claims and reserving by line of business, around a chain-ladder loss triangle, combined ratio and a large-loss register.",
    tags: ["dashboard", "insurance", "reserving", "claims"],
    motif: "grid",
  },
  "fund-flows": {
    description:
      "Asset-manager distribution bento: net-flow hero, channel-to-asset-class sankey, flows by fund and the biggest client moves.",
    tags: ["dashboard", "asset management", "flows", "distribution"],
    motif: "flow",
  },
  "private-markets": {
    description:
      "LP commitments monitor: fund list to detail, J-curve cash flows, TVPI split into DPI and RVPI, and vintage quartile ranking.",
    tags: ["dashboard", "private equity", "commitments", "irr"],
    motif: "panel",
  },
  "fixed-income-portfolio": {
    description:
      "Bond portfolio against benchmark: yield curve with holdings, key-rate duration tilts and a cross-filtered holdings grid.",
    tags: ["dashboard", "fixed income", "duration", "ag-grid"],
    motif: "grid",
  },
  "climate-portfolio": {
    description:
      "Net-zero scorecard: implied temperature rise, decarbonisation pathway against target, financed-emissions treemap and an engagement tracker.",
    tags: ["dashboard", "esg", "climate", "emissions"],
    motif: "treemap",
  },
  "keel-next": {
    description:
      "Keel with AI in the work: notes on blotter rows, forms filled from a confirmation or earlier trades, and the next step suggested at the foot of the screen.",
    tags: ["operations", "accounting", "ai-first", "blotter"],
    motif: "panel",
  },
  ledgerline: {
    description:
      "Ledgerline investment accounting workbench: transaction blotter, bulk actions as jobs, period close, exceptions, approvals and price review, on a mock engine that runs in the browser.",
    tags: ["operations", "accounting", "workbench", "grid"],
    motif: "panel",
  },
  harbor: {
    description:
      "Harbor desktop shell: one sign-in, dockable workspaces and shared context across pre-trade, FX execution, post-trade, TCA, cash, payments and research apps.",
    tags: ["trading", "shell", "interop", "workspace"],
    motif: "panel",
  },
  "execution-analytics": {
    description:
      "Execution analytics platform redesign: rail and fixed-toolbar shell, light/dark tokens, shared table and chart panel, eight screens.",
    tags: ["dashboard", "execution", "tca", "design system"],
    motif: "panel",
  },
  "var-backtesting": {
    description:
      "VaR backtest over 250 days: P&L against VaR with exceptions, the Basel traffic light, desk small multiples and an exception log.",
    tags: ["dashboard", "market risk", "var", "backtesting"],
    motif: "chart",
  },
  "banking-book-rate-risk": {
    description:
      "IRRBB workbench: six Basel shocks against the 15% outlier test, gap ladder, NII vs base by month, ΔEVE waterfall, live behavioural sliders, hedges and limits.",
    tags: ["dashboard", "irrbb", "alm", "treasury"],
    motif: "chart",
  },
  "mortgage-pipeline": {
    description:
      "Mortgage origination stage board: six chevron stages against SLA, cohort funnel and heatmap, completions pacing, introducer league and an ageing case list.",
    tags: ["dashboard", "mortgages", "origination", "pipeline"],
    motif: "flow",
  },
  "settlement-fails": {
    description:
      "Intraday settlement fails console: fails by root cause, CSDR penalties by market, a counterparty × age heatmap that scopes an AG Grid blotter with bulk actions.",
    tags: ["dashboard", "custody", "settlement", "ag-grid"],
    motif: "grid",
  },
  "pension-funding": {
    description:
      "DB pension scheme funding: assets vs liabilities on three bases, the journey plan with a projection fan, LDI hedge gauges and a collateral stress table.",
    tags: ["dashboard", "pensions", "ldi", "funding"],
    motif: "chart",
  },
  "clo-surveillance": {
    description:
      "Six European CLOs: deal rail, capital stack, OC/IC bullets, quality tests, industry treemap, CCC trend and the next payment-date waterfall.",
    tags: ["dashboard", "clo", "structured credit", "surveillance"],
    motif: "panel",
  },

  // Sales & Pitch
  "pitch-builder": {
    description:
      "Build a client pitch section by section, with internal data auto-gathered, an AI reviewer scoring each section, and a full-pitch grade before you save it.",
    tags: ["pitch", "sales", "ai review"],
    motif: "flow",
  },
  "pitch-library": {
    description:
      "Every pitch saved from the Pitch Builder, browsable with its grade — open one to see the full compiled report.",
    tags: ["pitch", "library", "grading"],
    motif: "panel",
  },
};

/* Metadata for a slug, falling back to a section-derived default so every
 * auto-discovered page gets a usable card. */
export function metaForSlug(slug: string, section: string): GalleryMeta {
  const found = GALLERY_META[slug];
  if (found) return found;
  return {
    description: "A page in this workspace. Open it to explore.",
    tags: [section],
    motif: DEFAULT_MOTIF[section] ?? "panel",
  };
}
