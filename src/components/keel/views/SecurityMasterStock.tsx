/* Keel — Security master, common stock.
 *
 * The sections a common stock has, and their contents. They follow the
 * reference: Detail; Accounting with Credit status, Credit adjustment and
 * Country specific under it; Operation data; Conversion data; User fields;
 * Fee income / expense.
 *
 * A field that does not apply to this security shows "—" when reading and a
 * disabled control when editing. */

import type { MRT_ColumnDef } from "material-react-table";
import type { ReactNode } from "react";
import type { SecurityInfo } from "../data";
import { Checkbox, ControlRow, DateInput, Field, LookupField, NumberInput, Select, TextInput } from "../form";
import { FormGrid, Panel, PanelHeading, PanelRow } from "../record";
import { EditableGrid, SubGrid } from "../SubGrid";

const USD = "USD · US Dollar";
const CURRENCIES = [USD, "EUR · Euro", "GBP · Pound"];
const YES_NO = ["No", "Yes"];
const NONE = ["None"];

type SectionProps = { e: boolean; sec: SecurityInfo };

export function StockSection({ id, editing, sec }: { id: string; editing: boolean; sec: SecurityInfo }) {
  const p = { e: editing, sec };
  switch (id) {
    case "detail":
      return <Detail {...p} />;
    case "accounting":
      return <Accounting {...p} />;
    case "credit":
      return <CreditStatus {...p} />;
    case "creditAdj":
      return <CreditAdjustment {...p} />;
    case "country":
      return <CountrySpecific {...p} />;
    case "conversion":
      return <Conversion {...p} />;
    case "user":
      return <SubGrid title="User fields" columns={userColumns(editing)} data={USER_FIELDS} />;
    case "fees":
      return (
        <EditableGrid
          title="Fee income"
          readOnly={!editing}
          empty={editing ? "No fee income. Choose Add to enter one." : "No fee income."}
          columns={[
            { key: "description", header: "Description", width: 300 },
            { key: "structure", header: "Structure", width: 200, options: ["Flat", "Tiered", "Percent of principal"] },
            { key: "form", header: "Form", width: 160, options: ["Cash", "Capitalized"] },
          ]}
        />
      );
    default:
      return null;
  }
}

/* A dropdown field. `off` marks one that does not apply to this security. */
function pick(e: boolean, label: string, value: string, options: string[] = NONE, opts: { off?: boolean; required?: boolean; wide?: boolean } = {}): ReactNode {
  const all = [...new Set([value, ...options])];
  return (
    <Field key={label} label={label} required={opts.required} wide={opts.wide} value={value === "None" || opts.off ? "" : value} editing={e}>
      <Select defaultValue={value} options={all} disabled={opts.off} />
    </Field>
  );
}
function text(e: boolean, label: string, value = "", opts: { mono?: boolean; required?: boolean; wide?: boolean } = {}): ReactNode {
  return (
    <Field key={label} label={label} required={opts.required} wide={opts.wide} mono={opts.mono} value={value} editing={e}>
      <TextInput defaultValue={value} mono={opts.mono} />
    </Field>
  );
}
function num(e: boolean, label: string, value: string, off?: boolean): ReactNode {
  return (
    <Field key={label} label={label} value={off ? "" : value} editing={e}>
      <NumberInput defaultValue={value} disabled={off} />
    </Field>
  );
}
function date(e: boolean, label: string, off?: boolean): ReactNode {
  return (
    <Field key={label} label={label} value="" editing={e}>
      <DateInput disabled={off} />
    </Field>
  );
}
/* A yes / no setting shown as one checkbox. */
function flag(e: boolean, caption: string, label: string, off?: boolean): ReactNode {
  return (
    <Field key={label} label={caption} group value="No" editing={e}>
      <ControlRow><Checkbox label={label} disabled={off} /></ControlRow>
    </Field>
  );
}
/* A checkbox that, when ticked, takes a reason from a list. */
function listed(e: boolean, label: string, off?: boolean): ReactNode {
  return (
    <Field key={label} label={label} group value="No" editing={e}>
      <div className="flex items-center gap-2">
        <Checkbox aria-label={label} disabled={off} />
        <Select aria-label={`${label} reason`} options={[""]} disabled />
      </div>
    </Field>
  );
}

/* ── Detail ───────────────────────────────────────────────────────── */

