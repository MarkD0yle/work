import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Calculator,
  FileText,
  Gauge,
  Inbox,
  Plus,
  Star,
  TriangleAlert,
  Upload,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { cx, focus, text } from "../patterns/tokens";
import {
  AREA_BY_ID,
  CREATE_OPTIONS,
  PRINCIPLES,
  TYPE_LABEL,
  agoLabel,
  type Area,
  type AreaId,
  type CreateOption,
  type Item,
  type ItemType,
  type Task,
  type Tone,
  type Verb,
} from "./model";
import { card, countPill, lift, sectionTitle, softButton } from "./styles";

/* ------------------------------------------------------------------ *
 * Icons and tone
 * ------------------------------------------------------------------ */

const TYPE_ICON: Record<ItemType, LucideIcon> = {
  estimate: Calculator,
  analysis: BarChart3,
  report: FileText,
  exception: TriangleAlert,
  upload: Upload,
  scorecard: Gauge,
};

const AREA_ICON: Record<AreaId, LucideIcon> = {
  pretrade: Calculator,
  posttrade: BarChart3,
  exceptions: TriangleAlert,
  peer: Users,
  inbox: Inbox,
};

/* Area colour is a quiet identity cue on the icon tile, never a status. */
const AREA_HUE: Record<AreaId, string> = {
  pretrade: "bg-sky-500/10 text-sky-700",
  posttrade: "bg-indigo-500/10 text-indigo-700",
  exceptions: "bg-amber-500/15 text-amber-800",
  peer: "bg-teal-500/10 text-teal-700",
  inbox: "bg-blue-500/10 text-blue-700",
};

const SIGNAL: Record<Tone, { dot: string; text: string }> = {
  neutral: { dot: "bg-neutral-400", text: "text-neutral-600" },
  info: { dot: "bg-blue-500", text: "text-blue-700" },
  warning: { dot: "bg-amber-400", text: "text-amber-800" },
  negative: { dot: "bg-red-500", text: "text-red-700" },
};

export function TypeIcon({ type, area, size = "md" }: { type: ItemType; area: AreaId; size?: "sm" | "md" | "lg" }) {
  const Icon = TYPE_ICON[type];
  const box = size === "sm" ? "h-7 w-7" : size === "md" ? "h-8 w-8" : "h-10 w-10";
  const glyph = size === "lg" ? "h-5 w-5" : size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  return (
    <span aria-hidden className={cx("inline-flex shrink-0 items-center justify-center", AREA_HUE[area], box)}>
      <Icon className={glyph} strokeWidth={1.75} />
    </span>
  );
}

export function SignalText({ tone, label }: { tone: Tone; label: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 text-[11px] font-medium", SIGNAL[tone].text)}>
      <span aria-hidden className="relative flex h-1.5 w-1.5">
        {(tone === "negative" || tone === "warning") && (
          <span className={cx("absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 motion-reduce:hidden", SIGNAL[tone].dot)} />
        )}
        <span className={cx("relative inline-flex h-1.5 w-1.5 rounded-full", SIGNAL[tone].dot)} />
      </span>
      {label}
    </span>
  );
}

/* ------------------------------------------------------------------ *
 * Motion: sections rise in gently, once, in reading order.
 * ------------------------------------------------------------------ */

export function Reveal({ i = 0, children, className }: { i?: number; children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1], delay: 0.04 * i }}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ *
 * Design-note marker
 * ------------------------------------------------------------------ */

