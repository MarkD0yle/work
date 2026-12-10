/* Keel — small shared UI primitives. Tokens live in ./tokens.ts. */

import clsx from "clsx";
import { CircleCheck, CircleDashed, CircleX } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { PostedStatus } from "./types";

/* ── Primitives ───────────────────────────────────────────────────── */

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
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

/* Status the Linear way: a small circle icon plus plain text. The icon's
 * shape carries the meaning as well as its colour. */
export function StatusChip({ status, iconOnly }: { status: PostedStatus; iconOnly?: boolean }) {
  const Icon = status === "Posted" ? CircleCheck : status === "Not Posted" ? CircleDashed : CircleX;
  const tone = status === "Posted" ? "text-keel" : status === "Not Posted" ? "text-amber-500" : "text-neutral-400";
  return (
    <span className={clsx("inline-flex items-center gap-1.5 text-[13px]", status === "Deleted" ? "text-neutral-400 line-through" : "text-neutral-800")}>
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

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  size = "md",
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div role="radiogroup" className="inline-flex shrink-0 gap-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={clsx(
            "shrink-0 px-2.5 font-medium whitespace-nowrap transition-colors",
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

/* A labelled field. In read mode the value is plain text: easier to scan
 * than greyed-out inputs, which look disabled. */
export function Field({
  label,
  value,
  required,
  editing,
  mono,
  wide,
  children,
}: {
  label: string;
  value?: ReactNode;
  required?: boolean;
  editing?: boolean;
  mono?: boolean;
  wide?: boolean;
  children?: ReactNode;
}) {
  const empty = value === "" || value === undefined || value === null;
  return (
    <label className={clsx("flex min-w-0 flex-col gap-1", wide && "col-span-2")}>
      <span className="text-xs text-neutral-500">
        {label}
        {required && <span className="ml-0.5 text-rose-600" aria-label="required">*</span>}
      </span>
      {editing && children ? (
        children
      ) : (
        <span className={clsx("truncate text-[13px]", empty ? "text-neutral-400" : "text-neutral-900", mono && "font-mono text-[12px]")}>
          {empty ? "—" : value}
        </span>
      )}
    </label>
  );
}


export function Card({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={clsx("border border-neutral-200 bg-white", className)}>
      {title && (
        <header className="flex h-10 items-center justify-between border-b border-neutral-100 px-4">
          <h3 className="text-[13px] font-semibold text-neutral-900">{title}</h3>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

/* ── Menus ────────────────────────────────────────────────────────── */

export type MenuItem =
  | { kind?: "item"; label: string; icon?: ReactNode; shortcut?: string; danger?: boolean; disabled?: boolean; onSelect: () => void }
  | { kind: "separator" }
  | { kind: "label"; label: string }
  | { kind: "custom"; node: ReactNode };

export function Menu({ x, y, items, onClose }: { x: number; y: number; items: MenuItem[]; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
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
  const left = Math.min(x, window.innerWidth - 260);
  const top = Math.min(y, window.innerHeight - 40 - items.length * 30);

  // Drawn at the top of the page: a menu opened from the ribbon would otherwise
  // sit under the workspace's bars, which stack above the ribbon.
  return createPortal(
    <div
      ref={ref}
      role="menu"
      style={{ left, top }}
      className="fixed z-[100] w-60 border border-neutral-200 bg-white py-1 shadow-xl shadow-black/10"
      onKeyDown={(e) => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const btns = [...(ref.current?.querySelectorAll<HTMLButtonElement>("button:not([disabled])") ?? [])];
        const i = btns.indexOf(document.activeElement as HTMLButtonElement);
        btns[(i + (e.key === "ArrowDown" ? 1 : btns.length - 1)) % btns.length]?.focus();
      }}
    >
      {items.map((it, i) => {
        if (it.kind === "separator") return <div key={i} className="my-1 h-px bg-neutral-100" />;
        if (it.kind === "label")
          return (
            <div key={i} className="px-3 pt-1.5 pb-1 text-[11px] font-medium text-neutral-400">
              {it.label}
            </div>
          );
        if (it.kind === "custom") return <div key={i}>{it.node}</div>;
        return (
          <button
            key={i}
            type="button"
            role="menuitem"
            disabled={it.disabled}
            onClick={() => {
              it.onSelect();
              onClose();
            }}
            className={clsx(
              "flex h-[30px] w-full items-center gap-2.5 px-3 text-left text-[13px] outline-none",
              "hover:bg-neutral-100 focus:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent",
              it.danger ? "text-rose-700" : "text-neutral-800",
            )}
          >
            <span className="flex w-4 justify-center text-neutral-500">{it.icon}</span>
            <span className="flex-1 truncate">{it.label}</span>
            {it.shortcut && <span className="text-[11px] text-neutral-400">{it.shortcut}</span>}
          </button>
        );
      })}
    </div>,
    document.body,
  );
}

/* A figure with its decimals stepped back, so the magnitude reads first. */
export function Num({ v, dp = 2, className }: { v: number; dp?: number; className?: string }) {
  const [int, dec] = v.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp }).split(".");
  return (
    <span className={clsx("k-num", v === 0 && "text-neutral-400", className)}>
      {int}
      {dec && <span className="k-dec">.{dec}</span>}
    </span>
  );
}
