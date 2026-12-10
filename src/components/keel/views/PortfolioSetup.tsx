/* Keel — New portfolio set-up.
 *
 * Design notes:
 * - One primary action: Save portfolio. It stays pinned at the bottom with a
 *   count of the required fields still missing, and a link that jumps to the
 *   first one. Today you only learn what is missing after Save fails.
 * - Seven fields are required and they all sit in the first section. Every
 *   other section is optional and starts with working defaults.
 * - Sections that do not apply (Mutual funds, Investor) stay in the list but
 *   say why they are locked, and unlock when the portfolio type changes.
 * - Every section stays mounted, so moving between sections never loses input. */

import clsx from "clsx";
import { createPortal } from "react-dom";
import { SectionSlotContext } from "../sectionSlot";
import { ChevronRight, CircleAlert, CircleCheck, Lock, Plus, Save, Search, X } from "lucide-react";
import { MaterialReactTable, useMaterialReactTable, type MRT_ColumnDef, type MRT_RowData } from "material-react-table";
import { useMemo, useRef, useContext, useState, type ReactNode } from "react";
import { inputCls, mrtDefaults } from "../tokens";
import { Button, Card } from "../ui";

/* ── Reference data (sample) ──────────────────────────────────────── */

const TYPES = ["General account", "Separate account", "Mutual fund", "Partnership", "Pension"];
const COUNTRIES = ["United States", "United Kingdom", "Ireland", "Canada", "Mexico", "Luxembourg"];
const CURRENCIES = ["USD · US Dollar", "EUR · Euro", "GBP · Pound", "CAD · Canadian Dollar", "MXN · Mexican Peso"];
const PRICE_SOURCES = ["None", "Vendor A · end of day", "Vendor B · end of day", "Broker quote", "Model price", "Manual"];
const ISSUE_GROUPS = [
  "Agency bonds", "Asset-backed", "Bank loans", "Cash equivalents", "Collateralised loans", "Commercial mortgages",
  "Common stock", "Convertible bonds", "Corporate bonds", "Credit tenant notes", "Forwards", "Futures",
  "Government bonds", "Municipal bonds", "Mutual funds", "Options", "Partnerships", "Preferred stock",
  "Private placements", "Repurchase agreements", "Swaps",
];
const MANAGER_GROUPS = ["Core", "Credit", "Rates", "External"];

type SectionId =
  | "detail" | "accounting" | "cash" | "pricing" | "segmentation" | "funds" | "stif" | "status" | "user" | "country" | "investor";

const SECTIONS: { id: SectionId; label: string; required?: boolean }[] = [
  { id: "detail", label: "Portfolio detail", required: true },
  { id: "accounting", label: "Accounting" },
  { id: "cash", label: "Cash" },
  { id: "pricing", label: "Pricing" },
  { id: "segmentation", label: "Segmentation" },
  { id: "funds", label: "Mutual funds" },
  { id: "stif", label: "STIF elections" },
  { id: "status", label: "Status" },
  { id: "user", label: "User fields" },
  { id: "country", label: "Country specific" },
  { id: "investor", label: "Investor" },
];

/* The seven required fields. Three have sensible defaults already. */
type Required = { abbr: string; type: string; country: string; currency: string; chart: string; periodEnd: string; fiscalYearEnd: string };
const REQUIRED_LABELS: Record<keyof Required, string> = {
  abbr: "Abbreviation",
  type: "Type",
  country: "Country",
  currency: "Currency",
  chart: "Chart of accounts",
  periodEnd: "Current period end",
  fiscalYearEnd: "Current fiscal year end",
};

