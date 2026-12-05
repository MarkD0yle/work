# Ballast — collateral desk

A working prototype of one job: margin calls arrive, the analyst agrees or
disputes each one, and sends the cheapest eligible collateral before its
cut-off. Open it from the gallery under **Trading & Liquidity → Ballast**.

All data is mock and every name is fictional. Amounts are USD equivalent.

## Why this product

The gallery already had six collateral screens: a margin call wizard, a
substitution wizard, a cheapest-to-deliver optimiser, CCP margin lanes, repo
and a liquidity ladder. Each had its own data and its own counterparties, and
none of them connected. Ballast joins them into one path on one dataset.

## Demo script (about 3 minutes)

The clock starts at 11:20 London. Use **+15 min** in the top bar to move it,
and **Reset demo** to start again. State survives a reload.

1. **Today.** The headline says how many calls need you. The amber banner says
   Goldwave is due in 40 minutes. Click **Open call**.
2. **Agree.** The difference (120k) is inside tolerance, so the panel
   recommends agreeing in full. Click **Agree in full**.
3. **Allocate.** The optimiser proposes UST 34: the cheapest asset per dollar
   of credit after its haircut. The footer shows the saving against cash.
   Try **Remove** or **Cash only** to see the proposal reflow. **Instruct**.
4. **Dispute.** Open MC-1043 (Banque Lemaire). It is 2.3m outside tolerance,
   so the panel opens on the dispute path: agree our 8.9m, dispute the rest
   with a reason, then allocate the 8.9m.
5. **Substitute.** On MC-1041, click **Substitute** next to UST 34. Candidates
   that can't cover the credit are shown but disabled, with the reason.
6. **Pressure.** Click **+15 min** three times. MC-1041 shows as missed if you
   skipped it, and the banner turns red.
7. **Audit.** **Activity** lists every action as it happened. Each entry links
   back to its call.

Other paths: CCP calls (MC-1042, MC-1046) can only be agreed. MC-1038 has a
3-day-old dispute; **Accept their figure** raises the agreed amount and sends
the call back for a top-up. MC-1044 is a call we made; **Confirm receipt**
closes it. ⌘K / Ctrl+K opens any call or screen.

## Decisions

- **A dispute is not a status.** In practice you move the undisputed amount
  today and argue about the rest. So a call carries a status (new → agreed →
  instructed → settled) and, separately, an open dispute amount.
- **Rank collateral by cost per dollar of credit,** not by funding cost. A
  cheap bond with a big haircut can cost more than a dearer one with a small
  haircut. `effectiveBp = costBp / (1 − haircut)`.
- **The optimiser proposes, the analyst decides.** Every line shows why it was
  picked, any line can be struck out, and the saving against cash is always
  visible. Trust comes from being able to check the answer.
- **Calm by default.** Colour only marks a call near or past its cut-off, or a
  dispute three days old. A covered book is grey.
- **Today is a schedule, not a dashboard.** The analyst's day is a deadline
  queue, so the main view is calls in cut-off order with a "now" line.
- **The store writes the audit log.** Every reducer action appends its own
  activity entry, so the log can't drift from the data.
- **Built only from the shared pattern library** (`src/components/patterns`):
  PanelHost, ContextPanel, DataTable, MetricCard, Modal, CommandPalette,
  Timeline, Toast. No new primitives.

## Known limits

- The optimiser works one call at a time. Greedy is optimal for one call with
  linear costs, but across several calls a cheap asset can go to the wrong
  call. A real desk would solve all open calls together, with concentration
  limits.
- One currency (USD equivalent); no FX haircuts.
- No maker-checker. A real desk would need a second approver above a limit.
- Nothing has been tested with a real collateral analyst.

## Files

| File | Purpose |
| --- | --- |
| `types.ts` | Domain model |
| `data.ts` | Seed: agreements, inventory, calls, activity |
| `logic.ts` | Formatting, tolerance, urgency, the optimiser |
| `store.tsx`, `useStore.ts` | Reducer, actions, localStorage persistence |
| `nav.tsx` | In-product navigation context |
| `Shell.tsx` | Top bar, rail, command palette |
| `screens/` | Today, Calls (+ CallPanel, AllocateModal, SubstituteModal), Inventory, Activity |