function Detail({ e, sec }: SectionProps) {
  return (
    <>
      <Panel title="Identification">
        <FormGrid>
          {text(e, "Security ID", sec.secId, { mono: true, required: true })}
          {pick(e, "Security ID type", sec.secIdType, ["CUSIP", "ISIN", "LOCAL"], { required: true })}
          <Field label="Issuer" required group value={`${sec.issuerId} · ${sec.issuer}`} editing={e}>
            <LookupField defaultValue={sec.issuerId} name={sec.issuer} lookup="issuer" lookupLabel="Look up issuer" />
          </Field>
          {text(e, "Symbol", sec.secId.split("-")[0])}
          {text(e, "Issue description", `${sec.issuer} common shares`, { wide: true })}
        </FormGrid>
      </Panel>

      <PanelRow>
        <Panel title="Dividend and currency">
          <FormGrid two>
            {pick(e, "Dividend calculation", "Normal", ["Normal", "Special", "None"])}
            {pick(e, "Exchange", "US · New York Stock Exchange", ["US · New York Stock Exchange", "US · Nasdaq", "GB · London Stock Exchange"], { required: true })}
            {pick(e, "Principal currency", USD, CURRENCIES)}
            {pick(e, "Income currency", USD, CURRENCIES)}
            {num(e, "Unit precision", "2")}
            {num(e, "Shares outstanding", "0")}
          </FormGrid>
        </Panel>
        <EditableGrid
          title="Indicated annual dividend history"
          readOnly={!e}
          empty={e ? "No dividend rates. Choose Add to enter one." : "No dividend rates."}
          columns={[
            { key: "rate", header: "Rate per share", width: 140, num: true },
            { key: "effective", header: "Effective date", width: 150 },
            { key: "validated", header: "Last validated", width: 150 },
          ]}
        />
      </PanelRow>

      <EditableGrid
        title="Alternate security IDs"
        readOnly={!e}
        empty={e ? "No alternate IDs. Choose Add to enter one." : "No alternate IDs."}
        columns={[
          { key: "type", header: "Security ID type", width: 200, options: ["CUSIP", "ISIN", "LOCAL"] },
          { key: "id", header: "Alternate security ID", width: 260 },
          { key: "vendor", header: "Vendor security ID", width: 260 },
        ]}
      />

      <Panel title="Contractual sale restriction data">
        <FormGrid two>
          {pick(e, "Subject to contractual sale restriction", "No", YES_NO)}
          {pick(e, "Contractual sale restriction type", "None", ["None", "Lock-up", "Regulatory"])}
          {date(e, "Restriction end date")}
          {text(e, "Restriction lapse reason")}
        </FormGrid>
      </Panel>
    </>
  );
}

/* ── Accounting ───────────────────────────────────────────────────── */

const GL_GROUP = "Listed common stock";