export function PortfolioSetup({ onSaved, onCancel }: { onSaved: (abbr: string) => void; onCancel: () => void }) {
  const [section, setSectionRaw] = useState<SectionId>("detail");
  const scroller = useRef<HTMLDivElement>(null);
  const setSection = (id: SectionId) => {
    setSectionRaw(id);
    scroller.current?.scrollTo({ top: 0 });
  };
  const [req, setReq] = useState<Required>({
    abbr: "", type: "", country: "", currency: "", chart: "1 · Chart 1", periodEnd: "2026-12-10", fiscalYearEnd: "",
  });
  const [tried, setTried] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const missing = (Object.keys(req) as (keyof Required)[]).filter((k) => !req[k].trim());
  const set = (k: keyof Required) => (v: string) => {
    setReq((r) => ({ ...r, [k]: v }));
    setSaved(false);
  };
  const err = (k: keyof Required) => tried && !req[k].trim();

  const locked: Partial<Record<SectionId, string>> = {
    funds: req.type === "Mutual fund" ? undefined : "Set Type to Mutual fund to use this section",
    investor: req.type === "Partnership" ? undefined : "Set Type to Partnership to use this section",
  };

  const save = () => {
    if (missing.length) {
      setTried(true);
      setSection("detail");
      return;
    }
    setSaved(true);
    setDirty(false);
    onSaved(req.abbr.trim());
  };
  const cancel = () => (dirty ? setConfirming(true) : onCancel());

  /* With vertical tabs the section list sits under this screen's tab in the sidebar. */
  const slot = useContext(SectionSlotContext);
  const sectionNav = (
    <nav aria-label="Portfolio sections" className={slot ? "pb-1 pl-5" : "w-52 shrink-0 overflow-y-auto border-r border-neutral-100 bg-white px-2 py-3"}>
    {SECTIONS.map((s) => {
      const why = locked[s.id];
      return (
        <button
          key={s.id}
          type="button"
          disabled={!!why}
          title={why}
          onClick={() => setSection(s.id)}
          aria-current={section === s.id}
          className={clsx(
            "flex h-7 w-full items-center gap-2 px-2 text-left text-[13px]",
            why
              ? "cursor-not-allowed text-neutral-400"
              : section === s.id
                ? "bg-neutral-200/70 font-medium text-neutral-950"
                : slot ? "text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-900" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
          )}
        >
          <span className="flex-1 truncate">
            {s.label}
            {s.required && <span className="ml-0.5 text-rose-600">*</span>}
          </span>
          {why && <Lock size={11} />}
          {s.required &&
            (missing.length ? (
              <span className={clsx("px-1 text-[11px] font-medium tabular-nums", tried ? "bg-rose-100 text-rose-800" : "bg-neutral-200 text-neutral-700")}>
                {missing.length}
              </span>
            ) : (
              <CircleCheck size={13} className="text-emerald-600" />
            ))}
        </button>
      );
    })}
    <p className={clsx("mt-3 px-2 text-[11px] leading-relaxed text-neutral-400", slot && "hidden")}>
      Only Portfolio detail has required fields. The other sections start with defaults.
    </p>
  </nav>
  );

  return (
    <div
      className="flex h-full min-h-0 flex-col bg-white"
      onChangeCapture={() => {
        setDirty(true);
        setSaved(false);
      }}
    >
      <header className="flex h-11 shrink-0 items-center gap-2 border-b border-neutral-100 bg-white px-4 text-[13px]">
        <span className="text-neutral-500">Portfolios</span>
        <ChevronRight size={13} className="text-neutral-300" />
        <h2 className="font-medium text-neutral-900">{req.abbr.trim() || "New portfolio"}</h2>
        {saved ? (
          <span className="inline-flex items-center gap-1 text-[12px] text-neutral-500"><CircleCheck size={13} className="text-emerald-600" /> Saved</span>
        ) : (
          <span className="bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">Not saved</span>
        )}
      </header>

      <div className="flex min-h-0 flex-1">
        {slot ? createPortal(sectionNav, slot) : sectionNav}

        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[980px] px-6 py-5">
            <Pane on={section === "detail"}>
              <Card title="Identity">
                <Grid>
                  <F label="Abbreviation" required error={err("abbr")} hint="Short code used across grids, e.g. GLB-FI-D">
                    <input value={req.abbr} onChange={(e) => set("abbr")(e.target.value.toUpperCase())} maxLength={12} autoFocus className={clsx(inputCls, "font-mono", err("abbr") && errCls)} />
                  </F>
                  <F label="Type" required error={err("type")}>
                    <Pick value={req.type} onChange={set("type")} options={TYPES} placeholder="Choose a type" error={err("type")} />
                  </F>
                  <F label="Portfolio number" hint="Leave blank to assign the next number">
                    <input className={clsx(inputCls, "tabular-nums")} placeholder="Assigned on save" inputMode="numeric" />
                  </F>
                  <F label="Short name"><input className={inputCls} /></F>
                  <F label="Long name" wide><input className={inputCls} /></F>
                  <F label="Legal entity identifier (LEI)">
                    <div className="flex">
                      <input className={clsx(inputCls, "font-mono")} placeholder="20 characters" maxLength={20} />
                      <button type="button" title="Look up LEI" aria-label="Look up LEI" className="-ml-px flex h-8 w-8 shrink-0 items-center justify-center border border-neutral-300 text-neutral-500 hover:bg-neutral-50">
                        <Search size={14} />
                      </button>
                    </div>
                  </F>
                  <F label="Legal name" wide><input className={inputCls} /></F>
                  <F label="Country" required error={err("country")}>
                    <Pick value={req.country} onChange={set("country")} options={COUNTRIES} placeholder="Choose a country" error={err("country")} />
                  </F>
                  <F label="State"><Sel options={["—", "California", "Massachusetts", "New York", "Texas"]} /></F>
                  <F label="Currency" required error={err("currency")}>
                    <Pick value={req.currency} onChange={set("currency")} options={CURRENCIES} placeholder="Choose a currency" error={err("currency")} />
                  </F>
                </Grid>
              </Card>

              <Card title="Ledger and calendar">
                <Grid>
                  <F label="Chart of accounts" required error={err("chart")}>
                    <Pick value={req.chart} onChange={set("chart")} options={["1 · Chart 1", "2 · Chart 2"]} placeholder="Choose a chart" error={err("chart")} />
                  </F>
                  <F label="Current period end" required error={err("periodEnd")}>
                    <input type="date" value={req.periodEnd} onChange={(e) => set("periodEnd")(e.target.value)} className={clsx(inputCls, err("periodEnd") && errCls)} />
                  </F>
                  <F label="Current fiscal year end" required error={err("fiscalYearEnd")}>
                    <input type="date" value={req.fiscalYearEnd} onChange={(e) => set("fiscalYearEnd")(e.target.value)} className={clsx(inputCls, err("fiscalYearEnd") && errCls)} />
                  </F>
                  <F label="Ledger date"><Sel options={["Settlement date", "Trade date"]} /></F>
                  <F label="Holiday schedule"><Sel options={["—", "US bank holidays", "UK bank holidays", "TARGET"]} /></F>
                  <F label="Inception date"><input type="date" className={inputCls} /></F>
                </Grid>
              </Card>

              <Card title="Accounting bases" actions={<span className="text-[12px] text-neutral-400">Priority sets the order bases are processed</span>}>
                <BasisTable />
              </Card>

              <div className="grid gap-4 lg:grid-cols-2">
                <Card title="Default methods">
                  <Grid two>
                    <F label="Lot selection"><Sel options={["Average stat cost", "FIFO", "LIFO", "Specific lot"]} /></F>
                    <F label="Book"><Sel options={["Amortized value", "Market value", "Cost"]} /></F>
                    <F label="Amortization"><Sel options={["Scientific", "Straight line"]} /></F>
                    <F label="Prospective book value treatment"><Sel options={["All valuation close records", "Latest close record"]} /></F>
                  </Grid>
                </Card>
                <Card title="Trade defaults">
                  <Grid two>
                    <F label="Location"><Sel options={["—", "Main custody", "Tri-party"]} /></F>
                    <F label="Broker"><Sel options={["—", "House broker"]} /></F>
                    <F label="Manager"><Sel options={["—", ...MANAGER_GROUPS]} /></F>
                  </Grid>
                </Card>
              </div>

              <Card title="Performance and tax">
                <Grid>
                  <F label="Calculation method"><Sel options={["IRR", "Modified Dietz", "Time-weighted"]} /></F>
                  <F label="Performance date basis"><Sel options={["Effective date", "Trade date", "Settlement date"]} /></F>
                  <F label="Tax rate class"><Sel options={["—", "Standard", "Exempt"]} /></F>
                </Grid>
              </Card>
            </Pane>

            <Pane on={section === "accounting"}>
              <AccountingSection />
            </Pane>

            <Pane on={section === "cash"}>
              <CashSection />
            </Pane>

            <Pane on={section === "pricing"}>
              <PricingSection />
            </Pane>

            <Pane on={section === "segmentation"}>
              <Card title="Segmentation">
                <Grid>
                  <F label="Segmentation status"><Sel options={["Inactive", "Active"]} /></F>
                  <F label="Options" wide>
                    <div className="flex h-8 items-center gap-6">
                      <Check label="Link to tax lot" />
                      <Check label="Segment at transaction entry" />
                    </div>
                  </F>
                </Grid>
              </Card>
              <RowsCard
                title="Divisions"
                empty="No divisions. Add one to split the portfolio."
                columns={[
                  { key: "pct", header: "Percent", width: 100, num: true },
                  { key: "code", header: "Code", width: 110 },
                  { key: "short", header: "Short name", width: 180 },
                  { key: "long", header: "Long name", width: 260 },
                  { key: "status", header: "Status", width: 130, options: ["Active", "Inactive"] },
                ]}
              />
              <RowsCard
                title="Segments"
                empty="No segments. Segments sit inside a division."
                columns={[
                  { key: "div", header: "Division code", width: 130 },
                  { key: "pct", header: "Percent", width: 100, num: true },
                  { key: "code", header: "Code", width: 110 },
                  { key: "short", header: "Short name", width: 160 },
                  { key: "long", header: "Long name", width: 220 },
                  { key: "status", header: "Status", width: 130, options: ["Active", "Inactive"] },
                ]}
              />
            </Pane>

            <Pane on={section === "funds"}>
              <Placeholder title="Mutual funds" text="Pool, reinvestment, shares and NAV settings. Not built in this prototype." />
            </Pane>

            <Pane on={section === "stif"}>
              <RowsCard
                title="STIF elections"
                empty="No elections. Add one to sweep idle cash into a short-term fund."
                columns={[
                  { key: "mgr", header: "Manager", width: 150, options: MANAGER_GROUPS },
                  { key: "ccy", header: "Currency", width: 120, options: ["USD", "EUR", "GBP", "CAD"] },
                  { key: "sec", header: "Security ID", width: 170 },
                  { key: "type", header: "Security ID type", width: 150, options: ["INTERNAL", "CUSIP", "ISIN", "LOCAL"] },
                  { key: "secCcy", header: "Security currency", width: 150, options: ["USD", "EUR", "GBP", "CAD"] },
                ]}
              />
            </Pane>

            <Pane on={section === "status"}>
              <Card title="Account">
                <Grid>
                  <F label="Taxpayer ID"><input className={clsx(inputCls, "font-mono")} /></F>
                  <F label="Broker account number"><input className={clsx(inputCls, "font-mono")} /></F>
                  <F label="FINS number"><input className={clsx(inputCls, "font-mono")} /></F>
                  <F label="Account status"><Sel options={["—", "Open", "Suspended", "Closed"]} /></F>
                  <F label="Referred by"><input className={inputCls} /></F>
                  <F label="Maturity / duration"><input className={inputCls} /></F>
                </Grid>
              </Card>
              <div className="grid gap-4 lg:grid-cols-2">
                <Card title="Values">
                  <Grid two>
                    <F label="Inception value"><Num value="0" /></F>
                    <F label="Commitment amount"><Num value="0.00" /></F>
                    <F label="Termination date"><input type="date" className={inputCls} /></F>
                    <F label="Termination value"><Num value="0" /></F>
                  </Grid>
                </Card>
                <Card title="After-tax rates">
                  <Grid two>
                    <F label="Stocks %"><Num value="0.0" /></F>
                    <F label="Taxable fixed income %"><Num value="0.0" /></F>
                    <F label="Tax-exempt bonds %"><Num value="0.0" /></F>
                  </Grid>
                </Card>
              </div>
              <RowsCard
                title="Contacts"
                empty="No contacts yet."
                columns={[
                  { key: "no", header: "Contact number", width: 130 },
                  { key: "name", header: "Contact", width: 200 },
                  { key: "title", header: "Title", width: 160 },
                  { key: "type", header: "Type", width: 140, options: ["Primary", "Operations", "Legal"] },
                  { key: "phone", header: "Phone", width: 160 },
                ]}
              />
            </Pane>

            <Pane on={section === "user"}>
              <RowsCard
                title="User fields"
                empty="No user fields are defined for portfolios."
                columns={[
                  { key: "name", header: "Field name", width: 240 },
                  { key: "value", header: "Value", width: 260 },
                  { key: "req", header: "Required", width: 120, options: ["No", "Yes"] },
                  { key: "status", header: "Status", width: 130, options: ["Active", "Inactive"] },
                ]}
              />
            </Pane>

            <Pane on={section === "country"}>
              <Card
                title="Mexico"
                actions={req.country !== "Mexico" ? <span className="text-[12px] text-neutral-400">Applies when Country is Mexico</span> : undefined}
              >
                <Grid>
                  <F label="Asset allocation code"><Sel options={["None", "Basic 1", "Basic 2", "Basic 3"]} disabled={req.country !== "Mexico"} /></F>
                  <F label="Fund type">
                    <div className="flex h-8 items-center"><Check label="Pension fund" disabled={req.country !== "Mexico"} /></div>
                  </F>
                </Grid>
              </Card>
            </Pane>

            <Pane on={section === "investor"}>
              <Placeholder title="Investor" text="Investor allocations for partnerships. Not built in this prototype." />
            </Pane>
          </div>
        </div>
      </div>

      <footer className="flex h-14 shrink-0 items-center gap-2 border-t border-neutral-200 bg-white px-6">
        {confirming ? (
          <>
            <p className="mr-auto text-[13px] text-neutral-800">Discard this portfolio? Your entries will be lost.</p>
            <Button onClick={() => setConfirming(false)}>Keep editing</Button>
            <Button variant="danger" onClick={onCancel}>Discard</Button>
          </>
        ) : (
          <>
            <div className="mr-auto min-w-0 text-[12px]">
              {missing.length ? (
                <button type="button" onClick={() => { setTried(true); setSection("detail"); }} className={clsx("flex items-center gap-1.5 truncate text-left hover:underline", tried ? "text-rose-700" : "text-neutral-500")}>
                  {tried && <CircleAlert size={14} className="shrink-0" />}
                  <span className="truncate">
                    {missing.length} required field{missing.length > 1 ? "s" : ""} left: {missing.map((k) => REQUIRED_LABELS[k]).join(", ")}
                  </span>
                </button>
              ) : (
                <span className="flex items-center gap-1.5 text-neutral-500">
                  <CircleCheck size={14} className="text-emerald-600" /> {saved ? "Saved. You can keep editing." : "All required fields are complete."}
                </span>
              )}
            </div>
            <Button onClick={cancel}>{saved ? "Close" : "Cancel"}</Button>
            <Button variant="primary" icon={<Save size={14} />} onClick={save}>Save portfolio</Button>
          </>
        )}
      </footer>
    </div>
  );
}

