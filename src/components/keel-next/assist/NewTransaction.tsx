/* Keel Next — entering a transaction.
 *
 * The form is the ordinary one and can be filled in by hand. Keel fills what it
 * can as soon as it knows the security: from a pasted confirmation, from earlier
 * trades, or by arithmetic. Every value it fills says where it came from and can
 * be typed over. It never fills a price or a size it was not given.
 *
 * The same checks the blotter runs are run on the draft, before it is saved. */

import { Save } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useAssist } from "../../keel/assist";
import { DateInput, Field, NumberInput, Select } from "../../keel/form";
import { PORTFOLIOS } from "../../keel/lookupData";
import { EditTag, FooterBar, FormGrid, MessageBar, Panel, PanelBody, RecordBody, RecordHeader, RecordScreen } from "../../keel/record";
import { inputCls } from "../../keel/tokens";
import { Button } from "../../keel/ui";
import { BROKERS, complete, FIELDS, LABEL, lastPrice, MANAGERS, per, readText, rowOf, type Draft, type FieldId } from "./draft";
import { EMPTY, findingsFor } from "./findings";
import { useMind } from "./memory";

const EXAMPLES = [
  "Bought 12,000 NGT-EQ at 8.45 for GLB-FI-A, settles 12/15/2026, Tidewater",
  "sell 20k CLD-EQ @ 48.10",
  "Purchase 15,000 NGT-EQ at 84.50, trade date 12/09/2026",
];
const list = (w: string[]) => (w.length < 2 ? w.join("") : `${w.slice(0, -1).join(", ")} and ${w.at(-1)}`);