function Accounting({ e }: SectionProps) {
  return (
    <>
      <Panel title="General ledger">
        <FormGrid two>
          {pick(e, "GL group", GL_GROUP, [GL_GROUP, "Unlisted common stock", "Mutual fund shares"])}
          {pick(e, "Withholding tax group", "Common stocks", ["Common stocks", "Preferred stocks", "Exempt"])}
          {pick(e, "Tax class", "Stock – 50% dividend exclusion", ["Stock – 50% dividend exclusion", "Stock – fully taxable"])}
          {pick(e, "Tax calculation", "Use withholding tax definitions", ["Use withholding tax definitions", "No withholding"])}
          <Field label="Short term GL group" value={GL_GROUP} />
          <Field label="Cash equivalent GL group" value={GL_GROUP} />
          <Field label="Securities lending GL group" value="" />
        </FormGrid>
        <PanelHeading>Accounting indicators</PanelHeading>
        <div className="px-4 pt-2 pb-4">
          <ControlRow>
            {["Solely payments of P & I (SPPI)", "Creditor relationship in substance", "Substantive credit enhancement", "Meaningful cash flows"].map((l) => (
              <Checkbox key={l} label={l} disabled={!e} />
            ))}
          </ControlRow>
        </div>
      </Panel>

      <Panel title="NAIC data">
        <FormGrid two>
          {pick(e, "NAIC group", "Issuer NAIC group")}
          {pick(e, "Schedule DB group", "None", NONE, { off: true })}
          {pick(e, "NAIC BA group", "Use issuer NAIC BA group")}
          {pick(e, "IMR / AVR", "None", NONE, { off: true })}
          {pick(e, "NAIC subgroup", "None")}
          {date(e, "IMR maturity date", true)}
          {pick(e, "RBC affiliates group", "None", NONE, { off: true })}
          {pick(e, "FHLB capital stock", "No", YES_NO)}
          {pick(e, "Investment category", "Equity – investment mutual funds", ["Equity – investment mutual funds", "Equity – unaffiliated common"])}
          {pick(e, "Structured note", "None", NONE, { off: true })}
          {pick(e, "AVR / RBC MM class", "None")}
          {pick(e, "Mortgage referenced", "None", NONE, { off: true })}
          {pick(e, "Affiliated investment subsidiaries", "None", NONE, { off: true })}
          {pick(e, "Property type", "None")}
          {pick(e, "Filing exemption eligible", "None", ["None", ...YES_NO])}
          {pick(e, "Capital structure code", "0 None")}
          {pick(e, "Systematic value treatment", "None", NONE, { off: true })}
          {pick(e, "Rolling short term investment", "No", YES_NO)}
          {date(e, "Effective date, all portfolios", true)}
          {flag(e, "Fund type", "Diversified fund")}
          {pick(e, "Related party type", "6 Not a related party investment", ["6 Not a related party investment", "1 Parent", "2 Subsidiary"])}
          {pick(e, "Financial asset backed", "No", YES_NO)}
          {pick(e, "Foreign open-end registered fund", "No", YES_NO)}
          {pick(e, "Historical NAIC group", "Other cash equivalents", ["Other cash equivalents", "Common stock"])}
          {pick(e, "Foreign mutual fund (not registered)", "No", YES_NO)}
          {pick(e, "Historical NAIC subgroup", "None")}
          {pick(e, "NAIC recognized security ID", "No", YES_NO)}
          {pick(e, "Private security code", "None")}
        </FormGrid>
      </Panel>

      <EditableGrid
        title="Related party type by portfolio"
        readOnly={!e}
        empty={e ? "No portfolio has its own related party type. Choose Add to set one." : "No portfolio has its own related party type."}
        columns={[
          { key: "portfolio", header: "Portfolio", width: 160, options: ["GLB-FI-A", "GLB-FI-B", "GLB-FI-C", "CORE-PLUS"] },
          { key: "name", header: "Portfolio short name", width: 240 },
          { key: "type", header: "Related party type", width: 260, options: ["6 Not a related party investment", "1 Parent", "2 Subsidiary"] },
        ]}
      />
    </>
  );
}

/* ── Credit status ────────────────────────────────────────────────── */

function CreditStatus({ e, sec }: SectionProps) {
  return (
    <>
      <Panel title="Creditor">
        <FormGrid two>
          <Field label="Creditor" required group value={`${sec.issuerId} · ${sec.issuer}`} editing={e}>
            <LookupField defaultValue={sec.issuerId} name={sec.issuer} lookup="issuer" lookupLabel="Look up creditor" />
          </Field>
          {pick(e, "Credit reporting class", "None", NONE, { off: true })}
        </FormGrid>
      </Panel>
      <EditableGrid
        title="Credit enhancement providers"
        readOnly={!e}
        empty={e ? "No providers. Choose Add to enter one." : "No providers."}
        columns={[
          { key: "provider", header: "Provider", width: 140 },
          { key: "name", header: "Provider name", width: 240 },
          { key: "pct", header: "Percent", width: 110, num: true },
          { key: "comments", header: "Comments", width: 280 },
        ]}
      />
      <PanelRow>
        <Panel title="Lists">
          <FormGrid two>
            {listed(e, "Watch list")}
            {listed(e, "Problem list", true)}
            {text(e, "Late payments")}
          </FormGrid>
        </Panel>
        <Panel title="Credit default">
          <FormGrid two>
            {listed(e, "Income default", true)}
            {listed(e, "Principal default", true)}
            {listed(e, "Service fee default")}
          </FormGrid>
        </Panel>
      </PanelRow>
    </>
  );
}

/* ── Credit adjustment ────────────────────────────────────────────── */

type BasisRow = { basis: string };
const ALL_BASES: BasisRow[] = ["Stat", "GAAP", "Tax", "Fourth", "Management"].map((basis) => ({ basis }));
const BOOK_BASES = ALL_BASES.filter((b) => b.basis !== "Tax");

const BASIS: MRT_ColumnDef<BasisRow> = { accessorKey: "basis", header: "Basis", size: 140 };
const tick = (e: boolean, header: string, size = 150): MRT_ColumnDef<BasisRow> => ({
  id: header,
  header,
  size,
  Cell: ({ row }) => <Checkbox disabled={!e} aria-label={`${row.original.basis}: ${header}`} />,
});
const dated = (e: boolean): MRT_ColumnDef<BasisRow> => ({
  id: "effective",
  header: "Effective date",
  size: 160,
  Cell: ({ row }) => (e ? <DateInput cell aria-label={`${row.original.basis}: effective date`} /> : <span className="text-neutral-400">—</span>),
});