/* ── Sections ─────────────────────────────────────────────────────── */

function AccountingSection() {
  const [hedge, setHedge] = useState(false);
  return (
    <>
      <Card title="Valuation and treatment">
        <Grid>
          <F label="Moving average market"><div className="flex h-8 items-center"><Check label="Use moving average" /></div></F>
          <F label="Quarterly amortization %"><Num value="5.00" /></F>
          <F label="Deal ID on acquisitions"><Sel options={["Do not require", "Require"]} /></F>
          <F label="Discount note treatment"><Sel options={["Accrete discount · scientific", "Accrete discount · straight line", "No accretion"]} /></F>
          <F label="Short sale treatment"><Sel options={["Do not net short sales", "Net short sales"]} /></F>
        </Grid>
      </Card>

      <Card title="Foreign exchange">
        <Grid>
          <F label="FX rate source"><Sel options={["None", "Vendor A", "Vendor B"]} /></F>
          <F label="Forward valuation FX rate source"><Sel options={["None", "Vendor A", "Vendor B"]} /></F>
          <F label="Stale FX rate tolerance (days)"><Num value="32767" /></F>
          <F label="Alternative FX gain/loss effective date"><input type="date" className={inputCls} /></F>
        </Grid>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="General ledger group">
          <Grid two>
            <F label="Contribution / withdrawal"><Sel options={["—", "Capital", "Operating"]} /></F>
            <F label="Income / expense"><Sel options={["—", "Investment income", "Operating"]} /></F>
          </Grid>
        </Card>
        <Card title="Repo collateral">
          <Grid two>
            <F label="Repos default %"><Num value="102.0000" /></F>
            <F label="Loans default %"><Num value="102.0000" /></F>
            <F label="Collateral treatment" wide><div className="flex h-8 items-center"><Check label="Use enhanced functionality" /></div></F>
          </Grid>
        </Card>
      </div>

      <Card
        title="Auto FX trade hedge"
        actions={
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-neutral-700">
            <input type="checkbox" checked={hedge} onChange={(e) => setHedge(e.target.checked)} className="h-3.5 w-3.5 accent-keel" /> On
          </label>
        }
      >
        {hedge ? <HedgeTable /> : <p className="px-4 py-5 text-[12px] text-neutral-500">Off. Turn it on to set hedge defaults for cover, speculative and economic hedge trades.</p>}
      </Card>
    </>
  );
}

