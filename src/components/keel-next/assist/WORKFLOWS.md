# Keel Next: how the AI logic works

This describes what the assistant in Keel Next does, step by step, as the code stands. The design rules are in [README.md](README.md).

**No model is connected.** The checks are rules, text is read by pattern matching, and some evidence and every reply are samples. See [What is simulated](#what-is-simulated).

## The whole loop

```mermaid
flowchart TD
  A[Ledger rows, notes, answers so far] --> B[Check every row]
  B --> C[Findings: looks wrong, needs an answer, ready to post]
  C --> D[Notes in the blotter]
  C --> E[Suggested values in forms]
  C --> F[Next step bar]
  D --> G[A person acts]
  E --> G
  F --> G
  G --> A
```

The findings are worked out again whenever a row, a note or an answer changes. Posting, correcting, deleting or adding a row therefore updates the notes, the counts and the next step together.

Every finding has one of three tones:

| Tone | Shown as | Meaning |
| --- | --- | --- |
| `fix` | Looks wrong | Something should change |
| `ask` | Needs an answer | Someone has to confirm or decide |
| `ready` | Ready to post | Checked, and nothing is in the way |

A posted row with nothing wrong has no finding.

## 1. Checking a row

Code: `findings.ts`.

Three sets of rows are handled first, with evidence written for the demo: the Orrin contribution and distribution, the two Brannock transfers, and the conversion on hold. They count only while they are not posted. Rows with one cause share one finding and are posted together.

Every other row that is not deleted goes through these checks in order. **The first match decides.**

| # | Check | Applies to | Result | Suggested action |
| --- | --- | --- | --- | --- |
| 1 | A person said the row is fine | Posted | No finding | None |
| 2 | Someone answered that the row is wrong | Any | Looks wrong | Delete it, or correct it with the amount they gave |
| 3 | An earlier row has the same type, security, portfolio, trade date, units and cash | Not posted | Looks wrong | Delete the copy |
| 4 | A repo closes more than is still open | Any | Looks wrong | Ask the repo desk |
| 5 | The price is half or less, or double or more, of the last one, and moving the decimal point brings it within 20% | Trades | Looks wrong | Correct it |
| 6 | There is no settlement cash | Trades | Needs an answer | Ask the order desk |
| 7 | The principal is more than 10 times the next largest in the ledger | Any | Looks wrong | Ask the order desk |
| 8 | The price is more than 5% outside every earlier one, and nobody has answered yet | Trades, not posted | Needs an answer | Ask the custodian |
| 9 | A note says "do not post", "held until" or "hold until" | Not posted | Needs an answer | Lift the hold and post |
| 10 | Nothing above matched | Not posted | Ready to post | Post |

"Trades" are purchases, sales and option purchases.

**Wrong prices do not judge other prices.** Before comparing, Keel takes the middle of the earlier prices and leaves out any that are half of it or less, or double it or more. Without this, the sale booked at 0.80 would make a correct price look wrong.

### What this finds in the sample ledger

| Row | Note in the blotter | Suggested action |
| --- | --- | --- |
| 87089 (posted) | 138× the next largest | Ask the order desk |
| 86864 | Nothing left for it to close | Ask the repo desk |
| 83851 (posted) | Price 0.80, last was 8.68 | Correct it |
| 83588 | Same as 83581 | Delete it |
| 87209 | Price 9.2% under earlier trades | Ask the custodian |
| 99323 | On hold, but the notice has arrived | Lift the hold and post |
| 83846 (posted) | No price | Ask the order desk |
| 92250, 92251 | Matches the partnership statement | Post both |
| 83731, 83825 | Units are there to move | Post both |

## 2. Acting on a finding

Code: `FindingPanel.tsx`, `KeelAssist.tsx`.

Clicking a note opens a panel beside the grid. It shows the reason, what Keel checked, usually what would make Keel wrong, and one suggested action. Most findings also offer a way to disagree, such as "It is fine", "Post anyway" or "Keep both".

| Action | What happens |
| --- | --- |
| Post | The rows are posted, and the panel opens the next finding |
| Delete | The row is marked deleted, and the panel opens the next finding |
| Ask | The message is sent, and the row waits (below) |
| Correct | The record opens with the new amounts filled in (section 4) |
| It is fine | A posted row stays as it is, and its finding goes away, even if someone has said the row is wrong. If an answer that it is wrong arrives later, the finding comes back |

Command+Enter (or Control+Enter) takes the suggested action. Opening a note does not select any button, so pressing Enter by accident changes nothing.

### Asking someone

```mermaid
flowchart TD
  A[Keel drafts the message] --> B[A person edits and sends it]
  B --> C[Copy saved in the row's notes, row marked as waiting]
  C --> D[Next step bar moves on to other work]
  D --> E[Answer arrives and is saved in the notes]
  E --> F{Is the row right?}
  F -->|Yes, already posted| G[Finding goes away]
  F -->|Yes, not posted| H[Ready to post]
  F -->|No| I[Correct it or delete it]
```

A corrected row is judged from the start. Earlier questions, answers and "It is fine" are forgotten, because they were about the old amounts.

### Posting several rows

When two or more rows are posted together, any that look wrong or need an answer are left out, and the message says how many. A single row is the person's own decision and is always posted.

## 3. Filling in a new transaction

Code: `draft.ts`, `NewTransaction.tsx`.

```mermaid
flowchart TD
  A[Pasted or typed text] --> B[Read what it says]
  B --> C[Fill gaps from earlier trades]
  C --> D[Work out amounts]
  D --> E[Run the same checks as the blotter]
  E -->|Looks fine| F[Save]
  E -->|Warning| G[Use the suggested price, edit, or save anyway]
  G --> F
  F --> H[Next step: post it, or review it if a warning remains]
```

Each value has one source, shown under its field. What a person types always wins, then the text, then what Keel works out.

| Field | If the text does not give it |
| --- | --- |
| Type, security, units | Left empty |
| Price | Worked out only if the text gives units and total cash. Otherwise left empty, with the last price offered as "Use it" |
| Portfolio, broker, manager | The most common value on earlier trades of the same kind in that security |
| Trade date | The ledger's current date |
| Settlement date | The usual number of days after the trade date, moved past a weekend |
| Principal | Units × price, divided by 100 for bonds |
| Settlement cash | The same as principal |

The text reader understands:

- Buy and sell words, and the security, portfolio, broker and manager names Keel knows.
- Dates such as `12/15/2026` (month first), `2026-12-15` and `15 Dec`, and settlement as `T+2`.
- Sizes such as `12,000`, `20k` and `1.5m`.
- A price after "at", "@" or "price", and a total after "net", "total", "cash", "consideration" or "amount".

**Example.** `Purchase 15,000 NGT-EQ at 84.50, trade date 12/09/2026`

- From the text: type, security, units, price and trade date.
- From earlier trades: portfolio GLB-FI-A, settlement 12/14/2026 (three days later falls on a Saturday), broker and manager.
- Worked out: principal and settlement cash of 1,267,500.00.
- Warning: the last price was 8.68, so 84.50 looks like a typing slip. Keel offers "Use 8.45".

## 4. Correcting a transaction

Code: `../../keel/views/TransactionRecord.tsx`, with the values from `findings.ts`.

1. Keel gets the right amount from the decimal check or from someone's answer.
2. The normal record opens in edit mode with the new amounts filled in. Each one shows the old amount and "Put it back".
3. Nothing changes until a person saves.
4. Saving sets the row to Not Posted and runs the checks again. The change can be undone.
5. If it now checks out, the next step is to post it.

## 5. Predicting the next step

Code: `predict.ts`, `NextBar.tsx`.

The bar shows the first step in this order. The rest are under "more".

1. The field or action the new transaction form is waiting for.
2. Post the ticked rows that are ready.
3. Save the record being edited, if it has a finding.
4. Finish a row that was just corrected or entered: post it, or review it if something still looks wrong.
5. Review the record that is open.
6. Review a row someone has just answered about.
7. After posting, review more rows that are ready to post.
8. Everything else: looks wrong, then needs an answer, then ready to post. The largest amounts come first in each.

Three adjustments follow:

- Rows waiting for an answer are left out and counted separately.
- The finding already open in the panel is left out, because the panel has its own buttons. The bar then reads "After this".
- Steps put off with "Later" go to the end.

Option+N takes the first step. The bar posts directly only for steps 2 and 4, where the person has just chosen or changed those rows. Steps 1 and 3 go to a field or save what the person has entered. Everything else opens the evidence.

## What always needs a person

- Posting, deleting and lifting a hold.
- Sending a message.
- Saving a new or corrected transaction.
- Entering a price or a size that is not in the text and cannot be worked out from it.

## What is simulated

| Part | In this demo |
| --- | --- |
| Reading text | Pattern matching, not a language model |
| Replies | Written in advance, and shown six seconds after a message is sent. Nothing leaves the page. Rows without their own reply get "Confirmed" |
| Evidence for five findings | Written in `../cases.ts`: the three sets of rows in section 1, the copy (83588) and the repo (86864) |
| The repo check | Works on the original sample rows, not on new ones |
| Custodian statements | Derived from the sample ledger, not from a custodian |
| Brokers and managers on earlier trades | The sample ledger does not hold them, so they are assigned from the transaction number |
| Memory | Lasts until the page is reloaded |

The first step towards a real model would be to replace `readText` (reading a confirmation) and `replyFor` (the sample replies). The order of checks, the rules on posting and the screens could stay as they are.

## Known gaps

1. **Coverage.** Only new security purchases and sales fill themselves in. New portfolio and the other transaction types do not.
2. **No automated tests** cover this logic.

## Where to look

| To change | File |
| --- | --- |
| What gets flagged, the limits and the wording | `findings.ts` |
| How text is read and fields are filled | `draft.ts` |
| The order of next steps | `predict.ts` |
| What is remembered, and when answers arrive | `KeelAssist.tsx`, `memory.ts` |
| What Keel lets an assistant do | `../../keel/assist.ts` |
| Leaving rows out when posting several | `post` in `../../keel/Shell.tsx` |