function CreditAdjustment({ e }: SectionProps) {
  return (
    <>
      <PanelRow>
        <Panel title="Book value adjustment">
          <FormGrid two>
            {pick(e, "Book value adjustment", "None", NONE, { off: true })}
            {num(e, "Book value adjustment price", "0", true)}
            {flag(e, "Recovery", "Partial recovery", true)}
          </FormGrid>
        </Panel>
        <SubGrid title="Book value adjustment by basis" columns={[BASIS, tick(e, "Book value adjustment", 200)]} data={BOOK_BASES} />
      </PanelRow>
      <SubGrid
        title="Credit impaired security elections"
        columns={[BASIS, tick(e, "Use prospective"), dated(e), tick(e, "Use impaired cash flows", 190), tick(e, "EITF 99-20", 120), tick(e, "SOP 03-3", 120)]}
        data={ALL_BASES}
      />
      <SubGrid title="Amortization turn off" columns={[BASIS, tick(e, "Turn off", 120), dated(e)]} data={ALL_BASES} />
    </>
  );
}

/* ── Country specific ─────────────────────────────────────────────── */

function CountrySpecific({ e }: SectionProps) {
  return (
    <>
      <Panel title="Bermuda">
        <FormGrid two>
          {pick(e, "BMA group", "None")}
          {pick(e, "BMA ownership vehicle", "None")}
          {flag(e, "BMA exemption", "Exempt")}
          {pick(e, "BMA asset classification", "None")}
          {pick(e, "BMA disclosure category", "None")}
          {pick(e, "BMA asset type", "None")}
        </FormGrid>
      </Panel>
      <Panel title="Mexico">
        <FormGrid two>
          {text(e, "Mexico issuer code")}
          {pick(e, "Issuer type", "None")}
          {text(e, "Mexico series")}
          {pick(e, "Coupon rate reference", "None")}
          {text(e, "Mexico instrument type")}
          {pick(e, "Coupon rule", "None")}
          {flag(e, "Registration", "Registered")}
          {flag(e, "Trading", "Title traded")}
          {pick(e, "Level 1 code", "110 Investments")}
          {pick(e, "Level 2 code", "01 Securities & derivatives")}
          {pick(e, "Level 3 code", "01 Securities")}
          {pick(e, "Level 4 code", "None")}
        </FormGrid>
      </Panel>
    </>
  );
}

/* ── Conversion data ──────────────────────────────────────────────── */

function Conversion({ e }: SectionProps) {
  return (
    <>
      <EditableGrid
        title="Conversion"
        readOnly={!e}
        empty={e ? "No conversions. Choose Add to enter one." : "This security does not convert."}
        columns={[
          { key: "start", header: "Start date", width: 130 },
          { key: "end", header: "End date", width: 130 },
          { key: "price", header: "Price", width: 110, num: true },
          { key: "ratio", header: "Ratio", width: 110, num: true },
          { key: "sec", header: "Security ID", width: 160 },
          { key: "type", header: "Security ID type", width: 160, options: ["CUSIP", "ISIN", "LOCAL"] },
        ]}
      />
      <Panel title="Conversion terms">
        <FormGrid two>{flag(e, "Conversion", "Mandatory conversion", true)}</FormGrid>
      </Panel>
    </>
  );
}

/* ── User fields ──────────────────────────────────────────────────── */

type UserRow = { status: string; name: string; value: string };
const USER_FIELDS: UserRow[] = [
  { status: "Active", name: "Listing tier", value: "" },
  { status: "Active", name: "Index membership", value: "" },
];
const userColumns = (e: boolean): MRT_ColumnDef<UserRow>[] => [
  { accessorKey: "status", header: "Status", size: 110 },
  { id: "required", header: "Required", size: 100, Cell: () => <span className="text-neutral-400">—</span> },
  { accessorKey: "name", header: "User defined field name", size: 240 },
  {
    accessorKey: "value",
    header: "Value",
    size: 260,
    Cell: ({ row }) =>
      e ? <TextInput cell aria-label={row.original.name} defaultValue={row.original.value} /> : row.original.value || <span className="text-neutral-400">—</span>,
  },
];
