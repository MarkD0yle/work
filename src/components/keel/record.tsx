/* Keel — the record screen layout.
 *
 * A record (transaction, security master, portfolio) is a header naming it, a
 * list of its sections, a form made of panels, and a bar for Save and Cancel
 * while it is being edited. Every record screen is built from these parts
 * (see DESIGN-SYSTEM.md).
 *
 *   <RecordScreen>
 *     <RecordHeader … />
 *     <MessageBar … />            optional
 *     <RecordColumns>
 *       <SectionList … />
 *       <RecordBody> <Panel> <FormGrid> … </RecordBody>
 *     </RecordColumns>
 *     <FooterBar … />             while editing
 *   </RecordScreen>
 */

import { LookupHost } from "./LookupPanel";
import clsx from "clsx";
import { ChevronDown, ChevronRight, CircleAlert, Info, Lock, TriangleAlert, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useContext, useEffect, useId, useState, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { PANELS_EVENT } from "./panels";
import { SectionSlotContext } from "./sectionSlot";
import { ConfirmDialog } from "./ui";

/* ── Frame ────────────────────────────────────────────────────────── */

export function RecordScreen({ children, onTouch, ...rest }: HTMLAttributes<HTMLDivElement> & { /** The user changed the record: typed, chose, or picked from a lookup. */ onTouch?: () => void }) {
  return (
    <div
      {...rest}
      onChangeCapture={
        onTouch &&
        ((e) => {
          const t = e.target as HTMLElement;
          /* Not changes to the record: the lookup panel's own filter, and ticking rows in a sub-grid. */
          if (t.closest('[role="dialog"]') || t.getAttribute("aria-label")?.startsWith("Toggle select")) return;
          onTouch();
        })
      }
      className="@container relative flex h-full min-h-0 flex-col bg-white"
    >
      <LookupHost onPick={onTouch}>{children}</LookupHost>
    </div>
  );
}

/** The section list beside the form. */
export function RecordColumns({ children }: { children: ReactNode }) {
  return <div className="flex min-h-0 flex-1">{children}</div>;
}

/** The scrolling form area. Panels stack with a 16px gap, up to 980px wide. */
export function RecordBody({ scrollRef, children }: { scrollRef?: Ref<HTMLDivElement>; children: ReactNode }) {
  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
      <div className="@container mx-auto max-w-[980px] space-y-4 px-6 py-5">{children}</div>
    </div>
  );
}

/** One section's panels. Hidden sections stay mounted, so their input is kept. */
export function SectionPane({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <div hidden={!on} className={clsx(on && "space-y-4")}>
      {children}
    </div>
  );
}

/* ── Header ───────────────────────────────────────────────────────── */

export function RecordHeader({
  kind,
  title,
  mono,
  named,
  description,
  facts,
  status,
  actions,
}: {
  /** What sort of record this is, e.g. "Security master". */
  kind: string;
  /** The record's own name or identifier. */
  title: string;
  /** The title is an identifier, set in mono. */
  mono?: boolean;
  /** The tab's bar or the pane header already names the record, so the header leaves the name out there.
   *  "hide" drops the whole header there: for a screen whose header holds nothing else. */
  named?: boolean | "hide";
  description?: ReactNode;
  /** Identifying values shown after the title, e.g. type and currency. */
  facts?: { label: string; value: ReactNode }[];
  /** A state marker, e.g. "Editing" or "Not saved". */
  status?: ReactNode;
  actions?: ReactNode;
}) {
  const hide = named && "group-data-paned/pane:hidden group-data-bar/pane:hidden";
  return (
    <header className={clsx("flex h-11 shrink-0 items-center gap-2 border-b border-neutral-100 bg-white px-4 text-[13px]", named === "hide" && "group-data-paned/pane:hidden group-data-bar/pane:hidden")}>
      <span className={clsx("hidden truncate text-neutral-500 @2xl:inline", hide)}>{kind}</span>
      <ChevronRight size={13} className={clsx("hidden shrink-0 text-neutral-300 @2xl:block", hide)} />
      <h2 className={clsx("shrink-0 font-medium text-neutral-900", mono && "font-mono text-[12px]", hide)}>{title}</h2>
      {description && <span className="truncate text-neutral-500">{description}</span>}
      {facts?.map((f) => (
        <span key={f.label} className="hidden shrink-0 items-baseline gap-1.5 border-l border-neutral-200 pl-2 @5xl:flex">
          <span className="text-[12px] text-neutral-500">{f.label}</span>
          <span className="text-neutral-900">{f.value}</span>
        </span>
      ))}
      {status}
      <span className="ml-auto" />
      {actions}
    </header>
  );
}

