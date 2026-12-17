/* Keel Next — the next step, in the same place on every screen. ⌥N takes it. */

import { ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useAssist } from "../../keel/assist";
import { Button, Kbd, Menu } from "../../keel/ui";
import { useMind } from "./memory";
import { forecast } from "./predict";

export function NextBar() {
  const { host, found } = useAssist()!;
  const mind = useMind();
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const inForm = host.focused?.kind === "ta" && host.focused.ta === undefined;
  const { steps, waiting } = forecast(host, found, mind.memory, mind.last, mind.skipped);
  const all = inForm && mind.form ? [mind.form, ...steps] : steps;
  const next = all[0];
  const later = all.slice(1);
  const reading = host.openRow !== null && found.has(host.openRow);

  /* By position, since Alt types another character on a Mac. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.metaKey || e.ctrlKey || e.code !== "KeyN" || !next) return;
      if ((e.target as HTMLElement).closest("[role=dialog], [role=menu]")) return;
      e.preventDefault();
      next.run(host);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section aria-label="Next step" className="@container shrink-0 border-t border-neutral-200 bg-white">
      {/* Too narrow for one line, the step goes above its buttons. */}
      <div className="flex min-h-12 flex-wrap items-center justify-end gap-x-3 gap-y-1.5 px-4 py-2 text-[13px] @2xl:flex-nowrap">
      <p className="min-w-0 basis-full truncate @2xl:flex-1 @2xl:basis-0" aria-live="polite">
        <span className="mr-3 font-semibold text-keel">{reading ? "After this" : "Next"}</span>
        {next ? (
          <>
            <span className="font-medium text-neutral-950">{next.title}</span>
            <span className="ml-2.5 text-neutral-500">{next.why}</span>
          </>
        ) : (
          <span className="text-neutral-700">{waiting ? "Nothing to do until the answers come in." : "Nothing is left to check, and everything is posted."}</span>
        )}
      </p>
      {waiting > 0 && next && <span className="hidden shrink-0 text-[12px] text-neutral-500 @2xl:inline">{waiting} waiting for an answer</span>}
      {next && later.length > 0 && next !== mind.form && (
        <Button size="sm" variant="ghost" title="Put this step at the end of the list" onClick={() => mind.skip(next.id)}>
          Later
        </Button>
      )}
      {later.length > 0 && (
        <Button
          size="sm"
          variant="ghost"
          aria-haspopup="menu"
          aria-expanded={!!menu}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setMenu({ x: r.right - 400, y: r.top - 12 - Math.min(later.length, 10) * 30 });
          }}
        >
          {later.length} more <ChevronUp size={13} />
        </Button>
      )}
      {next && (
        <Button size="sm" variant={reading ? "secondary" : "primary"} onClick={() => next.run(host)}>
          {next.button}
        </Button>
      )}
      {next && <span className="-ml-1 hidden shrink-0 items-center gap-0.5 @2xl:flex" title="Option N takes the next step"><Kbd>⌥</Kbd><Kbd>N</Kbd></span>}
      </div>
      {menu && <Menu {...menu} width={400} onClose={() => setMenu(null)} items={later.slice(0, 10).map((s) => ({ label: s.title, onSelect: () => s.run(host) }))} />}
    </section>
  );
}
