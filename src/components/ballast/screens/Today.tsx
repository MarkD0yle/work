import { Fragment } from "react";
import { Check } from "lucide-react";
import { Banner, BannerStack, MetricCard, MetricGrid, PageHeader, ProgressBar, SectionCard, StatusBadge } from "../../patterns";
import { button, cx, focus } from "../../patterns/tokens";
import {
  CLASS_LABEL,
  agreementOf,
  costOf,
  dailyCost,
  duration,
  minutesLeft,
  money,
  moneyFull,
  needsAction,
  statusView,
  time,
  urgency,
} from "../logic";
import { useNav } from "../nav";
import { useStore } from "../useStore";
import type { AssetClass, Call } from "../types";

/* Today — one question: will every call be covered before its cut-off?
 * The schedule is the screen. Everything else supports it. */

export default function TodayScreen() {
  const { state } = useStore();
  const nav = useNav();
  const { calls, assets, clock } = state;

  const pay = calls.filter((c) => c.direction === "pay");
  const open = pay.filter(needsAction);
  const missed = open.filter((c) => urgency(c, clock) === "missed");
  const soon = open.filter((c) => urgency(c, clock) === "soon");
  const receive = calls.filter((c) => c.direction === "receive");
  const awaiting = receive.filter((c) => c.status === "awaiting");
  const disputes = calls.filter((c) => (c.disputed ?? 0) > 0);

  const toPay = open.reduce((s, c) => s + (c.agreed ?? c.called), 0);
  const toReceive = awaiting.reduce((s, c) => s + (c.agreed ?? c.called), 0);
  const inDispute = disputes.reduce((s, c) => s + (c.disputed ?? 0), 0);

  const pledged = pay.filter((c) => c.allocations.length > 0);
  const cost = pledged.reduce((s, c) => s + costOf(c.allocations, assets), 0);
  const cash = assets.find((a) => a.cls === "cash")!;
  const cashCost = pledged.reduce((s, c) => s + dailyCost(c.agreed ?? 0, cash), 0);

  const schedule = [...pay].sort((a, b) => agreementOf(a).cutoff - agreementOf(b).cutoff || a.id.localeCompare(b.id));
  const nowIndex = schedule.findIndex((c) => agreementOf(c).cutoff >= clock);

  const headline =
    open.length === 0 ? "Every call is covered" : `${open.length} ${open.length === 1 ? "call needs" : "calls need"} you today`;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl space-y-6 px-8 py-6">
        <PageHeader eyebrow={`Today · ${time(clock)} London`} title={headline} description="Margin calls by cut-off. Agree or dispute, then send the cheapest eligible collateral." />

        {(missed.length > 0 || soon.length > 0) && (
          <BannerStack>
            {missed.length > 0 && (
              <Banner
                tone="critical"
                title={`${missed.length} ${missed.length === 1 ? "call has" : "calls have"} missed cut-off`}
                action={{ label: "Open call", onClick: () => nav.go("calls", { callId: missed[0].id, filter: "action" }) }}
              >
                {missed.map((c) => `${c.id} · ${agreementOf(c).counterparty}`).join(", ")}. Escalate to the counterparty before settlement closes.
              </Banner>
            )}
            {soon.length > 0 && (
              <Banner
                tone="warning"
                title={`${soon[0].id} for ${agreementOf(soon[0]).counterparty} is due in ${duration(minutesLeft(soon[0], clock))}`}
                action={{ label: "Open call", onClick: () => nav.go("calls", { callId: soon[0].id, filter: "action" }) }}
              >
                {soon.length > 1 ? `${soon.length - 1} more due within the hour.` : "Nothing else is due within the hour."}
              </Banner>
            )}
          </BannerStack>
        )}

        <MetricGrid columns={4}>
          <MetricCard
            label="To pay"
            value={money(toPay)}
            caption={`${open.length} open ${open.length === 1 ? "call" : "calls"}`}
            status={missed.length ? "critical" : soon.length ? "warning" : undefined}
            onClick={() => nav.go("calls", { filter: "action", callId: null })}
          />
          <MetricCard label="To receive" value={money(toReceive)} caption={`${awaiting.length} awaiting delivery`} />
          <MetricCard
            label="In dispute"
            value={money(inDispute)}
            caption={disputes.length ? `${disputes.length} open · oldest day ${Math.max(...disputes.map((d) => (d.disputeAgeDays ?? 0) + 1))}` : "None open"}
            status={disputes.some((d) => (d.disputeAgeDays ?? 0) >= 2) ? "warning" : undefined}
            onClick={() => nav.go("calls", { filter: "dispute", callId: null })}
          />
          <MetricCard
            label="Funding cost today"
            value={`$${Math.round(cost).toLocaleString("en-GB")}`}
            caption={cashCost > cost ? `$${Math.round(cashCost - cost).toLocaleString("en-GB")} less than posting cash` : "Nothing pledged yet"}
          />
        </MetricGrid>

        <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
          <SectionCard title="Schedule" subtitle="Calls we pay, by cut-off" flush>
            <ol aria-label="Calls by cut-off">
              {schedule.map((c, i) => (
                <Fragment key={c.id}>
                  {i === nowIndex && <NowLine clock={clock} />}
                  <ScheduleRow call={c} clock={clock} onOpen={() => nav.go("calls", { callId: c.id, filter: "all" })} />
                </Fragment>
              ))}
              {nowIndex === -1 && <NowLine clock={clock} />}
            </ol>
          </SectionCard>

          <div className="space-y-4">
            <SectionCard title="Free to pledge" subtitle="Available inventory by class">
              <div className="space-y-3">
                {(Object.keys(CLASS_LABEL) as AssetClass[]).map((cls) => {
                  const free = assets.filter((a) => a.cls === cls).reduce((s, a) => s + a.available, 0);
                  const held = free + pledgedIn(cls, calls, assets);
                  return (
                    <div key={cls}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="text-neutral-700">{CLASS_LABEL[cls]}</span>
                        <span className="text-neutral-500 tabular-nums">
                          <span className="font-medium text-neutral-900">{money(free)}</span> of {money(held)}
                        </span>
                      </div>
                      <ProgressBar label={`${CLASS_LABEL[cls]} free`} value={free} max={held || 1} />
                    </div>
                  );
                })}
              </div>
              <button type="button" className={cx(button.ghost, "mt-3 -ml-2")} onClick={() => nav.go("inventory")}>
                View inventory
              </button>
            </SectionCard>

            <SectionCard title="Calls we made" subtitle="Collateral coming in">
              <ul className="divide-y divide-neutral-100">
                {receive.map((c) => (
                  <li key={c.id} className="flex items-center justify-between py-2 text-xs">
                    <button type="button" className={cx("text-left hover:underline", focus)} onClick={() => nav.go("calls", { callId: c.id, filter: "all" })}>
                      <span className="font-medium text-neutral-900">{agreementOf(c).counterparty}</span>
                      <span className="block text-neutral-500">{c.id}</span>
                    </button>
                    <span className="flex items-center gap-2">
                      <span className="tabular-nums" title={moneyFull(c.called)}>
                        {money(c.called)}
                      </span>
                      <StatusBadge {...statusView(c, clock)} dot />
                    </span>
                  </li>
                ))}
              </ul>
            </SectionCard>
          </div>
        </div>
      </div>
    </div>
  );
}

