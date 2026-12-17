/* Keel — Transaction record.
 *
 * One transaction, opened from a grid. It follows the record layout the
 * security master and portfolio use:
 * - Read mode shows values as text. Modify switches to inputs, and Save and
 *   Cancel stay pinned at the bottom while you edit.
 * - Post sits in the header with its variants behind the arrow. It is only
 *   available while the transaction is not posted and not being edited.
 * - Sections follow the reference: Trade detail with Fee detail under it,
 *   Additional information, User fields, Country specific and PCD values.
 *   Segments is listed but locked.
 * Figures not held on the grid row (price, accrued income, fees) are derived
 * from it, so the screen always agrees with the grid. */

import { CircleAlert, CircleCheck, Pause, Pencil, Printer, Save } from "lucide-react";
import type { MRT_ColumnDef } from "material-react-table";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useAssist } from "../assist";
import { useEdit } from "../useEdit";
import { securityInfo } from "../data";
import { Checkbox, ControlRow, DateInput, Field, LookupField, NumberInput, Select, TextInput } from "../form";
import {
  FooterBar, FormGrid, Panel, PanelNote, PanelRow, RecordBody, RecordColumns, RecordHeader, RecordScreen, MessageBar, SectionList, SectionPane, DiscardDialog, EditTag,
  type SectionItem,
} from "../record";
import { EditableGrid, SubGrid } from "../SubGrid";
import type { Transaction } from "../types";
import { Button, Num, SplitButton, StatusChip } from "../ui";

type SectionId = "trade" | "fees" | "more" | "segments" | "user" | "country" | "pcd";

const SECTIONS: SectionItem<SectionId>[] = [
  { id: "trade", label: "Trade detail", required: true },
  { id: "fees", label: "Fee detail", child: true },
  { id: "more", label: "Additional information" },
  { id: "segments", label: "Segments", locked: "This portfolio is not segmented" },
  { id: "user", label: "User fields" },
  { id: "country", label: "Country specific" },
  { id: "pcd", label: "PCD values" },
];

/* ── Reference data ───────────────────────────────────────────────── */

const BROKERS = ["MRL - Merrow & Lyle", "TDW - Tidewater Securities", "HXB - Hexham Brokerage"];
const MANAGERS = ["HAV - Havel Asset Management", "INT - Internal desk", "QRY - Quarry Capital"];
const PROGRAMS = ["None", "Core fixed income", "Liability matching", "Opportunistic"];
const SOURCES = ["Manual entry", "Order management feed", "Custodian file"];
const BANK = { code: "CCB", name: "Calloway Custody Bank" };
const BASES = ["GAAP", "Tax", "Fourth", "Management", "Stat"];
const NONE = ["None"];

const money = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const units = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 4 });
/** 06/01/2024 to 2024-06-01, the form a date input takes. */
const iso = (d: string) => d.replace(/(\d\d)\/(\d\d)\/(\d{4})/, "$3-$1-$2");

type Props = {
  row: Transaction | undefined;
  onPost: (rows: Transaction[]) => void;
  onNotify: (msg: string) => void;
  /** Closes the tab. Absent in the side panel, which has its own close. */
  onClose?: () => void;
};