function CashSection() {
  const [scope, setScope] = useState<"all" | "selected">("all");
  return (
    <>
      <Card title="Cash application">
        <Grid>
          <F label="Cash application"><Sel options={["On", "Off"]} /></F>
          <F label="Status effective date"><input type="date" className={inputCls} /></F>
          <F label="Balance initialization date"><input type="date" className={inputCls} /></F>
          <F label="Cash tolerance"><Num value="0.00" /></F>
          <F label="Days tolerance"><Num value="0" /></F>
        </Grid>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Variation margin">
          <div className="flex flex-col gap-3 px-4 py-4">
            <Check label="Futures cash movement" />
            <Check label="Cleared swap cash movement" />
          </div>
        </Card>
        <Card title="Manager cash">
          <Grid two>
            <F label="Manager cash election" wide><Sel options={["Accumulate manager cash", "Sweep manager cash"]} /></F>
          </Grid>
        </Card>
      </div>
      <Card title="Redirect manager cash">
        <Grid>
          <F label="From manager groups">
            <div className="flex h-8 items-center gap-5">
              {(["all", "selected"] as const).map((v) => (
                <label key={v} className="flex cursor-pointer items-center gap-2 text-[13px] text-neutral-800">
                  <input type="radio" name="redirect-scope" checked={scope === v} onChange={() => setScope(v)} className="accent-keel" />
                  {v === "all" ? "All" : "Selected"}
                </label>
              ))}
            </div>
          </F>
          {scope === "selected" && (
            <F label="Groups to redirect">
              <div className="flex h-8 items-center gap-4">{MANAGER_GROUPS.map((g) => <Check key={g} label={g} />)}</div>
            </F>
          )}
          <F label="To manager group"><Sel options={["—", ...MANAGER_GROUPS]} /></F>
        </Grid>
      </Card>
    </>
  );
}

