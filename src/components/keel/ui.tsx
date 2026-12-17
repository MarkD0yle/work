/* Keel — small shared UI primitives. Tokens live in ./tokens.ts. */

import clsx from "clsx";
import { ChevronDown, ChevronRight, CircleCheck, CircleDashed, CircleX, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode, type Ref } from "react";
import type { PostedStatus } from "./types";

/* ── Primitives ───────────────────────────────────────────────────── */

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  ref?: Ref<HTMLButtonElement>;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  icon?: ReactNode;
};

export function Button({ variant = "secondary", size = "md", icon, className, children, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      {...rest}
      className={clsx(
        "inline-flex shrink-0 items-center justify-center gap-1.5 font-medium transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-keel",
        "disabled:cursor-not-allowed disabled:opacity-40",
        size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-[13px]",
        variant === "primary" && "bg-keel text-(--k-on-accent) shadow-sm hover:bg-keel-deep",
        variant === "secondary" && "border border-neutral-200 bg-white text-neutral-800 shadow-sm hover:bg-neutral-50",
        variant === "ghost" && "text-neutral-700 hover:bg-neutral-100",
        variant === "danger" && "border border-neutral-300 bg-white text-rose-700 hover:bg-rose-50",
        className,
      )}
    >
      {icon}
      {children}
    </button>
  );
}

/** A button with a second, narrow button that opens a menu of related actions.
 *  The main button runs the usual one. */
export function SplitButton({
  variant = "secondary",
  size = "md",
  icon,
  disabled,
  faceDisabled,
  title,
  onClick,
  items,
  menuLabel,
  children,
}: {
  variant?: "primary" | "secondary";
  size?: "sm" | "md";
  icon?: ReactNode;
  disabled?: boolean;
  /** Disables only the main button: the menu stays available. */
  faceDisabled?: boolean;
  /** Tooltip for the main button. */
  title?: string;
  onClick: () => void;
  items: MenuItem[];
  /** Names the arrow button, e.g. "More ways to post". */
  menuLabel: string;
  children: ReactNode;
}) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const arrow = useRef<HTMLButtonElement>(null);
  return (
    <span className="inline-flex shrink-0">
      <Button variant={variant} size={size} icon={icon} disabled={disabled || faceDisabled} title={title} onClick={onClick}>
        {children}
      </Button>
      <Button
        ref={arrow}
        variant={variant}
        size={size}
        disabled={disabled}
        aria-label={menuLabel}
        title={menuLabel}
        aria-haspopup="menu"
        aria-expanded={!!at}
        className={clsx("px-1!", variant === "primary" ? "border-l border-(--k-on-accent)/25" : "-ml-px")}
        onClick={(e) => {
          const r = e.currentTarget.parentElement!.getBoundingClientRect();
          setAt({ x: r.left, y: r.bottom + 4 });
        }}
      >
        <ChevronDown size={13} />
      </Button>
      {at && (
        <Menu
          {...at}
          items={items}
          onClose={() => {
            setAt(null);
            arrow.current?.focus();
          }}
        />
      )}
    </span>
  );
}