export function TransactionRecord({ row, onPost, onNotify, onClose }: Props) {
  const [section, setSection] = useState<SectionId>("trade");
  const edit = useEdit();
  const editing = edit.editing;
  /* The two figures a transaction cannot be saved without. */
  const [unitsText, setUnitsText] = useState("");
  const [principalText, setPrincipalText] = useState("");
  const [cashText, setCashText] = useState("");
  const [tried, setTried] = useState(false);

  /* An assistant can open the record with corrected figures filled in. They are
   * still the person's to check, change and save. */
  const assistant = useAssist();
  const fill = row && assistant?.assist.fillFor(row.ta, assistant.found);
  const correcting = !!row && assistant?.host.correcting === row.ta;
  const [started, setStarted] = useState(false);
  if (correcting !== started) {
    setStarted(correcting);
    if (correcting && row) {
      const v = { ...row, ...fill?.values };
      setUnitsText(String(v.units));
      setPrincipalText(v.principal.toFixed(2));
      setCashText(v.settleCash.toFixed(2));
      setTried(false);
      setSection("trade");
      edit.start();
      edit.touch();
    }
  }
  const took = assistant?.host.correct;
  useEffect(() => {
    if (correcting) took?.(null);
  });
  const report = assistant?.host.onEditing;
  const ta = row?.ta;
  useEffect(() => {
    if (ta === undefined || !report) return;
    report(ta, editing);
    return () => report(ta, false);
  }, [ta, editing, report]);

  if (!row)
    return (
      <RecordScreen>
        <RecordBody>
          <Panel title="Transaction">
            <PanelNote tall title="This transaction is no longer in the ledger">
              It may have been removed since the tab was opened. Close the tab and open it again from a grid.
            </PanelNote>
          </Panel>
        </RecordBody>
      </RecordScreen>
    );

  const sec = securityInfo(row.secId);
  const missing = [!unitsText.trim() && "Units", !principalText.trim() && "Principal"].filter(Boolean) as string[];
  const canPost = row.status === "Not Posted" && !editing;

  const modify = () => {
    setUnitsText(String(row.units));
    setPrincipalText(row.principal.toFixed(2));
    setCashText(row.settleCash.toFixed(2));
    setTried(false);
    edit.start();
  };
  const save = () => {
    if (missing.length) {
      setTried(true);
      setSection("trade");
      return;
    }
    edit.saved();
    const read = (text: string, was: number) => {
      const n = Number(text.replace(/,/g, ""));
      return Number.isFinite(n) ? n : was;
    };
    const values = { units: read(unitsText, row.units), principal: read(principalText, row.principal), settleCash: read(cashText, row.settleCash) };
    if (assistant && (values.units !== row.units || values.principal !== row.principal || values.settleCash !== row.settleCash)) return assistant.host.update(row.ta, values);
    onNotify(`Transaction ${row.ta} saved`);
  };
  const outside = (what: string) => onNotify(`${what} is not part of the prototype`);

  /** Under a figure: what the assistant suggests, or what was there before it was taken. */
  const suggest = (key: "units" | "principal" | "settleCash", text: string, put: (v: string) => void): ReactNode => {
    const to = fill?.values[key];
    if (to === undefined) return undefined;
    const show = (v: number) => (key === "units" ? String(v) : v.toFixed(2));
    const taken = text === show(to);
    return (
      <span className="text-neutral-600">
        {taken ? `Was ${money(row[key])}. ` : `Keel suggests ${money(to)}. `}
        <button
          type="button"
          onClick={() => {
            put(show(taken ? row[key] : to));
            edit.touch();
          }}
          className="font-medium text-keel underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-keel"
        >
          {taken ? "Put it back" : "Use it"}
        </button>
      </span>
    );
  };

  const sections = SECTIONS.map((s) => ({
    ...s,
    trailing:
      s.id === "trade" && editing && tried && missing.length ? (
        <span className="bg-rose-100 px-1 text-[11px] font-medium text-rose-800 tabular-nums">{missing.length}</span>
      ) : undefined,
  }));

  return (
    <RecordScreen onTouch={edit.touch}>
      {edit.asking && <DiscardDialog onKeep={edit.keepEditing} onDiscard={edit.discard} />}
      <RecordHeader
        kind={row.type}
        title={String(row.ta)}
        mono
        description={row.issuer}
        facts={[
          { label: "Security", value: <span className="font-mono text-[12px]">{row.secId}</span> },
          { label: "Type", value: row.secIdType },
          { label: "Currency", value: sec.currency },
        ]}
        status={editing ? <EditTag changed={edit.changed} /> : <StatusChip status={row.status} />}
        actions={
          <>
            <Button variant="ghost" size="sm" icon={<Printer size={14} />} onClick={() => outside("Print")}>Print</Button>
            <Button variant="ghost" size="sm" icon={<Pause size={13} />} disabled={row.status !== "Not Posted" || editing} onClick={() => outside("Suspend")}>
              Suspend
            </Button>
            <SplitButton
              size="sm"
              icon={<CircleCheck size={14} />}
              disabled={!canPost}
              onClick={() => onPost([row])}
              menuLabel="More ways to post"
              items={[
                { label: "Post", onSelect: () => onPost([row]) },
                { label: "Post and close", disabled: !onClose, onSelect: () => (onPost([row]), onClose?.()) },
              ]}
            >
              Post
            </SplitButton>
            {!editing && (
              <Button variant="primary" size="sm" icon={<Pencil size={13} />} disabled={row.status === "Deleted"} onClick={modify}>
                Modify
              </Button>
            )}
          </>
        }
      />

      {editing && fill && (
        <MessageBar>
          Keel suggests a correction: {fill.source}. Nothing changes until you save, and the transaction then needs posting again.
        </MessageBar>
      )}

      <RecordColumns>
        <SectionList label="Transaction sections" sections={sections} current={section} onSelect={setSection} />
        <RecordBody>
          <SectionPane on={section === "trade"}>
            <TradeSection
              row={row}
              e={editing}
              unitsText={unitsText}
              principalText={principalText}
              onUnits={setUnitsText}
              onPrincipal={setPrincipalText}
              cashText={cashText}
              onCash={setCashText}
              hints={{ units: suggest("units", unitsText, setUnitsText), principal: suggest("principal", principalText, setPrincipalText), settleCash: suggest("settleCash", cashText, setCashText) }}
              tried={tried}
            />
          </SectionPane>
          <SectionPane on={section === "fees"}>
            <FeeSection row={row} e={editing} />
          </SectionPane>
          <SectionPane on={section === "more"}>
            <MoreSection row={row} e={editing} />
          </SectionPane>
          <SectionPane on={section === "user"}>
            <SubGrid title="User fields" columns={userColumns(editing)} data={USER_FIELDS} empty="No user fields are set up for transactions." />
          </SectionPane>
          <SectionPane on={section === "country"}>
            <Panel title="Mexico">
              <FormGrid>
                <Field label="Asset allocation code" value="00 Portfolio Default" editing={editing}>
                  <Select defaultValue="00 Portfolio Default" options={["00 Portfolio Default", "01 Government", "02 Corporate", "03 Equity"]} />
                </Field>
              </FormGrid>
            </Panel>
          </SectionPane>
          <SectionPane on={section === "pcd"}>
            <SubGrid title="Purchased credit deteriorated impairment allowance values" columns={pcdColumns(editing)} data={PCD_ROWS} />
          </SectionPane>
        </RecordBody>
      </RecordColumns>

      {editing && (
        <FooterBar
          note={
            tried && missing.length ? (
              <span className="flex items-center gap-1.5 text-rose-700">
                <CircleAlert size={14} className="shrink-0" />
                {missing.length} required field{missing.length > 1 ? "s" : ""} left: {missing.join(", ")}
              </span>
            ) : undefined
          }
        >
          <Button onClick={edit.cancel}>Cancel</Button>
          <Button id={`save-${row.ta}`} variant="primary" icon={<Save size={14} />} onClick={save}>Save changes</Button>
        </FooterBar>
      )}
    </RecordScreen>
  );
}

