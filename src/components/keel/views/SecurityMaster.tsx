/* Keel — Security master.
 *
 * One screen for every security type. The type picks the section list and
 * what the sections hold: a bond's are here, a common stock's are in
 * SecurityMasterStock.tsx.
 *
 * Design notes:
 * - Read mode shows values as plain text. Today every field is a greyed-out
 *   input, which looks disabled and is slow to scan. "Modify" switches to
 *   inputs, and Save / Cancel stay pinned at the bottom while you edit.
 * - The section list marks required sections (*) and shows which ones hold
 *   data, so you can tell where to look without opening each one.
 * - Empty values show "—", so a missing value is easy to tell from 0. */

import { Pencil, Printer, Save } from "lucide-react";
import { useState } from "react";
import { useEdit } from "../useEdit";
import { securityInfo } from "../data";
import { Checkbox, ControlRow, Field, NumberInput, Select, TextInput } from "../form";
import {
  FilledMark, FooterBar, FormGrid, MessageBar, Panel, PanelHeading, PanelNote, PanelRow, RecordBody, RecordColumns, RecordHeader, RecordScreen,
  DiscardDialog, EditTag, SectionList, type SectionItem,
} from "../record";
import { EditableGrid } from "../SubGrid";
import { Button } from "../ui";
import { StockSection } from "./SecurityMasterStock";
import { STOCK_BUILT, STOCK_CREDIT_NOTE, STOCK_SECTIONS } from "./stockSections";

/* The sections a security has depend on its type. A bond has fifteen, flat. A
 * common stock has nine, three of them under Accounting. */
type SecurityType = "bond" | "stock";
const typeOf = (assetClass: string): SecurityType => (assetClass === "Common Stock" ? "stock" : "bond");

const SECTIONS: Record<SecurityType, SectionItem[]> = {
  bond: [
    { id: "detail", label: "Security master detail", required: true, filled: true },
    { id: "sched", label: "Scheduled pay cash flow", filled: false },
    { id: "structure", label: "Asset structure type", required: true, filled: true },
    { id: "coupon", label: "Coupon detail", filled: true },
    { id: "payment", label: "Payment", filled: true },
    { id: "accounting", label: "Accounting", filled: true },
    { id: "credit", label: "Credit status", required: true, filled: true },
    { id: "creditAdj", label: "Credit adjustment", filled: false },
    { id: "country", label: "Country specific", filled: false },
    { id: "ops", label: "Operation data", required: true, filled: true },
    { id: "callput", label: "Call / put", filled: false },
    { id: "sinking", label: "Sinking fund", filled: false },
    { id: "conversion", label: "Conversion data", filled: false },
    { id: "fees", label: "Fee income / expense", filled: false },
    { id: "user", label: "User fields", filled: false },
  ],
  stock: STOCK_SECTIONS,
};

/** Sections drawn in full. The rest show a note saying so. */
const BUILT: Record<SecurityType, string[]> = { bond: ["detail", "payment"], stock: STOCK_BUILT };

export function SecurityMaster({ secId }: { secId: string }) {
  const sec = securityInfo(secId);
  const type = typeOf(sec.assetClass);
  const sections = SECTIONS[type];
  const [section, setSection] = useState("detail");
  const edit = useEdit();
  const editing = edit.editing;
  const current = sections.find((s) => s.id === section) ?? sections[0];
  const creditNote = type === "stock" && STOCK_CREDIT_NOTE[current.id];

  return (
    <RecordScreen onTouch={edit.touch}>
      {edit.asking && <DiscardDialog onKeep={edit.keepEditing} onDiscard={edit.discard} />}
      <RecordHeader
        kind="Security master"
        title={sec.secId}
        mono
        named
        description={`${sec.issuer} · ${sec.assetClass}`}
        facts={[
          { label: "Type", value: sec.secIdType },
          { label: "Currency", value: sec.currency },
        ]}
        status={editing && <EditTag changed={edit.changed} />}
        actions={
          <>
            <Button variant="ghost" size="sm" icon={<Printer size={14} />}>Print</Button>
            {!editing && (
              <Button variant="primary" size="sm" icon={<Pencil size={13} />} onClick={edit.start}>
                Modify
              </Button>
            )}
          </>
        }
      />
      {editing && <MessageBar tone="warning">Changes apply to every position that holds {sec.secId}, in every portfolio.</MessageBar>}
      {creditNote && !editing && <MessageBar tone="warning">{creditNote}</MessageBar>}

      <RecordColumns>
        <SectionList
          label="Security master sections"
          sections={sections}
          current={current.id}
          onSelect={setSection}
          note={
            <>
              <FilledMark filled inline /> has data
              <span className="ml-3" />
              <FilledMark filled={false} inline /> empty
            </>
          }
        />
        <RecordBody>
          {type === "bond" && current.id === "detail" && <DetailSection editing={editing} sec={sec} />}
          {type === "bond" && current.id === "payment" && <PaymentSection editing={editing} />}
          {type === "stock" && <StockSection id={current.id} editing={editing} sec={sec} />}
          {!BUILT[type].includes(current.id) && (
            <Panel title={current.label}>
              <PanelNote tall title={current.filled ? "Section preview" : "Nothing entered yet"}>
                {current.filled ? "This section is not drawn in the prototype yet." : `Choose Modify to add ${current.label.toLowerCase()} details.`}
              </PanelNote>
            </Panel>
          )}
        </RecordBody>
      </RecordColumns>

      {editing && (
        <FooterBar>
          <Button onClick={edit.cancel}>Cancel</Button>
          <Button variant="primary" icon={<Save size={14} />} onClick={() => edit.saved()}>
            Save changes
          </Button>
        </FooterBar>
      )}
    </RecordScreen>
  );
}