/** The header's marker while a record is being edited: "Not saved" from the first change. */
export function EditTag({ changed }: { changed: boolean }) {
  return <StatusTag>{changed ? "Not saved" : "Editing"}</StatusTag>;
}

/** Asked when Cancel would lose changes. */
export function DiscardDialog({ what, onKeep, onDiscard }: { /** e.g. "this portfolio" */ what?: string; onKeep: () => void; onDiscard: () => void }) {
  return (
    <ConfirmDialog title={what ? `Discard ${what}?` : "Discard changes?"} confirmLabel="Discard" cancelLabel="Keep editing" onConfirm={onDiscard} onCancel={onKeep}>
      What you entered will be lost. This cannot be undone.
    </ConfirmDialog>
  );
}

/** A small marker in the header for a state that needs attention. */
export function StatusTag({ children }: { children: ReactNode }) {
  return <span className="shrink-0 bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">{children}</span>;
}

/* ── Section list ─────────────────────────────────────────────────── */

export type SectionItem<Id extends string = string> = {
  id: Id;
  label: string;
  /** The section has required fields. */
  required?: boolean;
  /** The section belongs under the one before it that has no parent, and is indented. */
  child?: boolean;
  /** Shows a filled or hollow mark: whether the section holds data. */
  filled?: boolean;
  /** Why the section cannot be opened. A locked section is listed but disabled. */
  locked?: string;
  /** Shown at the end of the row, e.g. a count of missing fields. */
  trailing?: ReactNode;
};

/** The sections of a record. With vertical tabs it moves under the screen's tab in the sidebar. */
export function SectionList<Id extends string>({
  label,
  sections,
  current,
  onSelect,
  note,
}: {
  /** Accessible name, e.g. "Portfolio sections". */
  label: string;
  sections: SectionItem<Id>[];
  current: Id;
  onSelect: (id: Id) => void;
  /** A line under the list: a legend or a hint. */
  note?: ReactNode;
}) {
  const slot = useContext(SectionSlotContext);
  const nav = (
    <nav aria-label={label} className={slot ? "pb-1 pl-5" : "w-52 shrink-0 overflow-y-auto border-r border-neutral-100 bg-white px-2 py-3"}>
      {sections.map((s) => (
        <button
          key={s.id}
          type="button"
          disabled={!!s.locked}
          title={s.locked}
          onClick={() => onSelect(s.id)}
          aria-current={current === s.id}
          className={clsx(
            "flex h-7 w-full items-center gap-2 pr-2 text-left text-[13px]",
            s.child ? "pl-5" : "pl-2",
            s.locked
              ? "cursor-not-allowed text-neutral-400"
              : current === s.id
                ? "bg-neutral-200/70 font-medium text-neutral-950"
                : slot
                  ? "text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-900"
                  : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
          )}
        >
          <span className="flex-1 truncate">
            {s.label}
            {s.required && <span className="ml-0.5 text-rose-600">*</span>}
          </span>
          {s.locked && <Lock size={11} />}
          {s.trailing}
          {s.filled !== undefined && <FilledMark filled={s.filled} />}
        </button>
      ))}
      {note && <p className={clsx("mt-3 px-2 text-[11px] leading-relaxed text-neutral-400", slot && "hidden")}>{note}</p>}
    </nav>
  );
  return slot ? createPortal(nav, slot) : nav;
}

/** Filled: the section holds data. Hollow: it is empty. */
export function FilledMark({ filled, inline }: { filled: boolean; inline?: boolean }) {
  return (
    <span
      title={inline ? undefined : filled ? "Has data" : "Empty"}
      className={clsx("h-1.5 w-1.5 shrink-0", inline && "mr-1 inline-block align-middle", filled ? "bg-neutral-400" : "bg-transparent ring-1 ring-neutral-300 ring-inset")}
    />
  );
}

/* ── Panel ────────────────────────────────────────────────────────── */