/* ── Trade detail ─────────────────────────────────────────────────── */

type FxRow = { basis: string; rate: number };
const FX_COLUMNS: MRT_ColumnDef<FxRow>[] = [
  { accessorKey: "basis", header: "Basis", size: 140 },
  { accessorKey: "rate", header: "FX rate", size: 160, muiTableHeadCellProps: { align: "right" }, muiTableBodyCellProps: { align: "right" }, Cell: ({ row }) => <Num v={row.original.rate} dp={6} /> },
];

function TradeSection({
  row, e, unitsText, principalText, cashText, onUnits, onPrincipal, onCash, hints, tried,
}: {
  row: Transaction;
  e: boolean;
  unitsText: string;
  principalText: string;
  onUnits: (v: string) => void;
  onPrincipal: (v: string) => void;
  cashText: string;
  onCash: (v: string) => void;
  hints: Record<"units" | "principal" | "settleCash", ReactNode>;
  tried: boolean;
}) {
  const ccy = securityInfo(row.secId).currency;
  const price = row.units ? row.principal / row.units : 0;
  const accrued = Math.max(0, row.settleCash - row.principal);
  const fx = useMemo(() => BASES.map((basis) => ({ basis, rate: row.fxRate })), [row.fxRate]);
  const noUnits = tried && !unitsText.trim();
  const noPrincipal = tried && !principalText.trim();
  return (
    <>
      <Panel title="Dates and parties">
        <FormGrid>
          <Field label="Trade date" required value={row.tradeDate} editing={e}><DateInput defaultValue={iso(row.tradeDate)} /></Field>
          <Field label="Settlement date" required value={row.settleDate} editing={e}><DateInput defaultValue={iso(row.settleDate)} /></Field>
          <Field label="Source" value={SOURCES[0]} editing={e}><Select defaultValue={SOURCES[0]} options={SOURCES} /></Field>
          <Field label="Portfolio" required group value={`${row.portfolio} · ${ccy}`} mono editing={e}>
            <LookupField defaultValue={row.portfolio} name={`${row.portfolio} main account · ${ccy}`} lookup="portfolio" lookupLabel="Look up portfolio" />
          </Field>
          <Field label="Broker" required value={BROKERS[row.ta % BROKERS.length]} editing={e}><Select defaultValue={BROKERS[row.ta % BROKERS.length]} options={BROKERS} /></Field>
          <Field label="Manager" required value={MANAGERS[row.ta % MANAGERS.length]} editing={e}><Select defaultValue={MANAGERS[row.ta % MANAGERS.length]} options={MANAGERS} /></Field>
          <Field label="Program" value="None" editing={e}><Select defaultValue="None" options={PROGRAMS} /></Field>
          <Field label="Vendor transaction number" value="" editing={e}><TextInput mono /></Field>
          <Field label="Custody bank" required group value={`${BANK.code} · ${BANK.name}`} editing={e}>
            <LookupField defaultValue={BANK.code} name={BANK.name} lookup="bank" lookupLabel="Look up custody bank" />
          </Field>
          <Field label="Custody account" value={`${row.portfolio}-CUST-${ccy}`} mono editing={e}>
            <Select defaultValue={`${row.portfolio}-CUST-${ccy}`} options={[`${row.portfolio}-CUST-${ccy}`]} />
          </Field>
          <Field label="Cash account" value={`${row.portfolio}-CASH-${ccy}`} mono editing={e}>
            <Select defaultValue={`${row.portfolio}-CASH-${ccy}`} options={[`${row.portfolio}-CASH-${ccy}`]} />
          </Field>
          <Field label="Cash bank" value={`${BANK.code} · ${BANK.name}`} />
        </FormGrid>
      </Panel>

      <PanelRow>
        <Panel title="Amounts">
          <FormGrid two>
            <Field label="Units" required value={units(row.units)} editing={e} error={noUnits} hint={hints.units}>
              <NumberInput value={unitsText} onChange={(ev) => onUnits(ev.target.value)} invalid={noUnits} />
            </Field>
            <Field label="Price" value={price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 6 })} editing={e}>
              {/* While a correction is suggested, the price follows the amounts. */}
              <NumberInput key={hints.principal ? `${unitsText} ${principalText}` : undefined} defaultValue={(hints.principal ? Number(principalText) / Number(unitsText) || 0 : price).toFixed(6)} />
            </Field>
            <Field label="Principal" required value={money(row.principal)} editing={e} error={noPrincipal} hint={hints.principal}>
              <NumberInput value={principalText} onChange={(ev) => onPrincipal(ev.target.value)} invalid={noPrincipal} />
            </Field>
            <Field label="Commission" value={money(0)} editing={e}><NumberInput defaultValue="0.00" /></Field>
            <Field label="Fees" value={money(0)} hint="Set in Fee detail" />
            <Field label="Accrued income" value={money(accrued)} editing={e}><NumberInput defaultValue={accrued.toFixed(2)} /></Field>
            <Field label="Cash" value={`${money(row.settleCash)} ${ccy}`} />
            <Field label="Settlement cash" required value={`${money(row.settleCash)} ${ccy}`} editing={e} hint={hints.settleCash}>
              <NumberInput value={cashText} onChange={(ev) => onCash(ev.target.value)} />
            </Field>
            <Field label={`FX rate ${ccy}/${ccy}`} value={row.fxRate.toFixed(6)} editing={e}><NumberInput defaultValue={row.fxRate.toFixed(6)} /></Field>
            <Field label="Dividend" group value="Not ex-dividend" editing={e}>
              <ControlRow><Checkbox label="Ex-dividend" /></ControlRow>
            </Field>
          </FormGrid>
        </Panel>
        <SubGrid title="Basis FX rates" columns={FX_COLUMNS} data={fx} />
      </PanelRow>
    </>
  );
}

