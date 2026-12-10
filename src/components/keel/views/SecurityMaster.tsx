/* Keel — Security master.
 *
 * Design notes:
 * - Read mode shows values as plain text. Today every field is a greyed-out
 *   input, which looks disabled and is slow to scan. "Modify" switches to
 *   inputs, and Save / Cancel stay pinned at the bottom while you edit.
 * - The section list marks required sections (*) and shows which ones hold
 *   data, so you can tell where to look without opening each one.
 * - Empty values show "—", so a missing value is easy to tell from 0. */

import clsx from "clsx";
import { createPortal } from "react-dom";
import { SectionSlotContext } from "../sectionSlot";
import { ChevronRight, Pencil, Printer, Save } from "lucide-react";
import { MaterialReactTable, useMaterialReactTable } from "material-react-table";
import { useContext, useState, type ReactNode } from "react";
import { securityInfo } from "../data";
import { inputCls, mrtDefaults } from "../tokens";
import { Button, Card, Field } from "../ui";

const SECTIONS: { id: string; label: string; required?: boolean; filled?: boolean }[] = [
  { id: "detail", label: "Security master detail", required: true, filled: true },
  { id: "sched", label: "Scheduled pay cash flow" },
  { id: "structure", label: "Asset structure type", required: true, filled: true },
  { id: "coupon", label: "Coupon detail", filled: true },
  { id: "payment", label: "Payment", filled: true },
  { id: "accounting", label: "Accounting", filled: true },
  { id: "credit", label: "Credit status", required: true, filled: true },
  { id: "creditAdj", label: "Credit adjustment" },
  { id: "country", label: "Country specific" },
  { id: "ops", label: "Operation data", required: true, filled: true },
  { id: "callput", label: "Call / put" },
  { id: "sinking", label: "Sinking fund" },
  { id: "conversion", label: "Conversion data" },
  { id: "fees", label: "Fee income / expense" },
  { id: "user", label: "User fields" },
];