type PriceRow = { group: string };

function PricingSection() {
  const [sources, setSources] = useState<Record<string, string>>({});
  const [bulk, setBulk] = useState("None");
  const changed = ISSUE_GROUPS.filter((g) => (sources[g] ?? "None") !== "None").length;

  const columns = useMemo<MRT_ColumnDef<PriceRow>[]>(
    () => [
      { accessorKey: "group", header: "Minor issue group", size: 320 },
      {
        id: "source",
        header: "Price source",
        size: 280,
        Cell: ({ row }) => (
          <select
            aria-label={`Price source for ${row.original.group}`}
            value={sources[row.original.group] ?? "None"}
            onChange={(e) => setSources((s) => ({ ...s, [row.original.group]: e.target.value }))}
            className={clsx(inputCls, "h-7", (sources[row.original.group] ?? "None") === "None" && "text-neutral-500")}
          >
            {PRICE_SOURCES.map((o) => <option key={o}>{o}</option>)}
          </select>
        ),
      },
    ],
    [sources],
  );
  const data = useMemo(() => ISSUE_GROUPS.map((group) => ({ group })), []);

  return (
    <>
      <Card title="Price rules">
        <Grid>
          <F label="Stale price (days)"><Num value="40" /></F>
          <F label="Options" wide>
            <div className="flex h-8 items-center gap-6">
              <Check label="Enable price source by basis" />
              <Check label="Default to acquisition price" />
            </div>
          </F>
        </Grid>
      </Card>
      <Card
        title="Price source by issue group"
        actions={
          <div className="flex items-center gap-2">
            <span className="text-[12px] whitespace-nowrap text-neutral-500">{changed} of {ISSUE_GROUPS.length} set</span>
            <select aria-label="Price source to apply to all groups" value={bulk} onChange={(e) => setBulk(e.target.value)} className={clsx(inputCls, "h-7 w-48")}>
              {PRICE_SOURCES.map((o) => <option key={o}>{o}</option>)}
            </select>
            <Button size="sm" onClick={() => setSources(Object.fromEntries(ISSUE_GROUPS.map((g) => [g, bulk])))}>Apply to all</Button>
          </div>
        }
      >
        <Table columns={columns} data={data} />
      </Card>
    </>
  );
}

