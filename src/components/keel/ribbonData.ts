/* Keel — ribbon content: the global tabs, one contextual tab per screen
 * type, and what each command's menu holds. Commands, groups and their order
 * follow the reference; see SCREENS.md, "Appendix: ribbon commands". */

import {
  Activity, AppWindow, Archive, ArrowLeftRight, Award, BadgeCheck, Banknote, BookMarked, BookOpen, Boxes, Briefcase, Building, Building2,
  Cable, Calculator, CalendarClock, CalendarDays, ChartColumn, ChartLine, CircleCheck, CircleDollarSign, ClipboardCheck, Clock, Coins,
  Columns3, Contact, Copy, Database, Download, Ellipsis, Expand, Eye, FileChartColumn, FileInput, FilePlus2, FileSearch, FileStack,
  FileText, Flag, FolderOpen, FolderTree, Gauge, GitCompare, Globe, HandCoins, Handshake, Hash, History, House, Inbox, KeyRound,
  Landmark, Layers, LayoutTemplate, LifeBuoy, Link2, ListChecks, ListTree, LockOpen, LogIn, Mail, MapPin, Network, PenLine,
  Percent, PiggyBank, Plug, Printer, Radio, Receipt, ReceiptText, Repeat, Rss, Scale, ScanSearch, ScrollText, Search, Send, Server,
  Settings2, Shield, ShieldCheck, Sigma, SlidersHorizontal, Split, Stamp, Star, StickyNote, Table2, Tags, Target, Trash2, TrendingUp,
  TriangleAlert, Umbrella, Undo2, User, UserCog, Users, UsersRound, Wallet, Workflow,
  type LucideIcon,
} from "lucide-react";
import type { ViewKind } from "./types";

/** One entry of a command's menu. A plain string is an item with no screen
 *  behind it yet. `id` runs that command. `items` opens a submenu. */
export type MenuNode = string | { label: string; id?: string; items?: MenuNode[] };

export type Cmd = {
  id: string;
  label: string;
  icon: LucideIcon;
  /** The command opens a menu. An empty list keeps the arrow where the items are not known. */
  menu?: MenuNode[];
  primary?: boolean;
  /** Not available: shown, never enabled. */
  off?: boolean;
};
export type Toggle = { id: string; label: string; toggle: true };
/** A set of related commands shown as one dropdown button. */
export type Stack = { label: string; icon: LucideIcon; stack: (Cmd | Toggle)[] };
type Item = Cmd | Stack;
type Group = { label: string; items: Item[] };

const c = (id: string, label: string, icon: LucideIcon, extra: Partial<Cmd> = {}): Cmd => ({ id, label, icon, ...extra });
/* A command with no screen behind it. Its id is its label, kept apart from the ids the shell acts on. */
const k = (label: string, icon: LucideIcon, extra: Partial<Cmd> = {}): Cmd => ({ id: `cmd:${label}`, label, icon, ...extra });
const t = (id: string, label: string): Toggle => ({ id, label, toggle: true });
const stack = (label: string, icon: LucideIcon, ...items: Cmd[]): Stack => ({ label, icon, stack: items });

/* ── Menus ────────────────────────────────────────────────────────── */

const sub = (label: string, ...items: MenuNode[]): MenuNode => ({ label, items });
const run = (label: string, id: string): MenuNode => ({ label, id });
const viewNew = (what: string): MenuNode[] => [`View ${what}`, `New ${what}`];
const userFields = (...of: string[]): MenuNode[] => of.map((x) => `${x} User Fields`);