export function Marker({ n, show, onOpen }: { n: number[]; show: boolean; onOpen: (n: number) => void }) {
  if (!show) return null;
  return (
    <span className="inline-flex gap-1">
      {n.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onOpen(k)}
          aria-label={`Design note ${k}: ${PRINCIPLES.find((p) => p.n === k)?.title ?? ""}`}
          className={cx(
            "inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-fuchsia-600 px-1.5 text-[10px] font-bold text-white shadow-sm shadow-fuchsia-600/30 hover:bg-fuchsia-700",
            focus,
          )}
        >
          {k}
        </button>
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ *
 * Section shell
 * ------------------------------------------------------------------ */

export function Section({
  title,
  count,
  notes,
  actions,
  children,
  id,
}: {
  title: string;
  count?: number;
  notes?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  id: string;
}) {
  return (
    <section aria-labelledby={id} className="min-w-0">
      <div className="mb-3 flex min-h-7 items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 id={id} className={sectionTitle}>
            {title}
          </h2>
          {count !== undefined && <span className={countPill}>{count}</span>}
          {notes}
        </div>
        {actions && <div className="flex items-center gap-0.5">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ *
 * Continue — the one most likely next step. Dark, so it is the first
 * thing the eye lands on.
 * ------------------------------------------------------------------ */

export function ContinueCard({
  item,
  verb,
  ago,
  onResume,
  onSkip,
  hasMore,
}: {
  item: Item;
  verb: Verb;
  ago: number;
  onResume: () => void;
  onSkip: () => void;
  hasMore: boolean;
}) {
  const area = AREA_BY_ID[item.area];
  const p = item.progress;
  const pct = p ? Math.round((p.done / p.total) * 100) : 0;
  return (
    <div className="relative overflow-hidden bg-neutral-950 text-white shadow-xl shadow-neutral-900/10">
      {/* Soft colour blooms in the corners; decoration only. */}
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-sky-500/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />
      <div className="relative flex flex-wrap items-center gap-x-8 gap-y-4 p-5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[11px] font-medium text-sky-300">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-sky-400" />
            </span>
            Pick up where you left off
          </div>
          <div className="mt-1.5 truncate text-lg font-semibold tracking-tight">{item.name}</div>
          <div className="mt-0.5 text-xs text-neutral-400">
            {area.name} · {TYPE_LABEL[item.type]} · you {verb} this {agoLabel(ago).toLowerCase()}
          </div>
        </div>
        {p && (
          <div className="w-48 shrink-0">
            <div className="flex items-baseline justify-between text-[11px] text-neutral-400">
              <span>
                <span className="text-sm font-semibold text-white tabular-nums">{p.done}</span>
                <span className="tabular-nums"> / {p.total}</span> {p.label}
              </span>
              <span className="tabular-nums">{pct}%</span>
            </div>
            <div className="mt-2 h-1 w-full bg-white/10" aria-hidden>
              <div className="h-1 bg-linear-to-r from-sky-400 to-indigo-400" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
        <div className="flex shrink-0 items-center gap-2">
          {hasMore && (
            <button type="button" className={cx("px-3 py-2 text-xs font-medium text-neutral-400 transition hover:text-white", focus)} onClick={onSkip}>
              Not now
            </button>
          )}
          <button
            type="button"
            className={cx("group inline-flex items-center gap-2 bg-white px-4 py-2 text-xs font-semibold text-neutral-950 transition hover:bg-sky-50", focus)}
            onClick={onResume}
          >
            Resume
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Favourites
 * ------------------------------------------------------------------ */

export function FavouriteTile({
  item,
  index,
  total,
  editing,
  onOpen,
  onUnpin,
  onMove,
  onDragStart,
  onDropOn,
  dragging,
}: {
  item: Item;
  index: number;
  total: number;
  editing: boolean;
  onOpen: () => void;
  onUnpin: () => void;
  onMove: (to: number) => void;
  onDragStart: () => void;
  onDropOn: () => void;
  dragging: boolean;
}) {
  const [over, setOver] = useState(false);
  const area = AREA_BY_ID[item.area];
  return (
    <li
      draggable
      onDragStart={(e: DragEvent) => {
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onDropOn();
      }}
      className={cx(
        "group relative flex min-h-28 flex-col",
        card,
        !editing && lift,
        over && "ring-2 ring-sky-500",
        dragging && "opacity-40",
        editing && "cursor-grab outline-1 outline-offset-2 outline-neutral-300 outline-dashed",
      )}
    >
      <button type="button" onClick={onOpen} disabled={editing} className={cx("flex flex-1 flex-col items-start p-4 text-left disabled:cursor-grab", focus)}>
        <TypeIcon type={item.type} area={item.area} />
        <div className="mt-3 line-clamp-2 pr-4 text-[13px] leading-snug font-medium text-neutral-900">{item.name}</div>
        <div className="mt-auto w-full truncate pt-1 text-[11px] text-neutral-500">
          {area.name} · {item.context}
        </div>
      </button>

      {editing ? (
        <div className="flex items-center justify-between border-t border-neutral-900/5 px-2 py-1">
          <div className="flex">
            <IconBtn label={`Move ${item.name} earlier`} disabled={index === 0} onClick={() => onMove(index - 1)}>
              <ArrowLeft className="h-3.5 w-3.5" />
            </IconBtn>
            <IconBtn label={`Move ${item.name} later`} disabled={index === total - 1} onClick={() => onMove(index + 1)}>
              <ArrowRight className="h-3.5 w-3.5" />
            </IconBtn>
          </div>
          <button type="button" onClick={onUnpin} className={cx("px-1.5 py-0.5 text-[11px] font-medium text-neutral-500 hover:text-red-700", focus)}>
            Remove
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={onUnpin}
            aria-label={`Remove ${item.name} from favourites`}
            title="Remove from favourites"
            className={cx("absolute top-3 right-3 p-1 text-amber-400 transition hover:scale-110 hover:text-neutral-300", focus)}
          >
            <Star className="h-3.5 w-3.5" fill="currentColor" />
          </button>
          <ArrowUpRight aria-hidden className="pointer-events-none absolute right-3 bottom-3 h-3.5 w-3.5 text-neutral-300 opacity-0 transition group-hover:opacity-100" />
        </>
      )}
    </li>
  );
}

export function AddTile({ onClick, label = "Add favourite" }: { onClick: () => void; label?: string }) {
  return (
    <li className="min-h-28">
      <button
        type="button"
        onClick={onClick}
        className={cx(
          "group flex h-full w-full flex-col items-center justify-center gap-2 border border-dashed border-neutral-300 text-xs font-medium text-neutral-500 transition hover:border-sky-400 hover:bg-sky-50/50 hover:text-sky-800",
          focus,
        )}
      >
        <span className="inline-flex h-8 w-8 items-center justify-center bg-neutral-900/5 transition group-hover:bg-sky-500/10">
          <Plus className="h-4 w-4" />
        </span>
        {label}
      </button>
    </li>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={cx("p-1 text-neutral-500 hover:bg-neutral-900/5 hover:text-neutral-900 disabled:opacity-30", focus)}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ *
 * Recently used
 * ------------------------------------------------------------------ */

export function RecentRow({
  item,
  verb,
  ago,
  pinned,
  fresh,
  onOpen,
  onPin,
  onRemove,
}: {
  item: Item;
  verb: Verb;
  ago: number;
  pinned: boolean;
  fresh: boolean;
  onOpen: () => void;
  onPin: () => void;
  onRemove: () => void;
}) {
  const area = AREA_BY_ID[item.area];
  return (
    <li className={cx("group flex items-center gap-1 pr-2 transition-colors", fresh ? "bg-sky-50" : "hover:bg-neutral-900/[0.025]")}>
      <button type="button" onClick={onOpen} className={cx("flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 text-left", focus)}>
        <TypeIcon type={item.type} area={item.area} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium text-neutral-900">{item.name}</div>
          <div className="truncate text-[11px] text-neutral-500">
            {area.name} · {TYPE_LABEL[item.type]}
            {item.owner && <span> · by {item.owner}</span>}
          </div>
        </div>
        <div className="hidden shrink-0 text-right text-[11px] sm:block">
          <div className="text-neutral-600">You {verb}</div>
          <div className="text-neutral-400 tabular-nums">{agoLabel(ago)}</div>
        </div>
      </button>
      <button
        type="button"
        onClick={onPin}
        aria-pressed={pinned}
        aria-label={pinned ? `Remove ${item.name} from favourites` : `Add ${item.name} to favourites`}
        title={pinned ? "Remove from favourites" : "Add to favourites"}
        className={cx(
          "p-1.5 transition",
          pinned ? "text-amber-400" : "text-neutral-300 opacity-0 group-hover:opacity-100 hover:text-neutral-700 focus-visible:opacity-100",
          focus,
        )}
      >
        <Star className="h-3.5 w-3.5" fill={pinned ? "currentColor" : "none"} />
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${item.name} from recently used`}
        title="Remove from recently used"
        className={cx("p-1.5 text-neutral-300 opacity-0 transition group-hover:opacity-100 hover:text-neutral-700 focus-visible:opacity-100", focus)}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </li>
  );
}

/* ------------------------------------------------------------------ *
 * Explore — the product's main areas.
 *   compact: one row inside a shared list card (side rail)
 *   full:    a card per area (stacked layout)
 * ------------------------------------------------------------------ */

export function AreaCard({
  area,
  compact,
  onArea,
  onTask,
  onCreate,
}: {
  area: Area;
  compact: boolean;
  onArea: () => void;
  onTask: (task: Task) => void;
  onCreate?: () => void;
}) {
  const Icon = AREA_ICON[area.id];
  return (
    <div className={cx("group flex flex-col", compact ? "px-4 py-3.5" : cx(card, lift, "p-5"))}>
      <div className="flex items-start gap-3">
        <span aria-hidden className={cx("inline-flex shrink-0 items-center justify-center", AREA_HUE[area.id], compact ? "h-8 w-8" : "h-10 w-10")}>
          <Icon className={compact ? "h-4 w-4" : "h-5 w-5"} strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <button type="button" onClick={onArea} className={cx("inline-flex items-center gap-1 text-left text-[13px] font-semibold text-neutral-900", focus)}>
            {area.name}
            <ArrowRight aria-hidden className="h-3 w-3 -translate-x-1 text-neutral-400 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
          </button>
          {!compact && <p className="mt-0.5 text-xs leading-snug text-neutral-500">{area.purpose}</p>}
          {area.signal && (
            <div className="mt-1">
              <SignalText tone={area.signal.tone} label={area.signal.label} />
            </div>
          )}
        </div>
      </div>
      <ul className={cx("flex flex-wrap gap-1.5", compact ? "mt-2.5 pl-11" : "mt-4")}>
        {area.tasks.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => onTask(t)}
              className={cx("rounded-full bg-neutral-900/[0.04] px-2.5 py-1 text-[11px] text-neutral-700 transition hover:bg-neutral-900 hover:text-white", focus)}
            >
              {t.label}
            </button>
          </li>
        ))}
        {onCreate && !compact && (
          <li>
            <button
              type="button"
              onClick={onCreate}
              className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-sky-700 ring-1 ring-sky-600/20 transition ring-inset hover:bg-sky-50", focus)}
            >
              <Plus className="h-3 w-3" />
              New
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * "New" menu — every create action, grouped by area.
 * ------------------------------------------------------------------ */

export function CreateMenu({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (o: CreateOption) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector<HTMLButtonElement>("button")?.focus();
    function onDoc(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) onClose();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const buttons = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
        const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = e.key === "ArrowDown" ? (i + 1) % buttons.length : (i - 1 + buttons.length) % buttons.length;
        buttons[next]?.focus();
      }
    }
    // Defer so the click that opened the menu doesn't close it.
    const t = window.setTimeout(() => document.addEventListener("mousedown", onDoc));
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Create new"
      className="absolute top-full right-0 z-40 mt-2 w-80 bg-white/95 p-1.5 shadow-2xl ring-1 shadow-neutral-900/15 ring-neutral-900/10 backdrop-blur-xl"
    >
      <div className="px-2.5 pt-1.5 pb-1 text-[10px] font-semibold tracking-widest text-neutral-400 uppercase">Create</div>
      {CREATE_OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          role="menuitem"
          onClick={() => onPick(o)}
          className="flex w-full items-start gap-3 px-2.5 py-2 text-left transition hover:bg-neutral-900/[0.04] focus:bg-neutral-900/[0.06] focus:outline-none"
        >
          <TypeIcon type={o.type} area={o.area} size="sm" />
          <span className="min-w-0">
            <span className="block text-xs font-medium text-neutral-900">
              {o.label}
              {o.opens && <ArrowUpRight aria-label="opens the Reports inbox" className="ml-1 inline h-3 w-3 text-neutral-400" />}
            </span>
            <span className="block text-[11px] text-neutral-500">
              {AREA_BY_ID[o.area].name} · {o.hint}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Small popover used for Customise.
 * ------------------------------------------------------------------ */

export function Popover({ open, onClose, children, align = "right" }: { open: boolean; onClose: () => void; children: ReactNode; align?: "left" | "right" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) onClose();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    const t = window.setTimeout(() => document.addEventListener("mousedown", onDoc));
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      ref={ref}
      className={cx(
        "absolute top-full z-40 mt-2 w-60 bg-white/95 p-3 shadow-2xl ring-1 shadow-neutral-900/15 ring-neutral-900/10 backdrop-blur-xl",
        align === "right" ? "right-0" : "left-0",
      )}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Design notes drawer
 * ------------------------------------------------------------------ */

export function NotesDrawer({ open, focusN, onClose }: { open: boolean; focusN: number | null; onClose: () => void }) {
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (!open || focusN === null) return;
    listRef.current?.querySelector(`[data-n="${focusN}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [open, focusN]);
  if (!open) return null;
  return (
    <aside aria-label="Design notes" className="flex w-88 shrink-0 flex-col border-l border-neutral-900/5 bg-white">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <div>
          <div className={text.eyebrow}>Design notes</div>
          <div className="mt-0.5 text-sm font-semibold tracking-tight text-neutral-900">Principles behind this home</div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close design notes" className={cx(softButton, "p-1.5", focus)}>
          <X className="h-4 w-4" />
        </button>
      </div>
      <ol ref={listRef} className="flex-1 space-y-1 overflow-y-auto px-3 pb-20">
        {PRINCIPLES.map((p) => (
          <li key={p.n} data-n={p.n} className={cx("px-3 py-3 transition-colors", focusN === p.n && "bg-fuchsia-50")}>
            <div className="flex items-baseline gap-2.5">
              <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-fuchsia-600 px-1.5 text-[10px] font-bold text-white">{p.n}</span>
              <span className="text-[13px] font-semibold text-neutral-900">{p.title}</span>
            </div>
            <div className="mt-1 pl-7.5 text-[10px] font-medium tracking-wide text-neutral-400 uppercase">{p.region}</div>
            <p className="mt-1 pl-7.5 text-xs leading-relaxed text-neutral-600">{p.body}</p>
          </li>
        ))}
      </ol>
    </aside>
  );
}