/* ── Tables (Material React Table) ────────────────────────────────── */

function Table<T extends MRT_RowData>({ columns, data, empty }: { columns: MRT_ColumnDef<T>[]; data: T[]; empty?: ReactNode }) {
  const table = useMaterialReactTable({
    ...mrtDefaults<T>(),
    columns,
    data,
    enableTopToolbar: false,
    enableBottomToolbar: false,
    enableColumnActions: false,
    enableSorting: false,
    enablePagination: false,
    enableColumnResizing: false,
    layoutMode: "grid",
    renderEmptyRowsFallback: () => <div className="px-4 py-6 text-center text-[12px] text-neutral-500">{empty}</div>,
  });
  return <MaterialReactTable table={table} />;
}

type Basis = { basis: string; priority: number };
const BASES: Basis[] = [
  { basis: "Stat", priority: 1 },
  { basis: "GAAP", priority: 2 },
  { basis: "Tax", priority: 3 },
  { basis: "Fourth", priority: 4 },
];
const BASIS_COLUMNS: MRT_ColumnDef<Basis>[] = [
  { accessorKey: "basis", header: "Basis", size: 140 },
  { id: "status", header: "Status", size: 160, Cell: ({ row }) => <select aria-label={`${row.original.basis} status`} className={clsx(inputCls, "h-7")}><option>Active</option><option>Inactive</option></select> },
  { id: "init", header: "Initialization date", size: 190, Cell: ({ row }) => <input type="date" aria-label={`${row.original.basis} initialization date`} className={clsx(inputCls, "h-7")} /> },
  { accessorKey: "priority", header: "Priority", size: 100, muiTableHeadCellProps: { align: "right" }, muiTableBodyCellProps: { align: "right" } },
  { id: "reviewed", header: "Reviewed", size: 110, Cell: ({ row }) => <input type="checkbox" defaultChecked aria-label={`${row.original.basis} reviewed`} className="h-3.5 w-3.5 accent-keel" /> },
];
function BasisTable() {
  return <Table columns={BASIS_COLUMNS} data={BASES} />;
}