/* ── Fee detail ───────────────────────────────────────────────────── */

type FeeRow = { name: string; recPay: string; fx: number; flowDate: string; bank: string; account: string; amount: number };
const FEE_NAMES = ["SEC fee", "Exchange fee", "Clearing fee", "Custody ticket charge", "Stamp duty"];
const FEE_COLUMNS: MRT_ColumnDef<FeeRow>[] = [
  { accessorKey: "name", header: "Name", size: 190 },
  { accessorKey: "recPay", header: "Rec / pay", size: 100 },
  { accessorKey: "fx", header: "FX rate", size: 90, muiTableHeadCellProps: { align: "right" }, muiTableBodyCellProps: { align: "right" }, Cell: ({ row }) => <Num v={row.original.fx} dp={3} /> },
  { accessorKey: "flowDate", header: "Cash flow date", size: 130, Cell: ({ row }) => row.original.flowDate || <span className="text-neutral-400">—</span> },
  { accessorKey: "bank", header: "Cash bank", size: 100 },
  { accessorKey: "account", header: "Cash account", size: 170, Cell: ({ row }) => <span className="font-mono text-[12px]">{row.original.account}</span> },
  { accessorKey: "amount", header: "Amount", size: 110, muiTableHeadCellProps: { align: "right" }, muiTableBodyCellProps: { align: "right" }, Cell: ({ row }) => <Num v={row.original.amount} /> },
];