const M = {
  portfolios: [run("View Portfolio", "view-portfolio"), run("New Portfolio", "new-portfolio")],
  issuers: viewNew("Issuer"),
  /* Each security type lists its templates. */
  newSmf: [
    sub("Fixed Income", "Corporate bond", "Treasury note", "Municipal bond", "Floating rate note"),
    sub("Money Market", "Commercial paper", "Certificate of deposit", "Treasury bill"),
    sub("Open Repo", "Open repo", "Open reverse repo"),
    sub("Term Repo", "Term repo", "Term reverse repo"),
    sub("Preferred Stock", "Perpetual preferred", "Redeemable preferred"),
    sub("Common Stock", "Listed equity", "Unlisted equity", "Mutual fund shares"),
    sub("Partnerships", "Limited partnership", "Tax credit partnership"),
    sub("Options", "Equity option", "Bond option", "FX option"),
    sub("Futures", "Bond future", "Index future", "Currency future"),
    sub("TBA", "TBA 15-year", "TBA 30-year"),
    sub("Swaps", "Interest rate swap", "Cross-currency swap", "Credit default swap", "Total return swap"),
    sub("Swaptions", "Payer swaption", "Receiver swaption"),
    sub("Bank Loan Facility", "Term loan", "Revolving facility"),
    sub("Securities Lending", "Loan against cash", "Loan against securities"),
    sub("Mortgage Loan", "Commercial fixed rate", "Commercial floating rate", "Residential 30-year"),
  ],
  newTa: [
    run("Security", "new-security-ta"), "Swaps", "FRA", sub("Fee Income", "Security", "Commitment", "Credit Facility / Shelf Instrument"),
    "Manager Cash", "Mortgage Loan", "Shareholder", "FX Forwards", "Cash", "Add Link",
  ],
  history: [run("Transaction History", "history"), "Income Transaction History", "Consolidated Transaction History"],
  external: ["Custodian portal", "Pricing vendor terminal", "Document vault"],
  issueClass: ["Issue Classification", "Issue Group"],
  issuerClass: ["Issuer Classification", "Issuer Group"],
  calculators: ["Context Sensitive", "MBS", "Corporate Bond", "Accrued Income"],
  projectors: [
    "Amortization", "Swap Amortization", "Cash Flow", "Swap Cash Flow", "Prepayment Assumptions", "Regenerated Payments",
    "LIHTC Tax Benefits", "LIHTC Amortization",
  ],
  commitments: viewNew("Commitment"),
  creditShelf: viewNew("Credit Shelf"),
  bankLoan: viewNew("Bank Loan Deal"),
  expander: [run("Expand all panels", "expand-all"), run("Collapse all panels", "collapse-all")],
} satisfies Record<string, MenuNode[]>;

const smfStack: Stack = stack(
  "Security master", FileSearch,
  c("view-smf", "View Security master", FileSearch), c("new-smf", "New Security master", FilePlus2, { menu: M.newSmf }), c("smf-templates", "Security master Templates", LayoutTemplate),
);