type HedgeRow = { rule: string; options: string[] };
const HEDGE_ROWS: HedgeRow[] = [
  { rule: "General ledger group", options: ["—", "Capital", "Operating"] },
  { rule: "Tax code", options: ["—", "Section 988", "Section 1256"] },
  { rule: "Issue type", options: ["—", "FX forward", "FX spot"] },
  { rule: "Delivery method", options: ["—", "Deliverable", "Non-deliverable"] },
];
const hedgeCol = (header: string): MRT_ColumnDef<HedgeRow> => ({
  id: header,
  header,
  size: 190,
  Cell: ({ row }) => (
    <select aria-label={`${row.original.rule}, ${header}`} className={clsx(inputCls, "h-7")}>
      {row.original.options.map((o) => <option key={o}>{o}</option>)}
    </select>
  ),
});
const HEDGE_COLUMNS: MRT_ColumnDef<HedgeRow>[] = [
  { accessorKey: "rule", header: "Default", size: 200 },
  hedgeCol("Cover"),
  hedgeCol("Speculative"),
  hedgeCol("Economic hedge"),
];
function HedgeTable() {
  return <Table columns={HEDGE_COLUMNS} data={HEDGE_ROWS} />;
}

/* A small editable list: add a row, fill it in, remove it. */
type ColSpec = { key: string; header: string; width: number; options?: string[]; num?: boolean };
type ListRow = { id: number };