function FeeSection({ row, e }: { row: Transaction; e: boolean }) {
  const ccy = securityInfo(row.secId).currency;
  const fees = useMemo(
    () => FEE_NAMES.map((name, i): FeeRow => ({ name, recPay: "Payable", fx: 1, flowDate: i === 3 ? row.settleDate : "", bank: BANK.code, account: `${row.portfolio}-CASH-${ccy}`, amount: 0 })),
    [row.portfolio, row.settleDate, ccy],
  );
  return (
    <>
      <Panel title="Fee total">
        <FormGrid>
          <Field label="Total fees to cash" value={`${money(0)} ${ccy}`} editing={e}><NumberInput defaultValue="0.00" /></Field>
        </FormGrid>
      </Panel>
      <SubGrid title="Transaction fees" columns={FEE_COLUMNS} data={fees} empty="No fees apply to this transaction." />
    </>
  );
}

/* ── Additional information ───────────────────────────────────────── */

type CarryRow = { basis: string; carry: string };
const CARRY_ROWS: CarryRow[] = [
  { basis: "GAAP", carry: "Hold to maturity / available for sale" },
  { basis: "Tax", carry: "Book value – held for investment" },
  { basis: "Fourth", carry: "Hold to maturity / available for sale" },
  { basis: "Management", carry: "Follow Stat" },
];
const CARRY_COLUMNS: MRT_ColumnDef<CarryRow>[] = [
  { accessorKey: "basis", header: "Basis", size: 130 },
  { accessorKey: "carry", header: "Carry value", size: 280 },
];
const impairedColumns = (e: boolean): MRT_ColumnDef<{ basis: string }>[] => [
  { accessorKey: "basis", header: "Basis", size: 160 },
  { id: "impaired", header: "Impaired", size: 110, Cell: ({ row }) => <Checkbox disabled={!e} aria-label={`${row.original.basis} impaired`} /> },
];
const BASIS_ROWS = BASES.map((basis) => ({ basis }));