function pledgedIn(cls: AssetClass, calls: Call[], assets: { id: string; cls: AssetClass }[]) {
  const ids = new Set(assets.filter((a) => a.cls === cls).map((a) => a.id));
  return calls.flatMap((c) => c.allocations).reduce((s, l) => (ids.has(l.assetId) ? s + l.mv : s), 0);
}

function NowLine({ clock }: { clock: number }) {
  return (
    <li aria-label={`Now, ${time(clock)}`} className="flex items-center gap-3 px-4 py-1">
      <span className="w-12 text-right text-[11px] font-semibold text-red-600 tabular-nums">{time(clock)}</span>
      <span aria-hidden className="h-px flex-1 bg-red-500" />
      <span className="text-[10px] font-semibold tracking-widest text-red-600 uppercase">Now</span>
    </li>
  );
}

function ScheduleRow({ call, clock, onOpen }: { call: Call; clock: number; onOpen: () => void }) {
  const ag = agreementOf(call);
  const sv = statusView(call, clock);
  const done = !needsAction(call);
  const left = minutesLeft(call, clock);
  const u = urgency(call, clock);
  return (
    <li className="border-t border-neutral-100 first:border-t-0">
      <button type="button" onClick={onOpen} className={cx("flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-neutral-50", focus)}>
        <span className={cx("w-12 text-right text-sm font-semibold tabular-nums", done ? "text-neutral-400" : "text-neutral-900")}>{time(ag.cutoff)}</span>
        <span
          aria-hidden
          className={cx(
            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
            done ? "border-neutral-300 bg-neutral-100 text-neutral-500" : u === "missed" ? "border-red-600 bg-red-600" : u === "soon" ? "border-amber-400 bg-amber-50" : "border-neutral-300 bg-white",
          )}
        >
          {done && <Check size={12} strokeWidth={2} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cx("block truncate text-sm font-medium", done ? "text-neutral-500" : "text-neutral-900")}>{ag.counterparty}</span>
          <span className="block text-xs text-neutral-500">
            {call.id} · {ag.kind}
            {(call.disputed ?? 0) > 0 && ` · ${money(call.disputed!)} in dispute`}
          </span>
        </span>
        <span className={cx("text-sm tabular-nums", done ? "text-neutral-500" : "text-neutral-900")} title={moneyFull(call.agreed ?? call.called)}>
          {money(call.agreed ?? call.called)}
        </span>
        <span className="w-28 text-right">
          <StatusBadge {...sv} />
        </span>
        <span className="w-20 text-right text-xs text-neutral-500 tabular-nums">{done ? "" : left >= 0 ? `in ${duration(left)}` : `${duration(left)} late`}</span>
      </button>
    </li>
  );
}