/** A square button holding one icon. `label` names it for screen readers and the tooltip. */
export function IconButton({
  label,
  size = "sm",
  className,
  children,
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label" | "title"> & { label: string; size?: "sm" | "md" }) {
  return (
    <button
      type="button"
      {...rest}
      aria-label={label}
      title={label}
      className={clsx(
        "flex shrink-0 items-center justify-center text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-keel disabled:opacity-40 disabled:hover:bg-transparent",
        size === "sm" ? "h-7 w-7" : "h-8 w-8",
        className,
      )}
    >
      {children}
    </button>
  );
}

/* Status the Linear way: a small circle icon plus plain text. The icon's
 * shape carries the meaning as well as its colour. */
export function StatusChip({ status, iconOnly }: { status: PostedStatus; iconOnly?: boolean }) {
  const Icon = status === "Posted" ? CircleCheck : status === "Not Posted" ? CircleDashed : CircleX;
  const tone = status === "Posted" ? "text-keel" : status === "Not Posted" ? "text-amber-500" : "text-neutral-400";
  return (
    <span className={clsx("inline-flex shrink-0 items-center gap-1.5 text-[13px] whitespace-nowrap", status === "Deleted" ? "text-neutral-400 line-through" : "text-neutral-800")}>
      <Icon size={14} strokeWidth={2} className={clsx("shrink-0", tone)} aria-hidden={!iconOnly} />
      {!iconOnly && status}
    </span>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center border border-neutral-300 bg-white px-1 font-sans text-[11px] text-neutral-500">
      {children}
    </kbd>
  );
}

/** The frame every side panel shares: a header row, a body that fills, an optional footer.
 * The caller supplies the container, which decides where the panel sits. */
export function SideFrame({
  title,
  header,
  onClose,
  closeLabel = "Close panel (Esc)",
  footer,
  children,
}: {
  title?: ReactNode;
  /** Controls in the header, after the title. */
  header?: ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <header className="@container flex min-h-11 shrink-0 items-center gap-1 border-b border-neutral-200 bg-white px-2">
        {title && <h2 className="min-w-0 flex-1 truncate px-2 text-[13px] font-semibold text-neutral-900">{title}</h2>}
        {header}
        {onClose && (
          <IconButton label={closeLabel} onClick={onClose} className="mt-2 self-start">
            <X size={16} />
          </IconButton>
        )}
      </header>
      <div className="relative min-h-0 flex-1">{children}</div>
      {footer && <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-neutral-200 bg-white px-3 py-2">{footer}</footer>}
    </>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  size = "md",
  disabled,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  size?: "sm" | "md";
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" className="inline-flex shrink-0 gap-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={clsx(
            "shrink-0 px-2.5 font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50",
            size === "sm" ? "h-6 text-xs" : "h-7 text-[13px]",
            value === o.value ? "bg-neutral-200/80 text-neutral-900" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ── Menus ────────────────────────────────────────────────────────── */

export type MenuItem =
  | {
      kind?: "item";
      label: string;
      icon?: ReactNode;
      shortcut?: string;
      danger?: boolean;
      disabled?: boolean;
      onSelect?: () => void;
      /** A submenu, one level deep. The item opens it and is not itself selectable. */
      items?: MenuItem[];
    }
  | { kind: "separator" }
  | { kind: "label"; label: string }
  | { kind: "custom"; node: ReactNode };

const MENU_W = 240;
const menuTop = (y: number, count: number) => Math.max(4, Math.min(y, window.innerHeight - 40 - count * 30));
const menuButtons = (el: Element | null | undefined) => [...(el?.querySelectorAll<HTMLButtonElement>(":scope > button:not([disabled])") ?? [])];

/** `width` widens the menu for long labels (240px by default); submenus keep the default. */
export function Menu({ x, y, items, onClose, width = MENU_W }: { x: number; y: number; items: MenuItem[]; onClose: () => void; width?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [sub, setSub] = useState<{ i: number; x: number; y: number; focus?: boolean } | null>(null);
  useEffect(() => {
    const down = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("mousedown", down);
    window.addEventListener("keydown", key);
    ref.current?.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus();
    return () => {
      window.removeEventListener("mousedown", down);
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);

  // Keep the menu on screen.
  const left = Math.min(x, window.innerWidth - width - 20);
  const top = menuTop(y, items.length);

  const parent = sub ? items[sub.i] : undefined;
  const subItems = parent && !parent.kind && parent.items ? parent.items : undefined;

  /* A submenu opens beside its item, on the left when there is no room on the right. */
  const openSub = (i: number, el: HTMLElement, focus?: boolean) => {
    const r = el.getBoundingClientRect();
    setSub({ i, x: r.right + MENU_W <= window.innerWidth ? r.right - 2 : r.left - MENU_W + 2, y: r.top - 5, focus });
  };
  // Opened by keyboard or click, a submenu takes focus before the next key arrives.
  useLayoutEffect(() => {
    if (sub?.focus) menuButtons(ref.current?.querySelector("[data-submenu]"))[0]?.focus();
  }, [sub]);
  const closeSub = () => {
    const back = sub && ref.current?.querySelector<HTMLButtonElement>(`[data-item="${sub.i}"]`);
    setSub(null);
    back?.focus();
  };

  const rows = (list: MenuItem[], nested: boolean) =>
    list.map((it, i) => {
      if (it.kind === "separator") return <div key={i} className="my-1 h-px bg-neutral-100" />;
      if (it.kind === "label")
        return (
          <div key={i} className="px-3 pt-1.5 pb-1 text-[11px] font-medium text-neutral-400">
            {it.label}
          </div>
        );
      if (it.kind === "custom") return <div key={i}>{it.node}</div>;
      const hasSub = !nested && !!it.items?.length;
      return (
        <button
          key={i}
          type="button"
          role="menuitem"
          data-item={nested ? undefined : i}
          aria-haspopup={hasSub ? "menu" : undefined}
          aria-expanded={hasSub ? sub?.i === i : undefined}
          disabled={it.disabled}
          onMouseEnter={nested ? undefined : (e) => (hasSub ? openSub(i, e.currentTarget) : setSub(null))}
          onClick={(e) => {
            if (hasSub) return openSub(i, e.currentTarget, true);
            it.onSelect?.();
            onClose();
          }}
          className={clsx(
            "flex h-[30px] w-full items-center gap-2.5 px-3 text-left text-[13px] outline-none",
            "hover:bg-neutral-100 focus:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent",
            hasSub && sub?.i === i && "bg-neutral-100",
            it.danger ? "text-rose-700" : "text-neutral-800",
          )}
        >
          <span className="flex w-4 justify-center text-neutral-500">{it.icon}</span>
          <span className="flex-1 truncate">{it.label}</span>
          {it.shortcut && <span className="text-[11px] text-neutral-400">{it.shortcut}</span>}
          {hasSub && <ChevronRight size={13} className="-mr-1 text-neutral-400" />}
        </button>
      );
    });

  const panel = "fixed z-[100] w-60 border border-neutral-200 bg-white py-1 shadow-xl shadow-black/10";

  // Drawn at the top of the page: a menu opened from the ribbon would otherwise
  // sit under the workspace's bars, which stack above the ribbon.
  return createPortal(
    <div
      ref={ref}
      onKeyDown={(e) => {
        const at = document.activeElement as HTMLButtonElement | null;
        const inSub = !!at?.closest("[data-submenu]");
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const btns = menuButtons(at?.closest("[role=menu]") ?? ref.current?.querySelector("[role=menu]"));
          btns[(btns.indexOf(at!) + (e.key === "ArrowDown" ? 1 : btns.length - 1)) % btns.length]?.focus();
          if (!inSub) setSub(null);
        } else if (e.key === "ArrowRight" && !inSub && at?.getAttribute("aria-haspopup")) {
          e.preventDefault();
          openSub(Number(at.dataset.item), at, true);
        } else if (e.key === "ArrowLeft" && inSub) {
          e.preventDefault();
          closeSub();
        }
      }}
    >
      <div role="menu" style={{ left, top, width }} className={panel}>
        {rows(items, false)}
      </div>
      {sub && subItems && (
        <div role="menu" data-submenu style={{ left: sub.x, top: menuTop(sub.y, subItems.length) }} className={clsx(panel, "max-h-[calc(100vh-8px)] overflow-y-auto")}>
          {rows(subItems, true)}
        </div>
      )}
    </div>,
    document.body,
  );
}

/* A figure with its decimals stepped back, so the magnitude reads first. Zero is muted, negative is red. */
export function Num({ v, dp = 2, className }: { v: number; dp?: number; className?: string }) {
  const [int, dec] = v.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp }).split(".");
  return (
    <span className={clsx("k-num", v === 0 && "text-neutral-400", v < 0 && "text-rose-700", className)}>
      {int}
      {dec && <span className="k-dec">.{dec}</span>}
    </span>
  );
}

/* ── Figures, filters ─────────────────────────────────────────────── */

/** A headline figure: a small label, the number, and a line of context.
 *  The caller's className places it (borders, padding, when it shows). */
export function Tile({
  label,
  value,
  sub,
  tone,
  subTone,
  size = "md",
  className,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  /** Colours the figure: waiting or a warning, or a negative amount. */
  tone?: "warn" | "negative";
  /** Colours the line under the figure. */
  subTone?: "warn";
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="k-eyebrow">{label}</p>
      <p className={clsx("k-num mt-1.5 leading-none font-medium", size === "sm" ? "text-[17px]" : "text-[22px]", tone === "warn" ? "text-amber-700" : tone === "negative" ? "text-rose-700" : "text-neutral-950")}>{value}</p>
      {sub && <p className={clsx("mt-1.5 text-[11px]", subTone === "warn" ? "font-medium text-amber-700" : "text-neutral-500")}>{sub}</p>}
    </div>
  );
}

/** A parameter shown as its name and current value, in a report's parameter bar. */
export function FilterChip({ label, value, onClick }: { label: string; value: string; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex h-7 shrink-0 items-center gap-1.5 border border-neutral-200 bg-white px-2 text-xs shadow-sm hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-keel">
      <span className="text-neutral-500">{label}</span>
      <span className="font-medium text-neutral-900">{value}</span>
    </button>
  );
}

/* ── Feedback and overlays ────────────────────────────────────────── */

/** Reports what the user just did, with Undo where it can be undone. The shell shows one at a time. */
export function Toast({ children, onUndo, raised }: { children: ReactNode; onUndo?: () => void; /** Sits higher, clear of a bar at the foot of the work panel. */ raised?: boolean }) {
  return (
    <div role="status" className={clsx("keel-ink k-rise fixed left-1/2 z-[95] flex min-h-11 w-[360px] -translate-x-1/2 items-center gap-3 border border-neutral-200 bg-white py-2 pr-2 pl-3 text-[13px] text-neutral-900 shadow-2xl shadow-black/30", raised ? "bottom-24" : "bottom-6")}>
      <CircleCheck size={16} className="shrink-0 text-keel" />
      <span className="flex-1">{children}</span>
      {onUndo && (
        <Button size="sm" variant="ghost" className="text-keel" onClick={onUndo}>
          Undo
        </Button>
      )}
    </div>
  );
}

/** Floats over a table while rows are ticked: the count, what it adds up to, and what can be done. */
export function SelectionBar({ count, detail, onClear, children }: { count: number; detail?: ReactNode; onClear: () => void; children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-14 z-40 flex justify-center">
      <div
        role="toolbar"
        aria-label="Actions for selected rows"
        className="keel-ink k-rise pointer-events-auto flex h-12 items-center gap-1.5 border border-neutral-200 bg-white pr-1.5 pl-1.5 whitespace-nowrap text-neutral-900 shadow-2xl shadow-black/40"
      >
        <span className="flex h-9 items-center gap-2 bg-neutral-100 pr-1 pl-3 text-[13px] font-medium">
          <span className="k-num text-keel">{count}</span> selected
          {detail && <span className="k-num hidden text-xs font-normal text-neutral-500 @2xl:inline">{detail}</span>}
          <IconButton label="Clear selection" onClick={onClear}>
            <X size={13} />
          </IconButton>
        </span>
        {children}
        <span className="mx-1 hidden items-center gap-1 text-[11px] text-neutral-500 @3xl:flex">
          <Kbd>Esc</Kbd> clears
        </span>
      </div>
    </div>
  );
}

/** The frame every dialog shares: a dimmed page and a box near the top. Esc or a click outside closes it. */
export function Dialog({ label, onClose, width = 600, children }: { label: string; onClose: () => void; width?: number; children: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-neutral-950/20 pt-[12vh]" onMouseDown={onClose}>
      <div role="dialog" aria-modal aria-label={label} style={{ width }} className="max-w-[92vw] border border-neutral-200 bg-white text-neutral-900 shadow-2xl shadow-black/20" onMouseDown={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Asks before something that cannot be undone. The safe answer has the focus. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}: {
  title: string;
  /** What will be lost. */
  children: ReactNode;
  /** A verb for what happens, e.g. "Discard". */
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog label={title} onClose={onCancel} width={420}>
      <div className="px-4 pt-4 pb-3">
        <h2 className="text-[13px] font-semibold text-neutral-950">{title}</h2>
        <p className="mt-1 text-[13px] text-neutral-600">{children}</p>
      </div>
      <footer className="flex justify-end gap-2 border-t border-neutral-200 px-4 py-3">
        <Button autoFocus onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </footer>
    </Dialog>
  );
}