/* Global tabs. */
export const TABS: Record<string, Group[]> = {
  Home: [
    {
      label: "View / New",
      items: [
        c("portfolios", "Portfolios", FolderOpen, { menu: M.portfolios }),
        c("issuers", "Issuers", Building2, { menu: M.issuers }),
        smfStack,
        { label: "Transaction", icon: Receipt, stack: [c("view-ta", "View transaction", Receipt), c("new-ta", "New transaction", FilePlus2, { menu: M.newTa })] },
        c("new-report", "New Report Definition", FileChartColumn),
      ],
    },
    {
      label: "Position Analysis",
      items: [
        c("cross-ref", "Cross Reference", ArrowLeftRight),
        c("history", "Transaction History", History, { menu: M.history }),
        c("detail", "Detail Analysis", ScanSearch),
      ],
    },
    { label: "Performance", items: [c("returns", "Security Returns Worksheet", ChartLine)] },
    { label: "Support", items: [c("support", "Support Center", LifeBuoy)] },
    { label: "Tools", items: [c("external", "External Applications", AppWindow, { menu: M.external }), c("quick-find", "Quick Find", Search)] },
  ],
  Securities: [
    {
      label: "Security master",
      items: [
        smfStack,
        { label: "Classifications", icon: Tags, stack: [c("issue-class", "Issue Classifications", Tags, { menu: M.issueClass }), c("secid-types", "Sec ID Types", Tags), c("load-security", "Load Security", Download)] },
      ],
    },
    { label: "Issuer", items: [c("issuers", "Issuers", Building2, { menu: M.issuers }), c("issuer-class", "Issuer Classifications", Layers, { menu: M.issuerClass })] },
    { label: "Calculators", items: [c("calculators", "Calculators", Calculator, { menu: M.calculators })] },
    { label: "Projectors", items: [c("projectors", "Projectors", TrendingUp, { menu: M.projectors })] },
    {
      label: "Private Placements / Bank Loan",
      items: [
        { label: "Commitments", icon: ClipboardCheck, stack: [c("commitments", "Commitments", ClipboardCheck, { menu: M.commitments }), c("credit-shelf", "Credit Shelf", BookOpen, { menu: M.creditShelf })] },
        { label: "Fees and loans", icon: Coins, stack: [c("fee-income", "Fee Income Setup", Coins), c("bank-loan", "Bank Loan Deal", Landmark, { menu: M.bankLoan })] },
      ],
    },
    {
      label: "Reference Data",
      items: [
        { label: "Reference data", icon: Globe, stack: [c("inflation", "Inflation Index Methods", Gauge), c("settlement", "Settlement Methods", Workflow), c("exchanges", "Exchanges", Globe)] },
        c("futures", "Futures Symbols", Boxes),
      ],
    },
    { label: "Customize", items: [c("user-fields", "User Fields Setup", Settings2, { menu: userFields("Securities", "Commitments", "Promise", "Bank Loan Deal", "Issuer") })] },
    { label: "Redenomination", items: [c("redenom", "Redenomination", Repeat, { menu: ["Custody Account Relationship", "Redenomination Processing", "Reverse Redenomination", "Restore Legacy Security master"] })] },
  ],
  Mortgages: [
    {
      label: "Loan master",
      items: [
        stack(
          "Loan master", House,
          k("View Loan master", FileSearch),
          k("New Loan master", FilePlus2, { menu: [sub("Mortgage Loan", "Commercial fixed rate", "Commercial floating rate", "Residential 30-year", "Construction loan")] }),
          k("Loan master Templates", LayoutTemplate),
        ),
        stack("Classifications", Tags, k("Issue Classifications", Tags, { menu: M.issueClass }), k("Loan ID Types", Hash), k("Loan Status History", History)),
      ],
    },
    { label: "Calculators", items: [k("Calculators", Calculator, { menu: ["Accrued Income"] })] },
    { label: "Projectors", items: [k("Projectors", TrendingUp, { menu: ["Amortization", "Cash Flow", "Payoff Data"] })] },
    {
      label: "Contacts",
      items: [k("Contact", Contact, { menu: ["Contact", "View Contact", "Contact Group"] }), k("Data Setup", Database, { menu: ["Look Up Data Setup"] })],
    },
    { label: "Correspondents", items: [k("Correspondents", Handshake)] },
    { label: "Collaterals", items: [k("Collaterals", Shield, { menu: ["Collaterals", "View Collateral", "New Collateral"] }), k("Loan / Collateral", Link2)] },
    { label: "Commitments / Credit Shelf", items: [k("Commitments", ClipboardCheck, { menu: M.commitments }), k("Credit Shelf", BookOpen, { menu: M.creditShelf })] },
    { label: "Account Status", items: [k("Account Status", BadgeCheck)] },
    {
      label: "Customize",
      items: [
        k("User Fields Setup", Settings2, {
          menu: userFields("Mortgage Loan", "Collateral", "Appraisals", "Insurance", "Taxes", "Operating Statement", "Contact", "Commitments", "Promise"),
        }),
      ],
    },
    { label: "Loan Balance", items: [k("Loan Balance", Scale)] },
    { label: "Mortgage Income / Expense", items: [stack("Income / expense", Coins, k("Mortgage Income", Coins), k("Mortgage Expense", ReceiptText))] },
    { label: "Property Type", items: [k("Property Type", Building)] },
    { label: "Price Index", items: [k("Price Index", ChartLine)] },
    { label: "Insurance", items: [stack("Insurance", Umbrella, k("Carrier", Briefcase), k("Insurance Coverage", Umbrella))] },
  ],
  "Market Data": [
    { label: "Market Data", items: [k("Summary", FileText)] },
    {
      label: "Prices",
      items: [
        k("Prices", CircleDollarSign, { menu: ["Price History", "Price Components", "Book Value / Market Value History", "Capital Statement History", "Price Cash Flow Risk"] }),
        k("Quick Pricing", Gauge, { menu: ["Quick Pricing", "Yield Curve Pricing", "Spread Pricing"] }),
        k("Price Setup", SlidersHorizontal, { menu: ["Price Structures", "Price Types", "Valuation Methods"] }),
        stack("Regulatory data", Award, k("NAIC Data", Database), k("OSFI Data", Database), k("Alternate Ratings", Star), k("CM Ratings", Star), k("BSCR Ratings", Star)),
      ],
    },
    {
      label: "Rates",
      items: [
        k("FX Rates", Globe, { menu: ["FX Rates", "FX Period Setup"] }),
        stack(
          "Rates", Percent,
          k("Base Rates", Percent, { menu: ["Base Rate Names", "Base Rates"] }), k("Factors", Sigma), k("Nominal Values", Hash),
          k("Yield Curves", TrendingUp, { menu: ["Yield Curves", "Yield Curve Rates"] }), k("Discount Curves", ChartLine, { menu: ["Discount Curves", "Discount Curve Rates"] }),
        ),
      ],
    },
    { label: "Ratings", items: [k("Ratings", Award, { menu: ["Ratings History", "Ratings Setup", "Mod F Rating Agency Priority"] })] },
    { label: "Statistics", items: [stack("Statistics", ChartColumn, k("Issue Statistics", ChartColumn), k("Equity Statistics", Activity))] },
    {
      label: "Corp / Global Actions",
      items: [
        k("Corp / Global Actions", Repeat, {
          menu: [
            "Corporate Actions Summary",
            sub(
              "New Corporate Action", "Conversion", "Spin Off", "Tax Free Exchange", "Return of Capital", "Tax Free Dividend", "Stock Split",
              "Cash / Stock Dividend", "Stock Rights", "Stock Warrant",
            ),
            "Global Action History",
            "New Global Action",
          ],
        }),
      ],
    },
    {
      label: "Reference Data",
      items: [
        stack(
          "Reference data", Globe,
          k("Countries", MapPin, { menu: ["Countries", "ISO Countries"] }),
          k("Currencies", Coins, { menu: ["Currencies", "ISO Currencies", "Currency Valuation Methods", "Currency Conversions"] }),
          k("Holidays", CalendarDays),
        ),
      ],
    },
    { label: "Setup", items: [k("TBA Settlement Schedule", CalendarClock)] },
    { label: "Price Points History", items: [k("Modified FE/SVO Price Points", Target)] },
    { label: "LEI", items: [k("Legal Entity Identifier", Globe)] },
    { label: "IMR Rates", items: [stack("IMR rates", Percent, k("Tax Class", Tags), k("Tax Rate", Percent), k("Allocation Rates", Split))] },
    { label: "Customize", items: [k("User Fields Setup", Settings2, { menu: userFields("Price") })] },
  ],
  Transactions: [
    { label: "Transaction", items: [c("view-ta", "View transaction", Receipt), c("new-ta", "New transaction", FilePlus2, { menu: M.newTa })] },
    { label: "Hedge Links", items: [k("Link Setup", Link2)] },
    { label: "Variation Margin Processing", items: [k("Futures Margin Processing", Boxes), k("Swaps Margin Processing", ArrowLeftRight)] },
    {
      label: "Managers and Brokers",
      items: [k("Managers", Users), stack("Brokers", Briefcase, k("Brokers", Briefcase), k("Soft Dollar Commitments", HandCoins), k("Imputed Commission Rates", Percent))],
    },
    {
      label: "Fees and Taxes",
      items: [
        k("Transaction Fees", ReceiptText),
        stack("Taxes and rates", Percent, k("Withholding Taxes", Stamp, { menu: ["Based on Rules", "Based on Country"] }), k("Sec Fee Rates", Percent)),
      ],
    },
    {
      label: "Reference Data",
      items: [
        stack(
          "Reference data", ListTree,
          k("Trade Reason", Flag), k("Investment Program", Target), k("Impairment Purpose", TriangleAlert),
          k("NAIC Hedge Risk Types", ShieldCheck), k("Fair Value Transaction Classifications", Tags), k("IPT Classifications", Tags),
        ),
      ],
    },
    { label: "Customize", items: [k("User Fields Setup", Settings2)] },
  ],
  Accounting: [
    {
      label: "Portfolios",
      items: [
        c("portfolios", "Portfolios", FolderOpen, { menu: M.portfolios }),
        stack("Portfolio setup", Settings2, k("STIF Elections", PiggyBank), k("N-Basis Templates", LayoutTemplate), k("Journal Entry Settings", Settings2)),
        k("Portfolio / Bank", Landmark),
        k("Close / Reopen", LockOpen),
        k("Bank Account Close / Reopen", KeyRound),
        k("Edit Closed Period Record", PenLine),
        k("Bases Compare", GitCompare),
      ],
    },
    {
      label: "Flexible Accounting",
      items: [
        k("New Accounting Treatment", FilePlus2),
        k("View Accounting Treatment", BookOpen, {
          menu: ["Stat", "GAAP", "Tax", "IFRS", "Management", "Fair value", "Local GAAP", "Solvency", "Budget", "Regulatory"],
        }),
      ],
    },
    {
      label: "Mutual Funds",
      items: [
        k("Pool", Boxes, { menu: ["Pool Portfolio Setup", "Participant Portfolio Setup", "Pool Reinvestment Structure"] }),
        stack("Fund expenses", Wallet, k("Reinvestment", Repeat), k("Expense Budgeting", Wallet), k("Expense Cap", Gauge)),
        k("Shares", Coins, { menu: ["Share Proof", "Actual Settled Shares"] }),
        k("NAV", Calculator, { menu: ["NAV Initialization", "Calculate NAV"] }),
      ],
    },
    {
      label: "General Ledger",
      items: [stack("Ledger setup", BookMarked, k("Chart of Accounts", ListTree), k("GL Groups", FolderTree), k("GL Columns", Columns3)), k("GL Mapping", Network)],
    },
    { label: "Journal Entries", items: [k("Manual Entries", PenLine), k("Unpost Journal Entries", Undo2)] },
    { label: "Customize", items: [k("User Fields Setup", Settings2)] },
  ],
  "Bank Cash": [
    {
      label: "Cash Application",
      items: [k("Cash Application", Banknote), stack("Cash setup", Settings2, k("Offset Templates", LayoutTemplate), k("Parameter Setup", SlidersHorizontal))],
    },
    {
      label: "Bank Accounts",
      items: [
        k("Bank Accounts", Landmark, { menu: [sub("Cash Accounts", ...viewNew("Cash Account")), sub("Custody Accounts", ...viewNew("Custody Account"))] }),
        stack("Banks", Building2, k("Banks", Building2), k("Bank Account Groups", FolderTree), k("Bank Cash Flow", TrendingUp)),
        k("Portfolio / Bank", Link2),
      ],
    },
    { label: "Manager Cash", items: [stack("Manager cash", Wallet, k("STIF Election", PiggyBank), k("Credit Rates", Percent), k("Purpose", Flag))] },
  ],
  Reports: [
    { label: "Define", items: [k("Report Definition", FileChartColumn, { menu: viewNew("Report Definition") })] },
    {
      label: "Reports Setup",
      items: [
        k("Templates", LayoutTemplate, { menu: [sub("Report Templates", ...viewNew("Report Template")), sub("Export Module Templates", ...viewNew("Export Module Template"))] }),
        k("Printers", Printer),
      ],
    },
    { label: "Report", items: [k("Report Groups", FileStack)] },
    { label: "Links", items: [k("Report portal", Globe, { off: true })] },
  ],
  Interface: [
    { label: "Import", items: [k("Import Browser", Inbox, { menu: ["Cash Data Type", "Other Data Types"] }), k("Load External Data File", FileInput)] },
    {
      label: "Interface Setup",
      items: [
        stack(
          "Interface setup", Plug,
          k("Vendors", Building2, { menu: ["System Vendors", "User Defined Vendors"] }), k("Vendor Data Source", Database),
          k("Price Sources", CircleDollarSign, { menu: ["System Price Sources", "User Defined Price Sources"] }),
          k("Communication Settings", Cable), k("Interface Settings", Settings2),
        ),
      ],
    },
    { label: "Publish / Subscribe", items: [k("Subscriptions", Rss), stack("Delivery", Send, k("Delivery Methods", Send), k("Undeliverable Events", TriangleAlert))] },
  ],
  Servicing: [{ label: "Billing", items: [k("Invoice", ReceiptText, { off: true })] }],
  Administration: [
    {
      label: "User Setup",
      items: [
        k("Users", User, { menu: ["Users", "New User"] }),
        k("Permission Groups", UsersRound, { menu: ["View Permission Group", "New Permission Group", "AD Group Mapping"] }),
      ],
    },
    {
      label: "System Administration",
      items: [
        stack("Groups and blotters", FolderTree, k("Portfolio Groups", FolderTree), k("Generic Security Blotters", Table2)),
        k("View Logon Records", LogIn),
        k("Archive Management", Archive),
      ],
    },
    { label: "Setup", items: [k("External Applications", AppWindow), k("Queues", ListChecks), k("Address Book", Mail)] },
    { label: "Settings", items: [k("System Settings", Server), k("Accounting Settings", Calculator)] },
    { label: "Audit", items: [k("Audit Settings", ShieldCheck), k("Audit Tracking", ScrollText)] },
    { label: "Workgroup", items: [k("Workgroups", Users)] },
    { label: "Data Streaming", items: [k("Data Streaming Settings", Radio)] },
  ],
  Preferences: [{ label: "Preferences", items: [k("User Defaults", UserCog), k("Change Password", KeyRound), k("User Defined Blotters", Table2)] }],
};

