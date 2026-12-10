/* Keel — ribbon content: the global tabs and one contextual tab per
 * screen type. */

import {
  AppWindow, ArrowLeftRight, Banknote, BookOpen, Boxes, Building2, Calculator, CalendarDays, ChartLine,
  CircleCheck, ClipboardCheck, Clock, Coins, Copy, Download,
  Eye, FileChartColumn, FilePlus2, FileSearch, FileText, FolderOpen, Gauge, Globe, History, Landmark,
  LayoutTemplate, Layers, LifeBuoy, ListFilter, Lock, Percent, Printer, Receipt, Repeat, 
  ScanSearch, Scale, Search, Settings2, ShieldCheck, StickyNote, Tags, Trash2, TrendingUp, Undo2, User,
  Users, Wallet, Workflow, Expand, Ellipsis,
  type LucideIcon,
} from "lucide-react";
import type { ViewKind } from "./types";

export type Cmd = { id: string; label: string; icon: LucideIcon; menu?: boolean; primary?: boolean };
export type Toggle = { id: string; label: string; toggle: true };
/** A set of related commands shown as one dropdown button. */
export type Stack = { label: string; icon: LucideIcon; stack: (Cmd | Toggle)[] };
type Item = Cmd | Stack;
type Group = { label: string; items: Item[] };

const c = (id: string, label: string, icon: LucideIcon, extra: Partial<Cmd> = {}): Cmd => ({ id, label, icon, ...extra });
const t = (id: string, label: string): Toggle => ({ id, label, toggle: true });

