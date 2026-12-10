/* Keel — transaction notes.
 *
 * Design notes:
 * - A side panel beside the grid, not a separate tab. The transaction you are
 *   writing about stays in view, and clicking another row's note marker
 *   switches the panel to that row.
 * - Notes read as a thread (newest last), the way comments do in Linear. The
 *   old screen was a list plus an empty form, with the note text hidden until
 *   you selected a line.
 * - One composer at the bottom adds a note or saves an edit. Ctrl/⌘ Enter saves. */

import clsx from "clsx";
import { Pencil, StickyNote, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { inputCls } from "../tokens";
import type { Note, Transaction } from "../types";
import { Button, StatusChip } from "../ui";

const MEMO_TYPES = ["Transaction – posting", "Transaction – general", "Settlement", "Security"];

export type NoteDraft = { id?: string; type: string; subject: string; body: string };

export function NotesPanel({
  txn, notes, onSave, onDelete, onClose,
}: {
  txn: Transaction;
  notes: Note[];
  onSave: (draft: NoteDraft) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<NoteDraft>(EMPTY);
  const body = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const editing = !!draft.id;
  const canSave = draft.body.trim().length > 0;

  /* A different transaction starts a clean draft (state adjusted during render). */
  const [lastTa, setLastTa] = useState(txn.ta);
  if (lastTa !== txn.ta) {
    setLastTa(txn.ta);
    setDraft(EMPTY);
  }

  useEffect(() => {
    body.current?.focus();
  }, [txn.ta]);

  const save = () => {
    if (!canSave) return;
    onSave({ ...draft, subject: draft.subject.trim(), body: draft.body.trim() });
    setDraft(EMPTY);
    requestAnimationFrame(() => list.current?.scrollTo({ top: list.current.scrollHeight }));
  };

  return (
    <aside
      aria-label={`Notes for transaction ${txn.ta}`}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          if (editing) setDraft(EMPTY);
          else onClose();
        }
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
      }}
      className="absolute inset-y-0 right-0 z-[45] flex w-[340px] max-w-full flex-col border-l border-neutral-200 bg-white shadow-xl shadow-neutral-900/10 @4xl:static @4xl:shrink-0 @4xl:shadow-none"
    >
      <header className="flex shrink-0 items-start gap-2 border-b border-neutral-100 px-4 py-3">
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-neutral-900">
            <StickyNote size={14} className="text-neutral-500" /> Notes
            {notes.length > 0 && <span className="font-normal text-neutral-400">{notes.length}</span>}
          </h3>
          <p className="mt-1 truncate text-[12px] text-neutral-500">
            <span className="font-mono text-neutral-700">{txn.ta}</span> · {txn.type} · <span className="font-mono">{txn.secId}</span>
          </p>
          <div className="mt-1"><StatusChip status={txn.status} /></div>
        </div>
        <button type="button" aria-label="Close notes" title="Close notes (Esc)" onClick={onClose} className="flex h-7 w-7 shrink-0 items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900">
          <X size={15} />
        </button>
      </header>

      <div ref={list} className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {notes.length === 0 ? (
          <p className="py-8 text-center text-[12px] leading-relaxed text-neutral-500">
            No notes on this transaction yet.
            <br />
            Add one below, for example why it has not been posted.
          </p>
        ) : (
          <ul className="space-y-3">
            {notes.map((n) => (
              <li key={n.id} className={clsx("group border bg-white px-3 py-2.5", draft.id === n.id ? "border-[#5e6ad2]" : "border-neutral-200")}>
                <div className="flex items-center gap-2">
                  <span className="bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-700">{n.type}</span>
                  <span className="ml-auto flex opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                    <button type="button" aria-label="Edit note" title="Edit" onClick={() => { setDraft({ id: n.id, type: n.type, subject: n.subject, body: n.body }); body.current?.focus(); }} className="flex h-6 w-6 items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900">
                      <Pencil size={12} />
                    </button>
                    <button type="button" aria-label="Delete note" title="Delete" onClick={() => onDelete(n.id)} className="flex h-6 w-6 items-center justify-center text-neutral-500 hover:bg-rose-50 hover:text-rose-700">
                      <Trash2 size={12} />
                    </button>
                  </span>
                </div>
                {n.subject && <p className="mt-1.5 text-[13px] font-medium text-neutral-900">{n.subject}</p>}
                <p className="mt-1 text-[13px] leading-relaxed whitespace-pre-wrap text-neutral-700">{n.body}</p>
                <p className="mt-1.5 text-[11px] text-neutral-400">{n.author} · {n.at}{n.edited && " · edited"}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="shrink-0 space-y-2 border-t border-neutral-200 bg-white px-4 py-3">
        {editing && <p className="text-[11px] font-medium text-[#5e6ad2]">Editing a note</p>}
        <div className="flex gap-2">
          <select aria-label="Memo type" value={draft.type} onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value }))} className={clsx(inputCls, "!w-[150px] shrink-0")}>
            {MEMO_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
          <input aria-label="Subject" placeholder="Subject (optional)" value={draft.subject} onChange={(e) => setDraft((d) => ({ ...d, subject: e.target.value }))} className={clsx(inputCls, "min-w-0")} />
        </div>
        <textarea
          ref={body}
          aria-label="Note"
          placeholder="Write a note…"
          rows={3}
          value={draft.body}
          onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
          className={clsx(inputCls, "h-auto resize-none py-1.5 leading-relaxed")}
        />
        <div className="flex items-center gap-2">
          <span className="mr-auto text-[11px] text-neutral-400">Ctrl / ⌘ Enter to save</span>
          {editing && <Button size="sm" onClick={() => setDraft(EMPTY)}>Cancel</Button>}
          <Button size="sm" variant="primary" disabled={!canSave} onClick={save}>{editing ? "Save changes" : "Add note"}</Button>
        </div>
      </div>
    </aside>
  );
}

const EMPTY: NoteDraft = { type: MEMO_TYPES[0], subject: "", body: "" };