function DetailSection({ editing: e, sec }: { editing: boolean; sec: ReturnType<typeof securityInfo> }) {
  return (
    <>
      <Panel title="Identification">
        <FormGrid>
          <Field label="Security ID" required value={sec.secId} editing={e} mono><TextInput defaultValue={sec.secId} /></Field>
          <Field label="Security ID type" required value={sec.secIdType} editing={e}><Select defaultValue={sec.secIdType} options={[...new Set([sec.secIdType, "CUSIP", "ISIN", "LOCAL"])]} /></Field>
          <Field label="Issuer" required value={`${sec.issuerId} · ${sec.issuer}`} editing={e}><TextInput defaultValue={`${sec.issuerId} · ${sec.issuer}`} /></Field>
          <Field label="Symbol" value="" editing={e}><TextInput defaultValue="" /></Field>
          <Field label="Issue description" value="" editing={e} wide><TextInput defaultValue="" /></Field>
        </FormGrid>
      </Panel>

      <PanelRow>
        <Panel title="Principal">
          <FormGrid two>
            <Field label="Payment type" value="Normal" editing={e}><Select defaultValue="Normal" options={["Normal", "Amortizing"]} /></Field>
            <Field label="Cash flow model" value="Bullet" editing={e}><Select defaultValue="Bullet" options={["Bullet", "Sinking", "Custom"]} /></Field>
            <Field label="Asset structure type" value="" editing={e}><Select defaultValue="" options={["", "Pass-through"]} /></Field>
            <Field label="Maturity date" required value={sec.maturity} editing={e}><TextInput defaultValue={sec.maturity} /></Field>
            <Field label="Principal currency" value="USD · US Dollar" editing={e}><Select defaultValue="USD · US Dollar" options={["USD · US Dollar", "EUR · Euro", "GBP · Pound"]} /></Field>
          </FormGrid>
        </Panel>
        <Panel title="Coupon">
          <FormGrid two>
            <Field label="Coupon type" value="Fixed" editing={e}><Select defaultValue="Fixed" options={["Fixed", "Floating", "Zero"]} /></Field>
            <Field label="Coupon rate" value="0.0%" editing={e}><NumberInput defaultValue="0.0" /></Field>
            <Field label="Payment form" value="Cash" editing={e}><Select defaultValue="Cash" options={["Cash", "PIK"]} /></Field>
            <Field label="Income currency" value="USD · US Dollar" />
          </FormGrid>
        </Panel>
      </PanelRow>

      <Panel title="Payments">
        <FormGrid>
          <Field label="Frequency" value="Semi-annual" editing={e}><Select defaultValue="Semi-annual" options={["Semi-annual", "Annual", "Quarterly", "Monthly"]} /></Field>
          <Field label="Day count" value="30/360 Coupons" editing={e}><Select defaultValue="30/360 Coupons" options={["30/360 Coupons", "Actual/360", "Actual/Actual"]} /></Field>
          <Field label="Decimal places" value="" editing={e}><NumberInput defaultValue="" /></Field>
          <Field label="Accrual months" value="Jan – Jul" editing={e}><Select defaultValue="Jan – Jul" options={["Jan – Jul", "Feb – Aug", "Mar – Sep"]} /></Field>
          <Field label="Accrual day" value="10" editing={e}><NumberInput defaultValue="10" /></Field>
          <Field label="Ex-dividend days" value="0" editing={e}><NumberInput defaultValue="0" /></Field>
          <Field label="Dated type" value="None" editing={e}><Select defaultValue="None" options={["None", "Dated", "Issue"]} /></Field>
          <Field label="Dated date" value="" editing={e}><TextInput defaultValue="" /></Field>
          <Field label="First payment" value="" editing={e}><TextInput defaultValue="" /></Field>
          <Field label="Balloon payment at maturity" value="0%" editing={e}><NumberInput defaultValue="0.000000000000" /></Field>
          <Field label="Income before issue date" value="No" editing={e} group>
            <ControlRow><Checkbox label="Allow" /></ControlRow>
          </Field>
        </FormGrid>
        <PanelHeading>Payment indicators</PanelHeading>
        <div className="px-4 pt-2 pb-4">
          <ControlRow>
            {["Option to defer", "Non-admitted income", "Uncollectable income", "Optional non-cash income"].map((l) => (
              <Checkbox key={l} label={l} disabled={!e} />
            ))}
          </ControlRow>
        </div>
      </Panel>

      <PanelRow>
        <Panel title="Inflation" actions={<span className="text-[12px] text-neutral-400">Not inflation-linked</span>}>
          <FormGrid two>
            <Field label="Inflation index method" value="None" editing={e}><Select defaultValue="None" options={["None", "CPI-U", "RPI"]} /></Field>
            <Field label="Inflation index" value="" editing={e}><Select defaultValue="" options={[""]} /></Field>
            <Field label="Static base index value" value="0.00" editing={e}><NumberInput defaultValue="0.00" /></Field>
            <Field label="Inflation ratio value" value="0.00" editing={e}><NumberInput defaultValue="0.00" /></Field>
          </FormGrid>
        </Panel>
        <Panel title="Tiered cash flows">
          <FormGrid two>
            <Field label="Tiered cash flows" value="Off" editing={e} group>
              <ControlRow><Checkbox label="On" /></ControlRow>
            </Field>
            <Field label="Start / effective date" value="Base tier" editing={e}><Select defaultValue="Base tier" options={["Base tier"]} /></Field>
          </FormGrid>
        </Panel>
      </PanelRow>

      <EditableGrid
        title="Alternate security IDs"
        empty={e ? "No alternate IDs. Choose Add to enter one." : "No alternate IDs."}
        readOnly={!e}
        columns={[
          { key: "type", header: "Security ID type", width: 200, options: ["CUSIP", "ISIN", "LOCAL"] },
          { key: "id", header: "Alternate security ID", width: 260 },
          { key: "vendor", header: "Vendor security ID", width: 260 },
        ]}
      />
    </>
  );
}

