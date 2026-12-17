/* Keel Next — Keel with an assistant in it. The screens, menus and shortcuts are
 * Keel's own; this adds what ../../keel/assist.ts has places for.
 * Design notes: ./README.md */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Assist, AssistHost } from "../../keel/assist";
import KeelShell from "../../keel/Shell";
import type { Transaction } from "../../keel/types";
import { EMPTY, findingsFor, replyFor, type Finding, type Memory } from "./findings";
import { FindingPanel } from "./FindingPanel";
import { Cell, Strip } from "./GridParts";
import { MindContext, type Mind } from "./memory";
import { NewTransaction } from "./NewTransaction";
import { NextBar } from "./NextBar";
import type { Done, Step } from "./predict";

/** How long the sample answer takes, in milliseconds. */
const ANSWER_AFTER = 6000;
const without = (list: number[], tas: number[]) => list.filter((x) => !tas.includes(x));

export default function KeelAssist() {
  const [memory, setMemory] = useState<Memory>(EMPTY);
  const [last, setLast] = useState<Done | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [form, setForm] = useState<Step | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  const onDone = useCallback((kind: Done["kind"], tas: number[]) => {
    setLast({ kind, tas });
    /* A corrected row is judged afresh: what was said was about the old amounts. */
    if (kind === "correct")
      setMemory((m) => ({
        asked: without(m.asked, tas),
        fine: without(m.fine, tas),
        corrected: [...without(m.corrected, tas), ...tas],
        replies: Object.fromEntries(Object.entries(m.replies).filter(([ta]) => !tas.includes(Number(ta)))),
      }));
  }, []);

  const ask = useCallback((row: Transaction, to: string, text: string, host: AssistHost) => {
    const { ta } = row;
    setMemory((m) => ({ ...m, asked: [...without(m.asked, [ta]), ta] }));
    setLast({ kind: "ask", tas: [ta] });
    host.addNote(ta, { type: "Transaction – general", subject: `To ${to}`, body: text, author: "You" });
    host.notify(`Sent to ${to}`);
    timers.current.push(
      window.setTimeout(() => {
        const reply = replyFor(row, to);
        /* A row that is right as posted needs nothing more. An answer that it is wrong is news, so it is raised even if the row was called fine before. */
        setMemory((m) => ({ ...m, replies: { ...m.replies, [ta]: reply }, fine: !reply.right ? without(m.fine, [ta]) : row.status === "Posted" ? [...m.fine, ta] : m.fine }));
        host.addNote(ta, { type: "Transaction – general", subject: "", body: reply.says, author: to });
        host.notify(`${to} answered about ${ta}`);
      }, ANSWER_AFTER),
    );
  }, []);

  const mind = useMemo<Mind>(
    () => ({
      memory, last, skipped, form, setForm, ask,
      skip: (id) => setSkipped((s) => [...s.filter((x) => x !== id), id]),
      fine: (tas) => {
        setMemory((m) => ({ ...m, fine: [...m.fine, ...tas] }));
        setLast({ kind: "fine", tas });
      },
      unfine: (tas) => setMemory((m) => ({ ...m, fine: without(m.fine, tas) })),
    }),
    [memory, last, skipped, form, ask],
  );

  const assist = useMemo<Assist>(
    () => ({
      read: (rows, notes) => findingsFor(rows, notes, memory),
      fillFor: (ta, found) => (found.get(ta) as Finding | undefined)?.fill,
      onDone,
      Cell, Strip, Panel: FindingPanel, NextBar, NewTransaction,
    }),
    [memory, onDone],
  );

  return (
    <MindContext value={mind}>
      <KeelShell assist={assist} />
    </MindContext>
  );
}