/* The security master's tab follows the security's type: every type has the
 * first two groups and the last ones, and its own groups in between. */
function smfGroups(assetClass: string): Group[] {
  const stock = assetClass === "Common Stock";
  const own: Group[] = stock
    ? [
        { label: "Partnership", items: [k("Tax Credit Schedules", CalendarDays, { off: true })] },
        { label: "Equities", items: [k("Equity Statistics", Activity)] },
      ]
    : [
        {
          label: "Fixed Income",
          items: [
            stack(
              "Fixed income", Layers,
              c("tiered", "Tiered cash flows", Layers), c("ext-cf", "External cash flows", Download),
              c("prepayment", "Prepayment", Gauge), c("prepay-assump", "Prepayment assumptions", TrendingUp), c("prepay-types", "Prepayment types", Tags),
              c("impaired-cf", "Impaired cash flow assumptions", ShieldCheck), c("cf-freeze", "Cash flow assumption freeze dates", CalendarDays),
              c("overcoll", "Overcollateralization percentages", Percent),
            ),
          ],
        },
      ];
  return [
    { label: "Display", items: [c("print", "Print", Printer), c("expander", "Expander", Expand, { menu: M.expander })] },
    {
      label: "Security master",
      items: [c("issuer", "Issuer", Building2, { menu: M.issuers }), c("creditor", "View Creditor", User), c("copy-smf", "Copy Security master", Copy), c("ownership", "Percent Ownership", Percent)],
    },
    ...own,
    { label: "Market Data", items: [c("summary", "Summary", FileText)] },
    { label: "Notes", items: [c("notes", "Notes", StickyNote)] },
    { label: "Reference Data", items: [c("futures", "Futures Symbols", Boxes, { off: true })] },
    stock
      ? { label: "Projectors", items: [c("projectors", "Projectors", TrendingUp, { menu: M.projectors, off: true })] }
      : { label: "Tools", items: [c("calculators", "Calculators", Calculator, { menu: M.calculators }), c("projectors", "Projectors", TrendingUp, { menu: M.projectors })] },
  ];
}

