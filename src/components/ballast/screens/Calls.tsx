import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { DataTable, EmptyState, FilterBar, PageHeader, PanelHost, StatusBadge, Tabs, type Column } from "../../patterns";
import { agreementOf, difference, minutesLeft, money, moneyFull, needsAction, statusView, time, urgency } from "../logic";
import { useNav, type CallFilter } from "../nav";
import { useStore } from "../useStore";
import type { Call } from "../types";
import CallPanel from "./CallPanel";

/** 70 → "1h 10m". Tight enough for a table cell. */
function short(min: number) {
  return min < 60 ? `${min}m` : `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ""}`;
}

export default function CallsScreen() {
  const { state } = useStore();
  const nav = useNav();
  const [query, setQuery] = useState("");
  const { calls, clock } = state;

  const counts = {
    action: calls.filter(needsAction).length,
    dispute: calls.filter((c) => (c.disputed ?? 0) > 0).length,
    all: calls.length,
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return calls
      .filter((c) => (nav.filter === "action" ? needsAction(c) : nav.filter === "dispute" ? (c.disputed ?? 0) > 0 : true))
      .filter((c) => !q || `${c.id} ${agreementOf(c).counterparty} ${agreementOf(c).id}`.toLowerCase().includes(q))
      .sort((a, b) => agreementOf(a).cutoff - agreementOf(b).cutoff);
  }, [calls, nav.filter, query]);

  const selected = calls.find((c) => c.id === nav.callId) ?? null;

  const columns: Column<Call>[] = [
    { key: "id", header: "Call", cell: (c) => <span className="font-medium whitespace-nowrap text-neutral-900">{c.id}</span>, sortValue: (c) => c.id },
    {
      key: "cp",
      header: "Counterparty",
      cell: (c) => (
        <span className="whitespace-nowrap">
          {agreementOf(c).counterparty}
          <span className="ml-1.5 text-neutral-400">{agreementOf(c).kind}</span>
        </span>
      ),
      sortValue: (c) => agreementOf(c).counterparty,
    },
    {
      key: "dir",
      header: "Direction",
      cell: (c) => (
        <span className="inline-flex items-center gap-1">
          {c.direction === "pay" ? <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden /> : <ArrowDownLeft size={14} strokeWidth={1.5} aria-hidden />}
          {c.direction === "pay" ? "Pay" : "Receive"}
        </span>
      ),
      sortValue: (c) => c.direction,
    },
    { key: "called", header: "Called", align: "right", cell: (c) => <span title={moneyFull(c.called)}>{money(c.called)}</span>, sortValue: (c) => c.called },
    { key: "ours", header: "Our figure", align: "right", cell: (c) => <span title={moneyFull(c.ours)}>{money(c.ours)}</span>, sortValue: (c) => c.ours },
    {
      key: "diff",
      header: "Difference",
      align: "right",
      cell: (c) => {
        const d = difference(c);
        return d === 0 ? <span className="text-neutral-400">—</span> : <span>{d > 0 ? "+" : ""}{money(d)}</span>;
      },
      sortValue: (c) => Math.abs(difference(c)),
    },
    {
      key: "cutoff",
      header: "Cut-off",
      align: "right",
      cell: (c) => {
        const left = minutesLeft(c, clock);
        const u = urgency(c, clock);
        return (
          <span className="whitespace-nowrap">
            {time(agreementOf(c).cutoff)}
            {u !== "none" && (
              <span className={u === "missed" ? "ml-1.5 text-red-700" : u === "soon" ? "ml-1.5 text-amber-700" : "ml-1.5 text-neutral-400"}>
                {left >= 0 ? short(left) : "late"}
              </span>
            )}
          </span>
        );
      },
      sortValue: (c) => agreementOf(c).cutoff,
    },
    {
      key: "status",
      header: "Status",
      cell: (c) => (
        <span className="inline-flex items-center gap-1.5">
          <StatusBadge {...statusView(c, clock)} />
          {(c.disputed ?? 0) > 0 && <StatusBadge tone="warning" label="Dispute" />}
        </span>
      ),
    },
  ];

  const main = (
    <div className="flex h-full flex-col">
      <div className="space-y-4 px-6 pt-5 pb-3">
        <PageHeader title="Margin calls" description="Every call today, ordered by cut-off." />
        <Tabs<CallFilter>
          label="Call views"
          value={nav.filter}
          onChange={nav.setFilter}
          tabs={[
            { value: "action", label: "Needs action", count: counts.action },
            { value: "dispute", label: "In dispute", count: counts.dispute },
            { value: "all", label: "All", count: counts.all },
          ]}
        />
        <FilterBar search={query} onSearch={setQuery} searchPlaceholder="Search call, counterparty or agreement" />
      </div>
      <div className="min-h-0 flex-1 px-6 pb-6">
        <DataTable
          caption="Margin calls"
          columns={columns}
          rows={rows}
          rowKey={(c) => c.id}
          onRowClick={(c) => nav.openCall(c.id)}
          activeKey={nav.callId}
          density="comfortable"
          empty={
            query ? undefined : nav.filter === "action" ? (
              <EmptyState kind="clear" title="Nothing needs you" description="Every call due today is agreed and covered." />
            ) : nav.filter === "dispute" ? (
              <EmptyState kind="clear" title="No open disputes" description="Every difference with a counterparty is settled." />
            ) : undefined
          }
        />
      </div>
    </div>
  );

  return (
    <div className="h-full p-4">
      <PanelHost
        label="Call detail"
        open={!!selected}
        onClose={() => nav.openCall(null)}
        mode="push"
        initialWidth="md"
        main={main}
        panel={selected ? <CallPanel key={selected.id} call={selected} /> : null}
      />
    </div>
  );
}