/* Global tabs. */
export const TABS: Record<string, Group[]> = {
  Home: [
    {
      label: "View / New",
      items: [
        c("portfolios", "Portfolios", FolderOpen, { menu: true }),
        c("issuers", "Issuers", Building2, { menu: true }),
        { label: "Security master", icon: FileSearch, stack: [c("view-smf", "View Security master", FileSearch), c("new-smf", "New Security master", FilePlus2, { menu: true }), c("smf-templates", "Security master Templates", LayoutTemplate)] },
        { label: "Transaction", icon: Receipt, stack: [c("view-ta", "View transaction", Receipt), c("new-ta", "New transaction", FilePlus2, { menu: true })] },
        c("new-report", "New Report Definition", FileChartColumn),
      ],
    },
    {
      label: "Position Analysis",
      items: [
        c("cross-ref", "Cross Reference", ArrowLeftRight),
        c("history", "Transaction History", History, { menu: true }),
        c("detail", "Detail Analysis", ScanSearch),
      ],
    },
    { label: "Performance", items: [c("returns", "Security Returns Worksheet", ChartLine)] },
    { label: "Support", items: [c("support", "Support Center", LifeBuoy)] },
    { label: "Tools", items: [c("external", "External Applications", AppWindow, { menu: true }), c("quick-find", "Quick Find", Search)] },
  ],
  Securities: [
    {
      label: "Security master",
      items: [
        { label: "Security master", icon: FileSearch, stack: [c("view-smf", "View Security master", FileSearch), c("new-smf", "New Security master", FilePlus2, { menu: true }), c("smf-templates", "Security master Templates", LayoutTemplate)] },
        { label: "Classifications", icon: Tags, stack: [c("issue-class", "Issue Classifications", Tags, { menu: true }), c("secid-types", "Sec ID Types", Tags), c("load-security", "Load Security", Download)] },
      ],
    },
    { label: "Issuer", items: [c("issuers", "Issuers", Building2, { menu: true }), c("issuer-class", "Issuer Classifications", Layers, { menu: true })] },
    { label: "Calculators", items: [c("calculators", "Calculators", Calculator, { menu: true })] },
    { label: "Projectors", items: [c("projectors", "Projectors", TrendingUp, { menu: true })] },
    {
      label: "Private Placements / Bank Loan",
      items: [
        { label: "Commitments", icon: ClipboardCheck, stack: [c("commitments", "Commitments", ClipboardCheck, { menu: true }), c("credit-shelf", "Credit Shelf", BookOpen, { menu: true })] },
        { label: "Fees and loans", icon: Coins, stack: [c("fee-income", "Fee Income Setup", Coins), c("bank-loan", "Bank Loan Deal", Landmark, { menu: true })] },
      ],
    },
    {
      label: "Reference Data",
      items: [
        { label: "Reference data", icon: Globe, stack: [c("inflation", "Inflation Index Methods", Gauge), c("settlement", "Settlement Methods", Workflow), c("exchanges", "Exchanges", Globe)] },
        c("futures", "Futures Symbols", Boxes),
      ],
    },
    { label: "Customize", items: [c("user-fields", "User Fields Setup", Settings2, { menu: true })] },
    { label: "Redenomination", items: [c("redenom", "Redenomination", Repeat, { menu: true })] },
  ],
  Mortgages: [
    { label: "Loans", items: [c("loans", "Loans", Landmark), c("new-loan", "New Loan", FilePlus2), c("servicers", "Servicers", Users)] },
    { label: "Analysis", items: [c("delinquency", "Delinquency", ShieldCheck), c("prepay", "Prepayments", TrendingUp)] },
  ],
  "Market Data": [
    { label: "Prices", items: [c("prices", "Prices", ChartLine), c("load-prices", "Load Prices", Download), c("fx", "FX Rates", Globe)] },
    { label: "Curves", items: [c("curves", "Yield Curves", TrendingUp), c("indices", "Indices", Gauge)] },
  ],
  Transactions: [
    { label: "Entry", items: [c("new-ta", "New transaction", FilePlus2, { menu: true }), c("view-ta", "View transaction", Receipt), c("block", "Block transaction", Layers)] },
    { label: "Process", items: [c("post-batch", "Post Batch", CircleCheck), c("review", "Review Status", Eye, { menu: true })] },
  ],
  Accounting: [
    { label: "Ledger", items: [c("gl", "General Ledger", BookOpen), c("journal", "Journal Entries", FileText), c("trial", "Trial Balance", Scale)] },
    { label: "Period", items: [c("close", "Close Period", Lock), c("calendar", "Accounting Calendar", CalendarDays)] },
  ],
  "Bank Cash": [{ label: "Cash", items: [c("balances", "Cash Balances", Wallet), c("projections", "Cash Projections", TrendingUp), c("accounts", "Bank Accounts", Banknote)] }],
  Reports: [{ label: "Reports", items: [c("run-report", "Run Report", FileChartColumn), c("schedules", "Schedules", Clock), c("library", "Report Library", BookOpen)] }],
  Interface: [{ label: "Feeds", items: [c("imports", "Imports", Download), c("exports", "Exports", AppWindow), c("feed-status", "Feed Status", Gauge)] }],
  Servicing: [{ label: "Servicing", items: [c("corp-actions", "Corporate Actions", Repeat), c("income", "Income Processing", Coins)] }],
  Administration: [{ label: "Security", items: [c("users", "Users", User), c("roles", "Roles", ShieldCheck), c("audit", "Audit Log", History)] }],
  Preferences: [{ label: "Preferences", items: [c("display", "Display", Settings2), c("defaults", "Defaults", ListFilter)] }],
};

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
        items: [c("detail", "Detail Analysis", ScanSearch), c("history", "Transaction History", History), c("cross-ref", "Cross Reference", ArrowLeftRight)],
      },
      { label: "Open", items: [{ label: "Open", icon: FolderOpen, stack: [c("view-smf", "Security master", FileSearch), c("issuer", "Issuer", Building2), c("view-portfolio", "Portfolio", FolderOpen)] }] },
    ],
  },
  detail: {
    label: "Detail Analysis",
    groups: [
      { label: "Display", items: [c("print", "Print", Printer), c("expander", "Expander", Expand, { menu: true })] },
      { label: "Show", items: [{ label: "Show", icon: Eye, stack: [t("unrealized", "Unrealized Gain/Loss"), t("impairment", "Impairment Allowance"), t("analysisInfo", "Analysis Information")] }] },
      { label: "Related", items: [c("view-smf", "View Security master", FileSearch), c("history", "Transaction History", History)] },
      { label: "Tools", items: [c("calculators", "Calculators", Calculator, { menu: true }), c("projectors", "Projectors", TrendingUp, { menu: true })] },
    ],
  },
  smf: {
    label: "Security Master",
    groups: [
      { label: "Display", items: [c("print", "Print", Printer), c("expander", "Expander", Expand, { menu: true })] },
      {
        label: "Security master",
        items: [
          c("issuer", "Issuer", Building2, { menu: true }),
          c("creditor", "View Creditor", User),
          c("summary", "Summary", FileText),
          c("notes", "Notes", StickyNote),
          c("copy-smf", "Copy Security master", Copy),
          c("ownership", "Percent Ownership", Percent),
        ],
      },
      {
        label: "Fixed Income",
        items: [
          {
            label: "Fixed income",
            icon: Layers,
            stack: [
              c("tiered", "Tiered cash flows", Layers), c("ext-cf", "External cash flows", Download),
              c("prepayment", "Prepayment", Gauge), c("prepay-assump", "Prepayment assumptions", TrendingUp), c("prepay-types", "Prepayment types", Tags),
              c("impaired-cf", "Impaired cash flow assumptions", ShieldCheck), c("cf-freeze", "Cash flow assumption freeze dates", CalendarDays),
              c("overcoll", "Overcollateralization percentages", Percent),
            ],
          },
        ],
      },
      { label: "Tools", items: [c("calculators", "Calculators", Calculator, { menu: true }), c("projectors", "Projectors", TrendingUp, { menu: true })] },
    ],
  },
  portfolio: {
    label: "Portfolio",
    groups: [
      { label: "Display", items: [c("print", "Print", Printer), c("expander", "Expander", Expand, { menu: true })] },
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
  history: {
    label: "Transaction History",
    groups: [
      { label: "Display", items: [c("print", "Print", Printer), c("expander", "Expander", Expand, { menu: true })] },
      { label: "Show", items: [{ label: "Show", icon: Eye, stack: [t("realized", "Realized Gain/Loss"), t("acctValues", "Accounting Values"), t("settledCash", "Settled Cash")] }] },
      { label: "Transaction", items: [c("view-ta", "View transaction", Receipt), c("reverse", "Reverse", Undo2, { menu: true })] },
      { label: "Related", items: [c("view-smf", "View Security master", FileSearch), c("detail", "Detail Analysis", ScanSearch), c("accrued", "Accrued Income", Calculator)] },
    ],
  },
};

export const RIBBON_TABS = Object.keys(TABS);

export function contextLabel(kind: ViewKind | undefined) {
  return kind ? CONTEXT[kind]?.label : undefined;
}

export const RIBBON_CONTEXT_KEY = "__context";