/** A titled block of a form. A panel with a title can be collapsed; its contents stay mounted. */
export function Panel({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  useEffect(() => {
    const on = (e: Event) => setOpen((e as CustomEvent<boolean>).detail);
    window.addEventListener(PANELS_EVENT, on);
    return () => window.removeEventListener(PANELS_EVENT, on);
  }, []);

  return (
    <section className={clsx("@container border border-neutral-200 bg-white", className)}>
      {title && (
        <header className={clsx("flex h-10 items-center gap-1 pr-4 pl-1.5", open && "border-b border-neutral-100")}>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen((o) => !o)}
            className="flex h-7 min-w-0 items-center gap-1 pr-2 pl-1 text-left text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-keel"
          >
            {open ? <ChevronDown size={14} className="shrink-0" /> : <ChevronRight size={14} className="shrink-0" />}
            <h3 className="truncate text-[13px] font-semibold text-neutral-900">{title}</h3>
          </button>
          <span className="ml-auto" />
          {actions}
        </header>
      )}
      <div id={id} hidden={!open}>
        {children}
      </div>
    </section>
  );
}

/** Padding for panel content that is not a form grid or a table. */
export function PanelBody({ children }: { children: ReactNode }) {
  return <div className="px-4 py-3">{children}</div>;
}

/** A sub-heading inside a panel, above a further group of fields. */
export function PanelHeading({ children }: { children: ReactNode }) {
  return <p className="border-t border-neutral-100 px-4 pt-3 text-[12px] font-medium text-neutral-500">{children}</p>;
}

/** Plain text inside a panel: an empty state or a note. */
export function PanelNote({ title, children, tall }: { title?: string; children: ReactNode; tall?: boolean }) {
  return (
    <div className={clsx("px-4 text-[12px] text-neutral-500", tall ? "py-10 text-center" : "py-5")}>
      {title && <p className="mb-1 text-[13px] font-medium text-neutral-800">{title}</p>}
      {children}
    </div>
  );
}

/** Fields in three columns where the panel is 576px or wider, two below (or always two with `two`), labels above. */
export function FormGrid({ children, two }: { children: ReactNode; two?: boolean }) {
  return <div className={clsx("grid grid-cols-2 gap-x-6 gap-y-4 px-4 py-4", !two && "@xl:grid-cols-3")}>{children}</div>;
}

/** Two panels side by side where the form is 768px or wider, stacked below. */
export function PanelRow({ children }: { children: ReactNode }) {
  return <div className="grid items-start gap-4 @3xl:grid-cols-2">{children}</div>;
}

/* ── Footer and messages ──────────────────────────────────────────── */

/** Pinned to the bottom of a record while it is being edited. Actions go on the right. */
export function FooterBar({ note, children }: { note?: ReactNode; children: ReactNode }) {
  return (
    <footer className="flex h-14 shrink-0 items-center gap-2 border-t border-neutral-200 bg-white px-6">
      <div className="mr-auto min-w-0 text-[12px] text-neutral-500">{note}</div>
      {children}
    </footer>
  );
}

const TONES = {
  info: { box: "border-neutral-200 bg-neutral-50 text-neutral-700", icon: Info, mark: "text-neutral-500" },
  warning: { box: "border-amber-200 bg-amber-50 text-amber-950", icon: TriangleAlert, mark: "text-amber-600" },
  error: { box: "border-rose-100 bg-rose-50 text-rose-800", icon: CircleAlert, mark: "text-rose-600" },
};

/** A message about the content below it. Sits above that content, full width. */
export function MessageBar({ tone = "info", children, action, onClose }: { tone?: keyof typeof TONES; children: ReactNode; /** One button for what to do about it. */ action?: ReactNode; onClose?: () => void }) {
  const t = TONES[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={clsx("flex min-h-9 shrink-0 items-center gap-2 border-b px-4 py-1.5 text-[13px]", t.box)}>
      <t.icon size={14} className={clsx("shrink-0", t.mark)} />
      <p className="min-w-0 flex-1">{children}</p>
      {action}
      {onClose && (
        <button type="button" aria-label="Dismiss" title="Dismiss" onClick={onClose} className="flex h-6 w-6 shrink-0 items-center justify-center opacity-70 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-keel">
          <X size={14} />
        </button>
      )}
    </div>
  );
}
