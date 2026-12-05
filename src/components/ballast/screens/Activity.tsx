import { useState } from "react";
import { PageHeader, SectionCard, Tabs, Timeline } from "../../patterns";
import { button, cx } from "../../patterns/tokens";
import { time } from "../logic";
import { useNav } from "../nav";
import { useStore } from "../useStore";
import type { ActivityKind } from "../types";

/* Activity — the audit trail. Written by the store, never edited here.
 * Filter it; don't collapse it. */

type View = "all" | ActivityKind;

export default function ActivityScreen() {
  const { state } = useStore();
  const nav = useNav();
  const [view, setView] = useState<View>("all");
  const items = state.activity.filter((a) => view === "all" || a.kind === view).sort((a, b) => b.at - a.at || b.id.localeCompare(a.id, undefined, { numeric: true }));
  const count = (k: ActivityKind) => state.activity.filter((a) => a.kind === k).length;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-5 px-8 py-6">
        <PageHeader title="Activity" description="Everything that happened today, newest first. Each entry is written when the action happens." />
        <Tabs<View>
          label="Activity type"
          value={view}
          onChange={setView}
          tabs={[
            { value: "all", label: "All", count: state.activity.length },
            { value: "call", label: "Calls", count: count("call") },
            { value: "dispute", label: "Disputes", count: count("dispute") },
            { value: "collateral", label: "Collateral", count: count("collateral") },
          ]}
        />
        <SectionCard>
          <Timeline
            label="Today's activity"
            events={items.map((a) => ({
              id: a.id,
              at: time(a.at),
              title: a.title,
              actor: a.actor,
              tone: a.tone,
              detail: a.callId ? (
                <button type="button" className={cx(button.ghost, "-ml-2")} onClick={() => nav.go("calls", { callId: a.callId!, filter: "all" })}>
                  {a.detail ?? a.callId} →
                </button>
              ) : (
                a.detail
              ),
            }))}
          />
        </SectionCard>
      </div>
    </div>
  );
}