function RowsCard({ title, columns, empty }: { title: string; columns: ColSpec[]; empty: string }) {
  const [rows, setRows] = useState<ListRow[]>([]);
  const [next, setNext] = useState(1);
  const add = () => {
    setRows((r) => [...r, { id: next }]);
    setNext((n) => n + 1);
  };

  const cols = useMemo<MRT_ColumnDef<ListRow>[]>(
    () => [
      ...columns.map(
        (c): MRT_ColumnDef<ListRow> => ({
          id: c.key,
          header: c.header,
          size: c.width,
          Cell: () =>
            c.options ? (
              <select aria-label={c.header} className={clsx(inputCls, "h-7")}>{c.options.map((o) => <option key={o}>{o}</option>)}</select>
            ) : (
              <input aria-label={c.header} className={clsx(inputCls, "h-7", c.num && "text-right tabular-nums")} />
            ),
        }),
      ),
      {
        id: "remove",
        header: "",
        size: 44,
        Cell: ({ row }) => (
          <button type="button" aria-label="Remove row" onClick={() => setRows((r) => r.filter((x) => x.id !== row.original.id))} className="flex h-7 w-7 items-center justify-center text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800">
            <X size={14} />
          </button>
        ),
      },
    ],
    [columns],
  );

  return (
    <Card
      title={<>{title} {rows.length > 0 && <span className="ml-1 font-normal text-neutral-400">{rows.length}</span>}</>}
      actions={<Button size="sm" variant="ghost" icon={<Plus size={13} />} onClick={add}>Add</Button>}
    >
      {rows.length ? <Table columns={cols} data={rows} /> : <p className="px-4 py-5 text-[12px] text-neutral-500">{empty}</p>}
    </Card>
  );
}

/* ── Form primitives ──────────────────────────────────────────────── */

const errCls = "border-rose-500 focus:border-rose-500 focus:ring-rose-500";

function Pane({ on, children }: { on: boolean; children: ReactNode }) {
  return <div hidden={!on} className={clsx(on && "space-y-4")}>{children}</div>;
}

function Grid({ children, two }: { children: ReactNode; two?: boolean }) {
  return <div className={clsx("grid grid-cols-2 gap-x-6 gap-y-4 px-4 py-4", !two && "md:grid-cols-3")}>{children}</div>;
}

function F({ label, required, error, hint, wide, children }: { label: string; required?: boolean; error?: boolean; hint?: string; wide?: boolean; children: ReactNode }) {
  return (
    <label className={clsx("flex min-w-0 flex-col gap-1", wide && "col-span-2")}>
      <span className="text-xs text-neutral-500">
        {label}
        {required && <span className="ml-0.5 text-rose-600" aria-label="required">*</span>}
      </span>
      {children}
      {error ? <span className="text-[11px] text-rose-700">{label} is required</span> : hint ? <span className="text-[11px] text-neutral-400">{hint}</span> : null}
    </label>
  );
}

function Sel({ options, disabled }: { options: string[]; disabled?: boolean }) {
  return (
    <select disabled={disabled} className={clsx(inputCls, "disabled:bg-neutral-50 disabled:text-neutral-400")}>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
}

function Pick({ value, onChange, options, placeholder, error }: { value: string; onChange: (v: string) => void; options: string[]; placeholder: string; error?: boolean }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={clsx(inputCls, !value && "text-neutral-400", error && errCls)}>
      <option value="">{placeholder}</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

function Num({ value }: { value: string }) {
  return <input defaultValue={value} inputMode="decimal" className={clsx(inputCls, "text-right tabular-nums")} />;
}

function Check({ label, disabled }: { label: string; disabled?: boolean }) {
  return (
    <label className={clsx("flex items-center gap-2 text-[13px]", disabled ? "text-neutral-400" : "cursor-pointer text-neutral-800")}>
      <input type="checkbox" disabled={disabled} className="h-3.5 w-3.5 accent-keel" /> {label}
    </label>
  );
}

function Placeholder({ title, text }: { title: string; text: string }) {
  return (
    <Card title={title}>
      <div className="px-4 py-10 text-center text-[12px] text-neutral-500">{text}</div>
    </Card>
  );
}