function PaymentSection({ editing: e }: { editing: boolean }) {
  return (
    <PanelRow>
      <Panel title="Holiday accrual adjustment">
        <FormGrid two>
          <Field label="Holiday schedule" value="" editing={e}><TextInput defaultValue="" /></Field>
          <Field label="Payment date convention" value="None" editing={e}><Select defaultValue="None" options={["None", "Following", "Modified following"]} /></Field>
          <Field label="Adjust accrual for maturity" value="No accrual adjust" editing={e}><Select defaultValue="No accrual adjust" options={["No accrual adjust"]} /></Field>
          <Field label="Payment delay (days)" value="0" editing={e}><NumberInput defaultValue="0" /></Field>
          <Field label="Variable length accrual period" value="No" />
          <Field label="Accrual lag" value="No" />
        </FormGrid>
        <PanelHeading>Cut-off dates</PanelHeading>
        <PanelNote>No cut-off dates.</PanelNote>
      </Panel>
      <Panel title="Compounding" actions={<span className="text-[12px] text-neutral-400">Off</span>}>
        <FormGrid two>
          <Field label="Method" value="None" editing={e}><Select defaultValue="None" options={["None", "Simple", "Compound"]} /></Field>
          <Field label="Frequency" value="None" editing={e}><Select defaultValue="None" options={["None"]} /></Field>
          <Field label="Month" value="" editing={e}><Select defaultValue="" options={[""]} /></Field>
          <Field label="Day" value="0" editing={e}><NumberInput defaultValue="0" /></Field>
          <Field label="Compound term" value="0" editing={e}><NumberInput defaultValue="0" /></Field>
          <Field label="Simple term" value="0" editing={e}><NumberInput defaultValue="0" /></Field>
        </FormGrid>
      </Panel>
    </PanelRow>
  );
}