function MoreSection({ row, e }: { row: Transaction; e: boolean }) {
  const zero = (dp = 1) => (0).toFixed(dp);
  const num = (label: string, dp = 1) => (
    <Field label={label} value={zero(dp)} editing={e}><NumberInput defaultValue={zero(dp)} /></Field>
  );
  const pick = (label: string, value: string, options: string[]) => (
    <Field label={label} value={value === "None" ? "" : value} editing={e}><Select defaultValue={value} options={options} /></Field>
  );
  return (
    <>
      <PanelRow>
        <Panel title="Broker data">
          <FormGrid two>
            {pick("Commission code", "None", NONE)}
            {num("Imputed commission", 2)}
            {pick("Trade reason", "None", ["None", "Rebalance", "Cash raise", "Credit view"])}
            {pick("Principal or agent", "Agent", ["Agent", "Principal"])}
            {pick("Alternate broker", "None", ["None", ...BROKERS])}
            {pick("Alternate broker type", "None", ["None", "Executing", "Clearing"])}
            {num("Total commissions", 2)}
            <Field label="Issue" group value="Not a new issue" editing={e}>
              <ControlRow><Checkbox label="New issue" /></ControlRow>
            </Field>
          </FormGrid>
        </Panel>
        <Panel title="Trader data">
          <FormGrid two>
            {pick("Price to", "None", ["None", "Maturity", "Call", "Put", "Average life"])}
            <Field label="Date" value="" editing={e}><DateInput /></Field>
            {num("Par", 0)}
            {num("Spread")}
            {pick("Benchmark", "None", ["None", "Treasury curve", "Swap curve"])}
            {num("YTM")}
            {num("YTW")}
            {num("Average life (years)")}
            {num("Macaulay duration")}
            {num("Modified duration")}
            {num("Convexity")}
          </FormGrid>
        </Panel>
      </PanelRow>

      <PanelRow>
        <EditableGrid
          title="Commission allocation"
          readOnly={!e}
          empty={e ? "No commission is allocated. Choose Add to split it between brokers." : "No commission is allocated."}
          columns={[
            { key: "broker", header: "Broker", width: 240, options: BROKERS },
            { key: "pct", header: "Percent of total", width: 140, num: true },
          ]}
        />
        <Panel title="Unallocated commissions">
          <FormGrid two>
            <Field label="Percent of total" value={zero()} />
            <Field label="Amount" value={money(0)} />
          </FormGrid>
        </Panel>
      </PanelRow>

      <PanelRow>
        <Panel title="Settlement">
          <FormGrid two>
            {pick("Settlement method", "Depository – book entry", ["Depository – book entry", "Wire", "Physical delivery"])}
            {pick("Counterparty", "None", ["None", ...BROKERS])}
            {pick("IMR liability classification", "None", NONE)}
            {pick("Investor intent", "None", ["None", "Hold", "Trade"])}
            {num("NPV price", 0)}
            <Field label="Cash flow test" group value="Not marked SPPI" editing={e}>
              <ControlRow><Checkbox label="Solely payments of P & I (SPPI)" /></ControlRow>
            </Field>
          </FormGrid>
        </Panel>
        <SubGrid title="Carry value override" columns={CARRY_COLUMNS} data={CARRY_ROWS} />
      </PanelRow>

      <SubGrid key={row.ta} title="Basis data" columns={impairedColumns(e)} data={BASIS_ROWS} />
    </>
  );
}

/* ── User fields and PCD values ───────────────────────────────────── */

type UserRow = { status: string; required: boolean; name: string; value: string };
const USER_FIELDS: UserRow[] = [
  { status: "Active", required: false, name: "Desk reference", value: "" },
  { status: "Active", required: false, name: "Strategy tag", value: "Core" },
];
const userColumns = (e: boolean): MRT_ColumnDef<UserRow>[] => [
  { accessorKey: "status", header: "Status", size: 110 },
  { id: "required", header: "Required", size: 100, Cell: ({ row }) => (row.original.required ? "Yes" : <span className="text-neutral-400">—</span>) },
  { accessorKey: "name", header: "User defined field name", size: 240 },
  {
    accessorKey: "value",
    header: "Value",
    size: 260,
    Cell: ({ row }) =>
      e ? <TextInput cell aria-label={row.original.name} defaultValue={row.original.value} /> : row.original.value || <span className="text-neutral-400">—</span>,
  },
];

type PcdRow = { basis: string; amount: number };
const PCD_ROWS: PcdRow[] = [{ basis: "GAAP", amount: 0 }, { basis: "Fourth", amount: 0 }, { basis: "Management", amount: 0 }];
const pcdColumns = (e: boolean): MRT_ColumnDef<PcdRow>[] => [
  { id: "select", header: "Select", size: 80, Cell: ({ row }) => <Checkbox disabled={!e} aria-label={`Select ${row.original.basis}`} /> },
  { accessorKey: "basis", header: "Basis", size: 160 },
  { accessorKey: "amount", header: "Amount", size: 140, muiTableHeadCellProps: { align: "right" }, muiTableBodyCellProps: { align: "right" }, Cell: ({ row }) => <Num v={row.original.amount} /> },
];
