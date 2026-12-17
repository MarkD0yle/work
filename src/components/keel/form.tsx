/* Keel — form controls.
 *
 * One of each: field, text / number / date input, select, checkbox and lookup
 * field. Every record screen builds its forms from these (see
 * DESIGN-SYSTEM.md). Controls are 32px high, or 28px inside a table cell. */

import clsx from "clsx";
import { Check, Search } from "lucide-react";
import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { useLookup, type LookupKind, type LookupRow } from "./lookupData";
import { inputCls } from "./tokens";

const INVALID = "border-rose-500 focus:border-rose-500 focus:ring-rose-500";

type Common = {
  /** Marks the control as failing validation. */
  invalid?: boolean;
  /** 28px high, for a control inside a table cell. */
  cell?: boolean;
};

const control = ({ invalid, cell }: Common, ...extra: (string | false | undefined)[]) => clsx(inputCls, cell && "h-7", invalid && INVALID, ...extra);

/* ── Field ────────────────────────────────────────────────────────── */

/** A label with its control. In read mode (`editing={false}`, or no control)
 *  the value is plain text, and an empty value shows "—". */
export function Field({
  label,
  value,
  required,
  editing,
  error,
  hint,
  mono,
  wide,
  group,
  children,
}: {
  label: string;
  /** Shown in read mode. */
  value?: ReactNode;
  required?: boolean;
  /** Defaults to true when a control is given. */
  editing?: boolean;
  /** True for "<label> is required", or the message to show. */
  error?: boolean | string;
  hint?: ReactNode;
  mono?: boolean;
  /** Spans two columns of the form grid. */
  wide?: boolean;
  /** The control is several controls (checkboxes, a lookup), so the label is a caption, not a `<label>`. */
  group?: boolean;
  children?: ReactNode;
}) {
  const showControl = !!children && editing !== false;
  const empty = value === "" || value === undefined || value === null;
  const Tag = group ? "div" : "label";
  return (
    <Tag role={group ? "group" : undefined} aria-label={group ? label : undefined} className={clsx("flex min-w-0 flex-col gap-1", wide && "col-span-2")}>
      <span className="text-xs text-neutral-500">
        {label}
        {required && <span className="ml-0.5 text-rose-600" aria-label="required">*</span>}
      </span>
      {showControl ? (
        children
      ) : (
        <span className={clsx("truncate text-[13px]", empty ? "text-neutral-400" : "text-neutral-900", mono && "font-mono text-[12px]")}>{empty ? "—" : value}</span>
      )}
      {showControl && error ? (
        <span className="text-[11px] text-rose-700">{error === true ? `${label} is required` : error}</span>
      ) : showControl && hint ? (
        <span className="text-[11px] text-neutral-400">{hint}</span>
      ) : null}
    </Tag>
  );
}

/** A row of checkboxes or other small controls, at the height of an input. */
export function ControlRow({ children }: { children: ReactNode }) {
  return <div className="flex min-h-8 flex-wrap items-center gap-x-6 gap-y-2">{children}</div>;
}

/* ── Inputs ───────────────────────────────────────────────────────── */

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className"> & Common & { mono?: boolean; className?: string };

export function TextInput({ invalid, cell, mono, className, ...rest }: InputProps) {
  return <input {...rest} className={control({ invalid, cell }, mono && "font-mono", className)} />;
}

/** Right-aligned, tabular figures. */
export function NumberInput(props: InputProps) {
  return <TextInput inputMode="decimal" {...props} className={clsx("text-right tabular-nums", props.className)} />;
}

export function DateInput(props: InputProps) {
  return <TextInput {...props} type="date" />;
}

export function Select({
  id,
  options,
  value,
  defaultValue,
  onChange,
  placeholder,
  invalid,
  cell,
  disabled,
  className,
  "aria-label": ariaLabel,
}: Common & {
  id?: string;
  options: readonly string[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** An empty first option, shown muted until a value is chosen. */
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <select
      id={id}
      aria-label={ariaLabel}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      onChange={onChange && ((e) => onChange(e.target.value))}
      className={control({ invalid, cell }, placeholder !== undefined && value === "" && "text-neutral-400!", className)}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

/** A square box in the accent colour, the same as the table's row boxes. */
export function Checkbox({
  label,
  checked,
  defaultChecked,
  onChange,
  disabled,
  "aria-label": ariaLabel,
}: {
  label?: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  "aria-label"?: string;
}) {
  return (
    <label className={clsx("inline-flex items-center gap-2 text-[13px]", disabled ? "text-neutral-400" : "cursor-pointer text-neutral-800")}>
      <span className="relative flex h-3.5 w-3.5 shrink-0">
        <input
          type="checkbox"
          aria-label={ariaLabel}
          checked={checked}
          defaultChecked={defaultChecked}
          disabled={disabled}
          onChange={onChange && ((e) => onChange(e.target.checked))}
          className="peer h-3.5 w-3.5 cursor-[inherit] appearance-none border border-neutral-300 bg-white outline-none checked:border-keel checked:bg-keel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-keel disabled:bg-neutral-100"
        />
        <Check size={11} strokeWidth={3} className="pointer-events-none absolute inset-0 m-auto hidden text-(--k-on-accent) peer-checked:block" />
      </span>
      {label}
    </label>
  );
}

/** A code with a button that opens its lookup, and the name the code stands for. */
export function LookupField({
  name,
  lookup,
  lookupLabel,
  onLookup,
  onPick,
  ...input
}: InputProps & {
  /** Read-only name of the record the code refers to. Omit where there is none. */
  name?: string;
  /** What the button searches. The chosen row fills the code and the name. */
  lookup?: LookupKind;
  /** What the button looks up, e.g. "Look up LEI". */
  lookupLabel: string;
  onLookup?: () => void;
  onPick?: (row: LookupRow) => void;
}) {
  const open = useLookup();
  const [picked, setPicked] = useState<LookupRow | null>(null);
  const shownName = picked ? picked.name : name;
  return (
    <div className="flex min-w-0">
      {/* Beside a name the code keeps a fixed width; alone it fills the field. */}
      <span className={name !== undefined ? "w-28 shrink-0" : "min-w-0 flex-1"}>
        {/* A pick remounts the input so an uncontrolled field shows the new code. */}
        <TextInput mono key={picked?.code} {...input} defaultValue={input.value === undefined ? (picked?.code ?? input.defaultValue) : undefined} />
      </span>
      {name !== undefined && <span className="-ml-px flex h-8 min-w-0 flex-1 items-center truncate border border-neutral-300 bg-neutral-50 px-2 text-[13px] text-neutral-600">{shownName || "—"}</span>}
      <button
        type="button"
        title={lookupLabel}
        aria-label={lookupLabel}
        disabled={input.disabled}
        onClick={() => {
          onLookup?.();
          if (lookup && open)
            open({
              kind: lookup,
              onPick: (row) => {
                setPicked(row);
                onPick?.(row);
              },
            });
        }}
        className="-ml-px flex h-8 w-8 shrink-0 items-center justify-center border border-neutral-300 bg-white text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-keel disabled:opacity-40"
      >
        <Search size={14} />
      </button>
    </div>
  );
}