export function NewTransaction({ onClose }: { onClose: () => void }) {
  const { host } = useAssist()!;
  const { setForm } = useMind();
  const { rows } = host;
  const [text, setText] = useState("");
  const [own, setOwn] = useState<Draft>({});
  const [tried, setTried] = useState(false);

  const draft = useMemo(() => complete({ ...readText(text, rows), ...own }, rows), [text, own, rows]);
  const missing = FIELDS.filter((k) => !draft[k]?.v);
  const row = missing.length ? null : rowOf(draft, rows);
  const problem = useMemo(() => {
    const f = row && findingsFor([...rows, row], {}, EMPTY).get(row.ta);
    return f && f.tone !== "ready" ? f : null;
  }, [row, rows]);
  /* The price the warning points to, offered beside it. */
  const right = problem?.fill && row?.units ? String(Number((((problem.fill.values.principal ?? 0) / row.units) * per(row.secId, rows)).toFixed(6))) : null;
  const guessed = FIELDS.filter((k) => draft[k]?.from === "ledger" && draft[k]?.v && k !== "tradeDate");
  const started = !!text.trim() || Object.keys(own).length > 0;
  const secIds = useMemo(() => [...new Set(rows.map((r) => r.secId))].sort(), [rows]);
  const last = lastPrice(draft.secId?.v, rows);

  const set = (k: FieldId, v: string) => setOwn((o) => ({ ...o, [k]: { v, from: "you", note: "" } }));
  const goTo = (k: FieldId) => document.getElementById(`new-${k}`)?.focus();

  /* Tells the bar at the foot of the screen which step the form is at. */
  const first = started ? missing[0] : undefined;
  const clean = !missing.length && !problem;
  useEffect(() => {
    if (!started) setForm({ id: "form", title: "Paste the confirmation, or choose a security", why: "Keel fills in what it can from there", button: "Start", run: () => document.getElementById("new-text")?.focus() });
    else if (first) setForm({ id: "form", title: `Fill in ${LABEL[first].toLowerCase()}`, why: "Keel does not guess this one", button: "Go to it", run: () => document.getElementById(`new-${first}`)?.focus() });
    else setForm({ id: "form", title: clean ? "Save the transaction" : "Check the warning, then save", why: clean ? "It is complete and checks out" : "Every field is filled in", button: clean ? "Save" : "Go to Save", run: () => { const b = document.getElementById("new-save"); if (clean) b?.click(); else b?.focus(); } });
    return () => setForm(null);
  }, [started, first, clean, setForm]);

  const save = () => {
    setTried(true);
    if (!row) return missing[0] && goTo(missing[0]);
    host.add(row);
    onClose();
  };

  /* One field: its control, and under it where the value came from. */
  const field = (k: FieldId, control: (p: { id: string; value: string; className?: string; invalid: boolean }) => ReactNode, offer?: ReactNode) => {
    const x = draft[k];
    const filled = !!x?.v && x.from !== "you";
    const bad = tried && !x?.v;
    return (
      <Field label={LABEL[k]} required error={bad} hint={filled ? <span className={x.from === "ledger" ? "text-keel" : "text-neutral-500"}>{x.note}</span> : !x?.v ? offer : undefined}>
        {control({ id: `new-${k}`, value: x?.v ?? "", className: filled ? "bg-keel/5" : undefined, invalid: bad })}
      </Field>
    );
  };
  const pick = (k: FieldId, options: readonly string[]) => field(k, (p) => <Select {...p} options={options} placeholder="Choose…" onChange={(v) => set(k, v)} />);
  const date = (k: FieldId) => field(k, (p) => <DateInput {...p} onChange={(e) => set(k, e.target.value)} />);
  const figure = (k: FieldId, offer?: ReactNode) => field(k, (p) => <NumberInput {...p} autoComplete="off" onChange={(e) => set(k, e.target.value)} />, offer);

  return (
    <RecordScreen>
      <RecordHeader kind="Transaction" title="New transaction" description={rows.find((r) => r.secId === draft.secId?.v)?.issuer} status={<EditTag changed={started} />} />
      {problem && (
        <MessageBar tone="warning" action={right && <Button size="sm" onClick={() => set("price", right)}>Use {right}</Button>}>
          <strong className="font-semibold">{problem.cell}.</strong> {problem.why}
        </MessageBar>
      )}
      <RecordBody>
        <Panel title="Fill from a confirmation">
          <PanelBody>
            <textarea
              id="new-text"
              aria-label="Broker confirmation, or the trade in your own words"
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.shiftKey) return;
                e.preventDefault();
                if (missing[0]) goTo(missing[0]);
                else document.getElementById("new-save")?.focus();
              }}
              placeholder="Paste a broker confirmation, or type the trade: bought 12,000 NGT-EQ at 8.45"
              className={`${inputCls} h-auto resize-y py-1.5 leading-relaxed`}
            />
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px] text-neutral-500">
              Try
              {EXAMPLES.map((x) => (
                <button key={x} type="button" onClick={() => { setText(x); setOwn({}); setTried(false); }} className="max-w-full truncate border border-neutral-200 bg-white px-2 py-1 text-left text-neutral-700 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-keel">
                  {x}
                </button>
              ))}
            </div>
          </PanelBody>
        </Panel>

        <Panel title="Trade">
          <FormGrid>
            {pick("type", ["Purchase", "Sale"])}
            {pick("secId", secIds)}
            {pick("portfolio", [...PORTFOLIOS.map((p) => p.code), "ALT-PE-14"])}
            {date("tradeDate")}
            {date("settleDate")}
          </FormGrid>
        </Panel>
        <Panel title="Amounts">
          <FormGrid>
            {figure("units")}
            {figure(
              "price",
              last && (
                <>
                  Last trade {last.v} on {last.date}{" "}
                  <button type="button" onClick={() => set("price", last.v.replace(/,/g, ""))} className="font-medium text-keel underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-keel">
                    Use it
                  </button>
                </>
              ),
            )}
            {figure("principal")}
            {figure("settleCash")}
          </FormGrid>
          {per(draft.secId?.v, rows) === 100 && <p className="px-4 pb-3 text-[12px] text-neutral-500">Bond prices are per 100 units.</p>}
        </Panel>
        <Panel title="Parties">
          <FormGrid>
            {pick("broker", BROKERS)}
            {pick("manager", MANAGERS)}
          </FormGrid>
        </Panel>
      </RecordBody>
      <FooterBar
        note={
          !started ? undefined : missing.length ? (
            <span className={tried ? "text-rose-700" : undefined}>Still needed: {list(missing.map((k) => LABEL[k].toLowerCase()))}</span>
          ) : guessed.length ? (
            <span>
              Filled from earlier trades, so worth a glance: <span className="text-keel">{list(guessed.map((k) => LABEL[k].toLowerCase()))}</span>
            </span>
          ) : undefined
        }
      >
        <Button onClick={onClose}>Cancel</Button>
        <Button id="new-save" variant="primary" icon={<Save size={14} />} onClick={save}>
          {problem ? "Save anyway" : "Save"}
        </Button>
      </FooterBar>
    </RecordScreen>
  );
}
