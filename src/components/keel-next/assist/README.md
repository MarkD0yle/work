# Keel Next: Keel with an assistant in it

The screens, menus and shortcuts are Keel's own. The assistant adds to them in three places.

## Where it helps

- **Blotter.** A "Keel's note" column says what is wrong, what needs an answer and what is ready to post. The strip above the grid counts and filters by these. Opening a note shows the evidence, what would make it wrong, and the action.
- **Forms.** A new transaction is filled from a pasted confirmation, from earlier trades, or by arithmetic. Each filled field says where its value came from. A suggested correction opens the normal record with the new amounts filled in and the old ones a click away.
- **Next step.** The bar at the foot of the work panel names the most useful next step. Option+N takes it, "Later" moves it to the end, and "more" lists the rest.

## Rules

1. Only a person posts, deletes or lifts a hold.
2. The bar posts directly only rows the person has just ticked, corrected or entered. Anything else opens the evidence first.
3. Posting several rows at once leaves out any with an open question, and says how many.
4. Keel never fills in a price or a size it was not given. It offers the last price as a separate choice.
5. Enter alone never changes the books. Command+Enter accepts the suggestion in the open note.

## How it fits together

The logic is described step by step in [WORKFLOWS.md](WORKFLOWS.md).

`../../keel/assist.ts` defines what Keel offers an assistant. Without one, Keel works as before.

| File | Holds |
| --- | --- |
| `KeelAssist.tsx` | The root. Keeps what was asked, answered and put off. |
| `findings.ts` | What is worth saying about each row, worked out from the live ledger. |
| `predict.ts` | The order of the next steps. |
| `draft.ts` | Reading a confirmation and completing a draft. |
| `GridParts.tsx`, `FindingPanel.tsx`, `NextBar.tsx`, `NewTransaction.tsx` | The parts on screen. |

## What is simulated

There is no model behind this. Checks are rules, text is read by pattern matching, some evidence is written for the demo ledger (`../cases.ts`), and a sample answer arrives six seconds after a question is sent.
