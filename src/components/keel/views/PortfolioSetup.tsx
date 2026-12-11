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

import { ArrowDown, ArrowUp, CircleAlert, CircleCheck, Save } from "lucide-react";
import type { MRT_ColumnDef } from "material-react-table";
import { useMemo, useRef, useState } from "react";
import { Checkbox, ControlRow, DateInput, Field, LookupField, NumberInput, Select, TextInput } from "../form";
import {
  FooterBar, FormGrid, Panel, PanelNote, PanelRow, RecordBody, RecordColumns, RecordHeader, RecordScreen, SectionList, SectionPane, StatusTag,
  type SectionItem,
} from "../record";
import type { Portfolio } from "../lookupData";
import { EditableGrid, SubGrid } from "../SubGrid";
import { Button, IconButton, Segmented } from "../ui";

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

const SECTIONS: SectionItem<SectionId>[] = [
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

export function PortfolioSetup({
  initial,
  onSaved,
  onCancel,
}: {
  /** An existing portfolio to open. Without one the screen sets up a new portfolio. */
  initial?: Portfolio;
  onSaved: (abbr: string) => void;
  onCancel: () => void;
}) {
  const [section, setSectionRaw] = useState<SectionId>("detail");
  const scroller = useRef<HTMLDivElement>(null);
  const setSection = (id: SectionId) => {
    setSectionRaw(id);
    scroller.current?.scrollTo({ top: 0 });
  };
  const [req, setReq] = useState<Required>({
    abbr: initial?.code ?? "", type: initial?.type ?? "", country: initial?.country ?? "", currency: initial?.currency ?? "",
    chart: "1 · Chart 1", periodEnd: "2026-12-10", fiscalYearEnd: initial ? "2026-12-31" : "",
  });
  const [legalName, setLegalName] = useState("");
  const [status, setStatus] = useState("—");
  const [tried, setTried] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(!!initial);
  const [confirming, setConfirming] = useState(false);

  /* A lookup pick changes the form without a change event. */
  const touch = () => {
    setDirty(true);
    setSaved(false);
  };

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

  const sections = SECTIONS.map((sec) => ({
    ...sec,
    locked: locked[sec.id],
    trailing:
      sec.required &&
      (missing.length ? (
        <span className={tried ? "bg-rose-100 px-1 text-[11px] font-medium text-rose-800 tabular-nums" : "bg-neutral-200 px-1 text-[11px] font-medium text-neutral-700 tabular-nums"}>{missing.length}</span>
      ) : (
        <CircleCheck size={13} className="text-emerald-600" />
      )),
  }));

  return (
    <RecordScreen
      onChangeCapture={() => {
        setDirty(true);
        setSaved(false);
      }}
    >
      <RecordHeader
        kind="Portfolios"
        title={req.abbr.trim() || "New portfolio"}
        status={
          saved ? (
            <span className="inline-flex items-center gap-1 text-[12px] text-neutral-500"><CircleCheck size={13} className="text-emerald-600" /> Saved</span>
          ) : (
            <StatusTag>Not saved</StatusTag>
          )
        }
      />

      <RecordColumns>
        <SectionList
          label="Portfolio sections"
          sections={sections}
          current={section}
          onSelect={setSection}
          note="Only Portfolio detail has required fields. The other sections start with defaults."
        />
        <RecordBody scrollRef={scroller}>
            <SectionPane on={section === "detail"}>
              <Panel title="Identity">
                <FormGrid>
                  <Field label="Abbreviation" required error={err("abbr")} hint="Short code used across grids, e.g. GLB-FI-D">
                    <TextInput mono value={req.abbr} onChange={(e) => set("abbr")(e.target.value.toUpperCase())} maxLength={12} autoFocus={!initial} invalid={err("abbr")} />
                  </Field>
                  <Field label="Type" required error={err("type")}>
                    <Select value={req.type} onChange={set("type")} options={TYPES} placeholder="Choose a type" invalid={err("type")} />
                  </Field>
                  <Field label="Portfolio number" hint="Leave blank to assign the next number">
                    <NumberInput placeholder="Assigned on save" inputMode="numeric" />
                  </Field>
                  <Field label="Short name"><TextInput defaultValue={initial?.name} /></Field>
                  <Field label="Long name" wide><TextInput /></Field>
                  <Field label="Legal entity identifier (LEI)" group>
                    <LookupField placeholder="20 characters" maxLength={20} lookup="lei" lookupLabel="Look up LEI" onPick={(row) => { setLegalName(row.name); touch(); }} />
                  </Field>
                  <Field label="Legal name" wide value={legalName} hint="Filled in from the LEI" />
                  <Field label="Country" required error={err("country")}>
                    <Select value={req.country} onChange={set("country")} options={COUNTRIES} placeholder="Choose a country" invalid={err("country")} />
                  </Field>
                  <Field label="State"><Select options={["—", "California", "Massachusetts", "New York", "Texas"]} disabled={req.country !== "United States"} /></Field>
                  <Field label="Currency" required error={err("currency")}>
                    <Select value={req.currency} onChange={set("currency")} options={CURRENCIES} placeholder="Choose a currency" invalid={err("currency")} />
                  </Field>
                </FormGrid>
              </Panel>

              <Panel title="Ledger and calendar">
                <FormGrid>
                  <Field label="Chart of accounts" required error={err("chart")}>
                    <Select value={req.chart} onChange={set("chart")} options={["1 · Chart 1", "2 · Chart 2"]} placeholder="Choose a chart" invalid={err("chart")} />
                  </Field>
                  <Field label="Current period end" required error={err("periodEnd")}>
                    <DateInput value={req.periodEnd} onChange={(e) => set("periodEnd")(e.target.value)} invalid={err("periodEnd")} />
                  </Field>
                  <Field label="Current fiscal year end" required error={err("fiscalYearEnd")}>
                    <DateInput value={req.fiscalYearEnd} onChange={(e) => set("fiscalYearEnd")(e.target.value)} invalid={err("fiscalYearEnd")} />
                  </Field>
                  <Field label="Ledger date"><Select options={["Settlement date", "Trade date"]} /></Field>
                  <Field label="Holiday schedule" group><LookupField name="" lookup="holiday" lookupLabel="Look up holiday schedule" onPick={touch} /></Field>
                  <Field label="Inception date"><DateInput /></Field>
                </FormGrid>
              </Panel>

              <BasesGrid />

              <PanelRow>
                <Panel title="Default methods">
                  <FormGrid two>
                    <Field label="Lot selection"><Select options={["Average stat cost", "FIFO", "LIFO", "Specific lot"]} /></Field>
                    <Field label="Book"><Select options={["Amortized value", "Market value", "Cost"]} /></Field>
                    <Field label="Amortization"><Select options={["Scientific", "Straight line"]} /></Field>
                    <Field label="Prospective book value treatment"><Select options={["All valuation close records", "Latest close record"]} /></Field>
                  </FormGrid>
                </Panel>
                <Panel title="Trade defaults">
                  <FormGrid two>
                    <Field label="Location"><Select options={["—", "Main custody", "Tri-party"]} /></Field>
                    <Field label="Broker"><Select options={["—", "House broker"]} /></Field>
                    <Field label="Manager"><Select options={["—", ...MANAGER_GROUPS]} /></Field>
                  </FormGrid>
                </Panel>
              </PanelRow>

              <Panel title="Performance and tax">
                <FormGrid>
                  <Field label="Calculation method"><Select options={["IRR", "Modified Dietz", "Time-weighted"]} /></Field>
                  <Field label="Performance date basis"><Select options={["Effective date", "Trade date", "Settlement date"]} /></Field>
                  <Field label="Tax rate class"><Select options={["—", "Standard", "Exempt"]} /></Field>
                </FormGrid>
              </Panel>
            </SectionPane>

            <SectionPane on={section === "accounting"}>
              <AccountingSection />
            </SectionPane>

            <SectionPane on={section === "cash"}>
              <CashSection currency={req.currency} />
            </SectionPane>

            <SectionPane on={section === "pricing"}>
              <PricingSection />
            </SectionPane>

            <SectionPane on={section === "segmentation"}>
              <Panel title="Segmentation">
                <FormGrid>
                  <Field label="Segmentation status" value="Inactive" hint="Becomes active when a division is saved" />
                  <Field label="Options" wide group>
                    <ControlRow>
                      <Checkbox label="Link to tax lot" />
                      <Checkbox label="Segment at transaction entry" />
                    </ControlRow>
                  </Field>
                </FormGrid>
              </Panel>
              <EditableGrid
                title="Division detail"
                empty="No divisions. Add one to split the portfolio."
                columns={[
                  { key: "pct", header: "Percent", width: 100, num: true },
                  { key: "code", header: "Code", width: 110 },
                  { key: "short", header: "Short name", width: 180 },
                  { key: "long", header: "Long name", width: 260 },
                  { key: "status", header: "Status", width: 130, options: ["Active", "Inactive"] },
                ]}
              />
              <EditableGrid
                title="Segment detail"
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
            </SectionPane>

            <SectionPane on={section === "funds"}>
              <Panel title="Mutual funds">
                <PanelNote tall>Pool, reinvestment, shares and NAV settings. Not built in this prototype.</PanelNote>
              </Panel>
            </SectionPane>

            <SectionPane on={section === "stif"}>
              <EditableGrid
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
            </SectionPane>

            <SectionPane on={section === "status"}>
              <Panel title="Account">
                <FormGrid>
                  <Field label="Taxpayer ID"><TextInput mono /></Field>
                  <Field label="Broker account number"><TextInput mono /></Field>
                  <Field label="FINS number"><TextInput mono /></Field>
                  <Field label="Account status"><Select value={status} onChange={setStatus} options={["—", "Open", "Suspended", "Closed"]} /></Field>
                  <Field label="Referred by"><TextInput /></Field>
                  <Field label="Maturity / duration"><Select options={["—", "Short", "Intermediate", "Long"]} /></Field>
                </FormGrid>
              </Panel>
              <PanelRow>
                <Panel title="Values">
                  <FormGrid two>
                    <Field label="Inception value"><NumberInput defaultValue="0" /></Field>
                    <Field label="Commitment amount"><NumberInput defaultValue="0.00" /></Field>
                    <Field label="Termination date"><DateInput disabled={status !== "Closed"} /></Field>
                    <Field label="Termination value"><NumberInput defaultValue="0" disabled={status !== "Closed"} /></Field>
                  </FormGrid>
                </Panel>
                <Panel title="After-tax rates">
                  <FormGrid two>
                    <Field label="Stocks %"><NumberInput defaultValue="0.0" /></Field>
                    <Field label="Taxable fixed income %"><NumberInput defaultValue="0.0" /></Field>
                    <Field label="Tax-exempt bonds %"><NumberInput defaultValue="0.0" /></Field>
                  </FormGrid>
                </Panel>
              </PanelRow>
              <EditableGrid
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
            </SectionPane>

            <SectionPane on={section === "user"}>
              <SubGrid title="User fields" empty="No user fields are defined for portfolios." columns={USER_COLUMNS} data={[]} />
            </SectionPane>

            <SectionPane on={section === "country"}>
              <Panel title="Mexico">
                <FormGrid>
                  <Field label="Asset allocation code"><Select options={["None", "Basic 1", "Basic 2", "Basic 3"]} /></Field>
                  <Field label="Fund type" group>
                    <ControlRow><Checkbox label="Pension fund" /></ControlRow>
                  </Field>
                </FormGrid>
              </Panel>
            </SectionPane>

            <SectionPane on={section === "investor"}>
              <Panel title="Investor">
                <PanelNote tall>Investor allocations for partnerships. Not built in this prototype.</PanelNote>
              </Panel>
            </SectionPane>
        </RecordBody>
      </RecordColumns>

      {confirming ? (
        <FooterBar note={<span className="text-[13px] text-neutral-800">Discard this portfolio? Your entries will be lost.</span>}>
          <Button onClick={() => setConfirming(false)}>Keep editing</Button>
          <Button variant="danger" onClick={onCancel}>Discard</Button>
        </FooterBar>
      ) : (
        <FooterBar
          note={
            missing.length ? (
              <button type="button" onClick={() => { setTried(true); setSection("detail"); }} className={tried ? "flex max-w-full items-center gap-1.5 text-left text-rose-700 hover:underline" : "flex max-w-full items-center gap-1.5 text-left text-neutral-500 hover:underline"}>
                {tried && <CircleAlert size={14} className="shrink-0" />}
                <span className="truncate">
                  {missing.length} required field{missing.length > 1 ? "s" : ""} left: {missing.map((k) => REQUIRED_LABELS[k]).join(", ")}
                </span>
              </button>
            ) : (
              <span className="flex items-center gap-1.5">
                <CircleCheck size={14} className="text-emerald-600" /> {saved ? "Saved. You can keep editing." : "All required fields are complete."}
              </span>
            )
          }
        >
          <Button onClick={cancel}>{saved ? "Close" : "Cancel"}</Button>
          <Button variant="primary" icon={<Save size={14} />} onClick={save}>Save portfolio</Button>
        </FooterBar>
      )}
    </RecordScreen>
  );
}

/* ── Sections ─────────────────────────────────────────────────────── */

function AccountingSection() {
  const [hedge, setHedge] = useState(false);
  const hedgeColumns = useMemo(() => hedgeColumnsFor(hedge), [hedge]);
  return (
    <>
      <Panel title="Moving average market and treatment">
        <FormGrid>
          <Field label="Quarterly amortization %"><NumberInput defaultValue="5.00" /></Field>
          <Field label="Deal ID on acquisitions"><Select options={["Do not require", "Require"]} /></Field>
          <Field label="Discount note treatment"><Select options={["Accrete discount · scientific", "Accrete discount · straight line", "No accretion"]} /></Field>
          <Field label="Short sale treatment"><Select options={["Do not net short sales", "Net short sales"]} /></Field>
        </FormGrid>
      </Panel>

      <Panel title="Foreign exchange">
        <FormGrid>
          <Field label="FX rate source"><Select options={["None", "Vendor A", "Vendor B"]} /></Field>
          <Field label="Forward valuation FX rate source"><Select options={["None", "Vendor A", "Vendor B"]} /></Field>
          <Field label="Stale FX rate tolerance (days)"><NumberInput defaultValue="32767" /></Field>
          <Field label="Alternative FX gain/loss effective date"><DateInput /></Field>
        </FormGrid>
      </Panel>

      <PanelRow>
        <Panel title="General ledger group">
          <FormGrid two>
            <Field label="Contribution / withdrawal"><Select options={["—", "Capital", "Operating"]} /></Field>
            <Field label="Income / expense"><Select options={["—", "Investment income", "Operating"]} /></Field>
          </FormGrid>
        </Panel>
        <Panel title="Repo collateral">
          <FormGrid two>
            <Field label="Repos default %"><NumberInput defaultValue="102.0000" /></Field>
            <Field label="Loans default %"><NumberInput defaultValue="102.0000" /></Field>
            <Field label="Collateral treatment" wide group><ControlRow><Checkbox label="Use enhanced functionality" disabled /></ControlRow></Field>
          </FormGrid>
        </Panel>
      </PanelRow>

      <SubGrid
        title="Auto FX trade hedge"
        actions={<Checkbox label="Auto FX trade hedge on" checked={hedge} onChange={setHedge} />}
        columns={hedgeColumns}
        data={HEDGE_ROWS}
      />
    </>
  );
}

const REDIRECT = "Redirect manager cash";

/* Fields here depend on a switch above them: the cash application fields on
 * "Cash application on", the redirect fields on the manager cash election. */
function CashSection({ currency }: { currency: string }) {
  const [on, setOn] = useState(false);
  const [election, setElection] = useState("Accumulate manager cash");
  const [scope, setScope] = useState<"all" | "selected">("selected");
  const redirect = election === REDIRECT;
  return (
    <>
      <PanelRow>
        <Panel title="Cash application">
          <FormGrid two>
            <Field label="Cash application" group>
              <ControlRow><Checkbox label="Cash application on" checked={on} onChange={setOn} /></ControlRow>
            </Field>
            <Field label="Status effective date"><DateInput disabled={!on} /></Field>
            <Field label="Cash tolerance" hint={currency ? `In ${currency.split(" · ")[0]}` : "In the portfolio currency"}><NumberInput defaultValue="0.00" disabled={!on} /></Field>
            <Field label="Days tolerance"><NumberInput defaultValue="0" disabled={!on} /></Field>
            <Field label="Balance initialization date"><DateInput disabled={!on} /></Field>
          </FormGrid>
        </Panel>
        <Panel title="Variation margin">
          <div className="flex flex-col gap-3 px-4 py-4">
            <Checkbox label="Futures cash movement" />
            <Checkbox label="Cleared swap cash movement" />
          </div>
        </Panel>
      </PanelRow>
      <PanelRow>
        <Panel title="Manager cash">
          <FormGrid two>
            <Field label="Manager cash election" wide>
              <Select value={election} onChange={setElection} options={["Accumulate manager cash", REDIRECT]} />
            </Field>
          </FormGrid>
        </Panel>
        <Panel title="Redirect manager cash" actions={redirect ? undefined : <span className="text-[12px] text-neutral-400">Applies when the election is Redirect</span>}>
          <FormGrid two>
            <Field label="From manager groups" group>
              <ControlRow>
                <Segmented value={scope} onChange={setScope} disabled={!redirect} options={[{ value: "all", label: "All" }, { value: "selected", label: "Selected" }]} />
              </ControlRow>
            </Field>
            <Field label="To manager group"><Select options={["—", ...MANAGER_GROUPS]} disabled={!redirect} /></Field>
            {scope === "selected" && (
              <Field label="Groups to redirect" wide group>
                <ControlRow>{MANAGER_GROUPS.map((g) => <Checkbox key={g} label={g} disabled={!redirect} />)}</ControlRow>
              </Field>
            )}
          </FormGrid>
        </Panel>
      </PanelRow>
    </>
  );
}

type PriceRow = { group: string };

/* Tick rows, choose a source, apply: the ticked rows take it. */
function PricingSection() {
  const [sources, setSources] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string[]>([]);
  const [bulk, setBulk] = useState("None");
  const all = picked.length === ISSUE_GROUPS.length;

  const columns = useMemo<MRT_ColumnDef<PriceRow>[]>(
    () => [
      {
        id: "pick",
        header: "Tick",
        size: 44,
        Header: () => <Checkbox aria-label="Tick every issue group" checked={all} onChange={(v) => setPicked(v ? ISSUE_GROUPS : [])} />,
        Cell: ({ row }) => (
          <Checkbox
            aria-label={`Tick ${row.original.group}`}
            checked={picked.includes(row.original.group)}
            onChange={(v) => setPicked((cur) => (v ? [...cur, row.original.group] : cur.filter((g) => g !== row.original.group)))}
          />
        ),
      },
      { accessorKey: "group", header: "Minor issue group", size: 320 },
      {
        id: "source",
        header: "Price source",
        size: 280,
        Cell: ({ row }) => (
          <Select
            cell
            aria-label={`Price source for ${row.original.group}`}
            value={sources[row.original.group] ?? "None"}
            onChange={(v) => setSources((cur) => ({ ...cur, [row.original.group]: v }))}
            options={PRICE_SOURCES}
            className={(sources[row.original.group] ?? "None") === "None" ? "text-neutral-500" : undefined}
          />
        ),
      },
    ],
    [sources, picked, all],
  );
  const data = useMemo(() => ISSUE_GROUPS.map((group) => ({ group })), []);

  return (
    <>
      <Panel title="Price rules">
        <FormGrid>
          <Field label="Stale price (days)"><NumberInput defaultValue="40" /></Field>
          <Field label="Options" wide group>
            <ControlRow>
              <Checkbox label="Enable price source by basis" />
              <Checkbox label="Default to acquisition price" />
            </ControlRow>
          </Field>
        </FormGrid>
      </Panel>
      <SubGrid
        title="Price settings"
        actions={
          <div className="flex items-center gap-2">
            <span className="text-[12px] whitespace-nowrap text-neutral-500">Set in bulk</span>
            <Select cell aria-label="Price source for the ticked groups" value={bulk} onChange={setBulk} options={PRICE_SOURCES} className="w-48" />
            <Button
              size="sm"
              disabled={!picked.length}
              onClick={() => {
                setSources((cur) => ({ ...cur, ...Object.fromEntries(picked.map((g) => [g, bulk])) }));
                setPicked([]);
              }}
            >
              {picked.length ? `Apply to ${picked.length} ticked` : "Tick rows to apply"}
            </Button>
          </div>
        }
        columns={columns}
        data={data}
      />
    </>
  );
}

/* ── Sub-grids ────────────────────────────────────────────────────── */

type Basis = { basis: string; priority: number };
const BASES = ["Stat", "GAAP", "Tax", "Fourth"];

/* Bases are processed in the order shown. Move a row to change its priority. */
function BasesGrid() {
  const [order, setOrder] = useState(BASES);
  const data = useMemo(() => order.map((basis, i) => ({ basis, priority: i + 1 })), [order]);
  const columns = useMemo<MRT_ColumnDef<Basis>[]>(() => {
    const move = (i: number, by: number) =>
      setOrder((cur) => {
        const next = [...cur];
        [next[i], next[i + by]] = [next[i + by], next[i]];
        return next;
      });
    return [
      { id: "reviewed", header: "Reviewed", size: 100, Cell: ({ row }) => <Checkbox defaultChecked aria-label={`${row.original.basis} reviewed`} /> },
      { accessorKey: "basis", header: "Basis", size: 140 },
      { id: "status", header: "Status", size: 160, Cell: ({ row }) => <Select cell aria-label={`${row.original.basis} status`} options={["Active", "Inactive"]} /> },
      { id: "init", header: "Initialization date", size: 190, Cell: ({ row }) => <DateInput cell aria-label={`${row.original.basis} initialization date`} /> },
      { accessorKey: "priority", header: "Priority", size: 90, muiTableHeadCellProps: { align: "right" }, muiTableBodyCellProps: { align: "right" } },
      {
        id: "move",
        header: "Move",
        size: 80,
        Cell: ({ row }) => (
          <div className="flex">
            <IconButton label={`Move ${row.original.basis} up`} disabled={row.index === 0} onClick={() => move(row.index, -1)}><ArrowUp size={14} /></IconButton>
            <IconButton label={`Move ${row.original.basis} down`} disabled={row.index === BASES.length - 1} onClick={() => move(row.index, 1)}><ArrowDown size={14} /></IconButton>
          </div>
        ),
      },
    ];
  }, []);
  return <SubGrid title="Accounting basis" actions={<Button size="sm" disabled>Basis detail</Button>} columns={columns} data={data} getRowId={(r) => r.basis} />;
}

const USER_COLUMNS: MRT_ColumnDef<{ status: string; required: string; name: string; value: string }>[] = [
  { accessorKey: "status", header: "Status", size: 110 },
  { accessorKey: "required", header: "Required", size: 100 },
  { accessorKey: "name", header: "User defined field name", size: 260 },
  { accessorKey: "value", header: "Value", size: 260 },
];

type HedgeRow = { rule: string; options: string[] };
const HEDGE_ROWS: HedgeRow[] = [
  { rule: "General ledger group", options: ["—", "Capital", "Operating"] },
  { rule: "Tax code", options: ["—", "Section 988", "Section 1256"] },
  { rule: "Issue type", options: ["—", "FX forward", "FX spot"] },
  { rule: "Delivery method", options: ["—", "Deliverable", "Non-deliverable"] },
];
/* The matrix always shows; its cells take input only while the hedge is on. */
const hedgeColumnsFor = (on: boolean): MRT_ColumnDef<HedgeRow>[] => [
  { accessorKey: "rule", header: "Default", size: 200 },
  ...["Cover", "Speculative", "Economic hedge"].map(
    (header): MRT_ColumnDef<HedgeRow> => ({
      id: header,
      header,
      size: 190,
      Cell: ({ row }) => <Select cell aria-label={`${row.original.rule}, ${header}`} options={row.original.options} disabled={!on} />,
    }),
  ),
];