/* Contextual tabs — one per screen type. */
export const CONTEXT: Partial<Record<ViewKind, { label: string; groups: Group[] }>> = {
  /* The table owns everything about itself (refresh, export, columns,
   * filters, saved views), so the ribbon keeps only what acts on records. */
  grid: {
    label: "Securities Transactions",
    groups: [
      {
        label: "Transaction",
        items: [
          c("post", "Post", CircleCheck, { primary: true }),
          c("reverse", "Reverse", Undo2),
          c("delete", "Delete", Trash2),
          { label: "More", icon: Ellipsis, stack: [c("view-ta", "View transaction", Receipt), c("review", "Review status", Eye), c("block", "Block transaction", Layers), c("pending-delete", "Pending delete", Clock), c("notes", "Notes", StickyNote)] },
        ],
      },
      {
        label: "Position Analysis",
        items: [c("detail", "Detail Analysis", ScanSearch), c("history", "Transaction History", History, { menu: M.history }), c("cross-ref", "Cross Reference", ArrowLeftRight)],
      },
      { label: "Open", items: [{ label: "Open", icon: FolderOpen, stack: [c("view-smf", "Security master", FileSearch), c("issuer", "Issuer", Building2), c("view-portfolio", "Portfolio", FolderOpen)] }] },
    ],
  },
  detail: {
    label: "Detail Analysis",
    groups: [
      { label: "Display", items: [c("print", "Print", Printer), c("expander", "Expander", Expand, { menu: M.expander })] },
      { label: "Show", items: [{ label: "Show", icon: Eye, stack: [t("unrealized", "Unrealized Gain/Loss"), t("impairment", "Impairment Allowance"), t("analysisInfo", "Analysis Information")] }] },
      { label: "Related", items: [c("view-smf", "View Security master", FileSearch), c("history", "Transaction History", History, { menu: M.history })] },
      { label: "Tools", items: [c("calculators", "Calculators", Calculator, { menu: M.calculators }), c("projectors", "Projectors", TrendingUp, { menu: M.projectors })] },
    ],
  },
  smf: { label: "Security Master", groups: smfGroups("Fixed Income") },
  portfolio: {
    label: "Portfolio",
    groups: [
      { label: "Display", items: [c("print", "Print", Printer), c("expander", "Expander", Expand, { menu: M.expander })] },
      {
        label: "Portfolios",
        items: [
          c("copy-portfolio", "Copy Portfolio", Copy),
          c("portfolio-bank", "Portfolio / Bank", Landmark),
          c("rje-settings", "Journal Entry Settings", Settings2),
          c("bases-compare", "Bases Compare", Scale),
        ],
      },
      {
        label: "Mutual Funds",
        items: [
          {
            label: "Mutual funds",
            icon: Boxes,
            stack: [
              c("pool", "Pool", Boxes), c("reinvestment", "Reinvestment", Repeat), c("shares", "Shares", Coins),
              c("expense-budget", "Expense budgeting", Wallet), c("expense-cap", "Expense cap", Gauge),
              c("nav-init", "NAV initialization", CalendarDays), c("calc-nav", "Calculate NAV", Calculator),
            ],
          },
        ],
      },
      { label: "Identifiers", items: [c("lei", "Legal Entity Identifier", Globe)] },
      { label: "Flexible Accounting", items: [c("acct-treatment", "View Accounting Treatment", BookOpen)] },
    ],
  },
  ta: {
    label: "Transaction",
    groups: [
      { label: "Display", items: [c("print", "Print", Printer), c("expander", "Expander", Expand, { menu: M.expander })] },
      { label: "Transaction", items: [c("view-smf", "Security master", FileSearch), c("view-portfolio", "Portfolio", FolderOpen)] },
      { label: "Options", items: [k("Underlyer Security master", FileSearch, { off: true }), k("Underlyer Issuer", Building2, { off: true })] },
      { label: "Position Analysis", items: [c("history", "Transaction History", History, { menu: M.history })] },
      { label: "Market Data", items: [k("Summary", FileText)] },
      { label: "Notes", items: [c("notes", "Notes", StickyNote)] },
    ],
  },
  history: {
    label: "Transaction History",
    groups: [
      { label: "Display", items: [c("print", "Print", Printer), c("expander", "Expander", Expand, { menu: M.expander })] },
      { label: "Show", items: [{ label: "Show", icon: Eye, stack: [t("realized", "Realized Gain/Loss"), t("acctValues", "Accounting Values"), t("settledCash", "Settled Cash")] }] },
      { label: "Transaction", items: [c("view-ta", "View transaction", Receipt), c("reverse", "Reverse", Undo2, { menu: [] })] },
      { label: "Related", items: [c("view-smf", "View Security master", FileSearch), c("detail", "Detail Analysis", ScanSearch), c("accrued", "Accrued Income", Calculator)] },
    ],
  },
};

export const RIBBON_TABS = Object.keys(TABS);

/** The contextual tab for a screen. `assetClass` picks the security master's groups. */
export function contextTab(kind: ViewKind | undefined, assetClass?: string) {
  const tab = kind ? CONTEXT[kind] : undefined;
  return tab && kind === "smf" && assetClass ? { ...tab, groups: smfGroups(assetClass) } : tab;
}

export function contextLabel(kind: ViewKind | undefined) {
  return kind ? CONTEXT[kind]?.label : undefined;
}

export const RIBBON_CONTEXT_KEY = "__context";