export function SecurityMaster({ secId }: { secId: string }) {
  const sec = securityInfo(secId);
  const [section, setSection] = useState("detail");
  const [editing, setEditing] = useState(false);
  const current = SECTIONS.find((s) => s.id === section)!;

  /* With vertical tabs the section list sits under this screen's tab in the sidebar. */
  const slot = useContext(SectionSlotContext);
  const sectionNav = (
    <nav aria-label="Security master sections" className={slot ? "pb-1 pl-5" : "w-52 shrink-0 overflow-y-auto border-r border-neutral-100 bg-white px-2 py-3"}>
    {SECTIONS.map((s) => (
      <button
        key={s.id}
        type="button"
        onClick={() => setSection(s.id)}
        aria-current={section === s.id}
        className={clsx(
          "relative flex h-7 w-full items-center gap-2 px-2 text-left text-[13px]",
          section === s.id ? "bg-neutral-200/70 font-medium text-neutral-950" : slot ? "text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-900" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
        )}
      >
        <span className="flex-1 truncate">
          {s.label}
          {s.required && <span className="ml-0.5 text-rose-600">*</span>}
        </span>
        <span className={clsx("h-1.5 w-1.5", s.filled ? "bg-neutral-400" : "bg-transparent ring-1 ring-neutral-300 ring-inset")} title={s.filled ? "Has data" : "Empty"} />
      </button>
    ))}
    <p className={clsx("mt-3 px-2 text-[11px] leading-relaxed text-neutral-400", slot && "hidden")}>
      <span className="mr-1 inline-block h-1.5 w-1.5 bg-neutral-400 align-middle" /> has data
      <span className="mr-1 ml-3 inline-block h-1.5 w-1.5 align-middle ring-1 ring-neutral-300 ring-inset" /> empty
    </p>
  </nav>
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <header className="flex h-11 shrink-0 items-center gap-2 border-b border-neutral-100 bg-white px-4 text-[13px]">
        <span className="text-neutral-500 group-data-paned/pane:hidden group-data-bar/pane:hidden">Security master</span>
        <ChevronRight size={13} className="text-neutral-300 group-data-paned/pane:hidden group-data-bar/pane:hidden" />
        <h2 className="font-mono text-[12px] font-medium text-neutral-900 group-data-paned/pane:hidden group-data-bar/pane:hidden">{sec.secId}</h2>
        <span className="truncate text-neutral-500">{sec.issuer} · Fixed income</span>
        {editing && <span className="bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">Editing</span>}
        <span className="ml-auto" />
        <Button variant="ghost" size="sm" icon={<Printer size={14} />}>Print</Button>
        {!editing && (
          <Button variant="primary" size="sm" icon={<Pencil size={13} />} onClick={() => setEditing(true)}>
            Modify
          </Button>
        )}
      </header>

      <div className="flex min-h-0 flex-1">
        {slot ? createPortal(sectionNav, slot) : sectionNav}

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[980px] space-y-4 px-6 py-5">
            {section === "detail" && <DetailSection editing={editing} sec={sec} />}
            {section === "payment" && <PaymentSection editing={editing} />}
            {section !== "detail" && section !== "payment" && (
              <Card title={current.label}>
                <div className="px-4 py-10 text-center">
                  <p className="text-[13px] font-medium text-neutral-800">{current.filled ? "Section preview" : "Nothing entered yet"}</p>
                  <p className="mt-1 text-[12px] text-neutral-500">
                    {current.filled ? "This prototype shows the Security master detail and Payment sections in full." : `Choose Modify to add ${current.label.toLowerCase()} details.`}
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>

      {editing && (
        <footer className="flex h-14 shrink-0 items-center justify-end gap-2 border-t border-neutral-200 bg-white px-6">
          <p className="mr-auto text-[12px] text-neutral-500">Changes apply to every position that holds {sec.secId}.</p>
          <Button onClick={() => setEditing(false)}>Cancel</Button>
          <Button variant="primary" icon={<Save size={14} />} onClick={() => setEditing(false)}>
            Save changes
          </Button>
        </footer>
      )}
    </div>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-6 gap-y-4 px-4 py-4 md:grid-cols-3">{children}</div>;
}

function Sel({ value, options }: { value: string; options?: string[] }) {
  return (
    <select defaultValue={value} className={inputCls}>
      {[value, ...(options ?? [])].map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}

function Txt({ value, num }: { value: string; num?: boolean }) {
  return <input defaultValue={value} className={clsx(inputCls, num && "text-right tabular-nums")} />;
}

function DetailSection({ editing: e, sec }: { editing: boolean; sec: ReturnType<typeof securityInfo> }) {
  const alt = useMaterialReactTable({
    ...mrtDefaults<{ type: string; id: string; vendor: string }>(),
    columns: [
      { accessorKey: "type", header: "Security ID type" },
      { accessorKey: "id", header: "Alternate security ID" },
      { accessorKey: "vendor", header: "Vendor security ID" },
    ],
    data: [],
    enableTopToolbar: false,
    enableBottomToolbar: false,
    enableColumnActions: false,
    enableSorting: false,
    layoutMode: "grid",
    renderEmptyRowsFallback: () => (
      <div className="px-4 py-6 text-center text-[12px] text-neutral-500">No alternate IDs. {e && <button type="button" className="font-medium text-keel hover:underline">Add an ID</button>}</div>
    ),
  });

  return (
    <>
      <Card title="Identification">
        <Grid>
          <Field label="Security ID" required value={sec.secId} editing={e} mono><Txt value={sec.secId} /></Field>
          <Field label="Security ID type" required value={sec.secIdType} editing={e}><Sel value={sec.secIdType} options={["CUSIP", "ISIN", "LOCAL"]} /></Field>
          <Field label="Issuer" required value={`${sec.issuerId} · ${sec.issuer}`} editing={e}><Txt value={`${sec.issuerId} · ${sec.issuer}`} /></Field>
          <Field label="Symbol" value="" editing={e}><Txt value="" /></Field>
          <Field label="Issue description" value="" editing={e} wide><Txt value="" /></Field>
        </Grid>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Principal">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 px-4 py-4">
            <Field label="Payment type" value="Normal" editing={e}><Sel value="Normal" options={["Amortizing"]} /></Field>
            <Field label="Cash flow model" value="Bullet" editing={e}><Sel value="Bullet" options={["Sinking", "Custom"]} /></Field>
            <Field label="Asset structure type" value="" editing={e}><Sel value="" options={["Pass-through"]} /></Field>
            <Field label="Maturity date" required value={sec.maturity} editing={e}><Txt value={sec.maturity} /></Field>
            <Field label="Principal currency" value="USD · US Dollar" editing={e}><Sel value="USD · US Dollar" options={["EUR · Euro", "GBP · Pound"]} /></Field>
          </div>
        </Card>
        <Card title="Coupon">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 px-4 py-4">
            <Field label="Coupon type" value="Fixed" editing={e}><Sel value="Fixed" options={["Floating", "Zero"]} /></Field>
            <Field label="Coupon rate" value="0.0%" editing={e}><Txt value="0.0" num /></Field>
            <Field label="Payment form" value="Cash" editing={e}><Sel value="Cash" options={["PIK"]} /></Field>
            <Field label="Income currency" value="USD · US Dollar" />
          </div>
        </Card>
      </div>

      <Card title="Payments">
        <Grid>
          <Field label="Frequency" value="Semi-annual" editing={e}><Sel value="Semi-annual" options={["Annual", "Quarterly", "Monthly"]} /></Field>
          <Field label="Day count" value="30/360 Coupons" editing={e}><Sel value="30/360 Coupons" options={["Actual/360", "Actual/Actual"]} /></Field>
          <Field label="Decimal places" value="" editing={e}><Txt value="" num /></Field>
          <Field label="Accrual months" value="Jan – Jul" editing={e}><Sel value="Jan – Jul" options={["Feb – Aug", "Mar – Sep"]} /></Field>
          <Field label="Accrual day" value="10" editing={e}><Txt value="10" num /></Field>
          <Field label="Ex-dividend days" value="0" editing={e}><Txt value="0" num /></Field>
          <Field label="Dated type" value="None" editing={e}><Sel value="None" options={["Dated", "Issue"]} /></Field>
          <Field label="Dated date" value="" editing={e}><Txt value="" /></Field>
          <Field label="First payment" value="" editing={e}><Txt value="" /></Field>
          <Field label="Balloon payment at maturity" value="0%" editing={e}><Txt value="0.000000000000" num /></Field>
          <Field label="Income before issue date" value="No" editing={e}>
            <label className="flex h-8 items-center gap-2 text-[13px]"><input type="checkbox" className="accent-keel" /> Allow</label>
          </Field>
        </Grid>
        <div className="border-t border-neutral-100 px-4 py-3">
          <p className="mb-2 text-[12px] text-neutral-500">Payment indicators</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {["Option to defer", "Non-admitted income", "Uncollectable income", "Optional non-cash income"].map((l) => (
              <label key={l} className={clsx("flex items-center gap-2 text-[13px]", e ? "text-neutral-800" : "text-neutral-500")}>
                <input type="checkbox" disabled={!e} className="accent-keel" /> {l}
              </label>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Inflation" actions={<span className="text-[12px] text-neutral-400">Not inflation-linked</span>}>
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 px-4 py-4">
            <Field label="Inflation index method" value="None" editing={e}><Sel value="None" options={["CPI-U", "RPI"]} /></Field>
            <Field label="Inflation index" value="" editing={e}><Sel value="" /></Field>
            <Field label="Static base index value" value="0.00" editing={e}><Txt value="0.00" num /></Field>
            <Field label="Inflation ratio value" value="0.00" editing={e}><Txt value="0.00" num /></Field>
          </div>
        </Card>
        <Card title="Tiered cash flows">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 px-4 py-4">
            <Field label="Tiered cash flows" value="Off" editing={e}>
              <label className="flex h-8 items-center gap-2 text-[13px]"><input type="checkbox" className="accent-keel" /> On</label>
            </Field>
            <Field label="Start / effective date" value="Base tier" editing={e}><Sel value="Base tier" /></Field>
          </div>
        </Card>
      </div>

      <Card title="Alternate security IDs">
        <MaterialReactTable table={alt} />
      </Card>
    </>
  );
}

function PaymentSection({ editing: e }: { editing: boolean }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Holiday accrual adjustment">
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 px-4 py-4">
          <Field label="Holiday schedule" value="" editing={e}><Txt value="" /></Field>
          <Field label="Payment date convention" value="None" editing={e}><Sel value="None" options={["Following", "Modified following"]} /></Field>
          <Field label="Adjust accrual for maturity" value="No accrual adjust" editing={e}><Sel value="No accrual adjust" /></Field>
          <Field label="Payment delay (days)" value="0" editing={e}><Txt value="0" num /></Field>
          <Field label="Variable length accrual period" value="No" />
          <Field label="Accrual lag" value="No" />
        </div>
        <div className="border-t border-neutral-100 px-4 py-3 text-[12px] text-neutral-500">No cut-off dates.</div>
      </Card>
      <Card title="Compounding" actions={<span className="text-[12px] text-neutral-400">Off</span>}>
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 px-4 py-4">
          <Field label="Method" value="None" editing={e}><Sel value="None" options={["Simple", "Compound"]} /></Field>
          <Field label="Frequency" value="None" editing={e}><Sel value="None" /></Field>
          <Field label="Month" value="" editing={e}><Sel value="" /></Field>
          <Field label="Day" value="0" editing={e}><Txt value="0" num /></Field>
          <Field label="Compound term" value="0" editing={e}><Txt value="0" num /></Field>
          <Field label="Simple term" value="0" editing={e}><Txt value="0" num /></Field>
        </div>
      </Card>
    </div>
  );
}
