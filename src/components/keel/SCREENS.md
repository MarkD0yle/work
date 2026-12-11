# Keel — screen inventory

What exists in the reference screenshots and in Keel today (Phase 1), and the order to build it in
(Phase 3, under [Build queue](#build-queue)). Tokens, components and the rules for how screens open
are in `DESIGN-SYSTEM.md` (Phase 2).

- **Reference:** `~/Desktop/screenshots/`, 100 screenshots of the legacy desktop app in four folders:
  `flow 1` (14), `view TA` (9), `view smf` (10), `ribbon` (12) and `ribbon/ribbon options` (55).
- **Existing Keel:** `src/components/keel/` (page `src/pages/keel.tsx`). See `README.md`.
- **Rule:** where a screenshot conflicts with Keel, the screenshot wins. Where it is new, add it.
  Agreed scope: the screenshot decides content, structure and behaviour; Keel's look is kept.
- **Naming:** the legacy product name, its database name and its sample data are not carried over.
  This file uses Keel's terms: *transaction* (legacy "TA"), *security master* (legacy "SMF"),
  *loan master* (legacy "LMF").

Status column: **Built** (in Keel and matches), **Differs** (in Keel, screenshot disagrees),
**Partial** (some of it is in Keel), **New** (not in Keel).

## Summary

| | Count |
| --- | --- |
| Screenshots reviewed | 100 |
| Distinct screens in the screenshots | 7 |
| Sections inside those screens (one form each) | 23 captured, 4 seen in the nav but not captured |
| Ribbon tabs | 12 global, 4 contextual |
| Ribbon dropdown menus | 55 screenshots, about 48 distinct menus |
| Keel screens with no reference screenshot | 6 |

Most of the 100 files are state variants: 67 are the ribbon with a different tab or menu open, and
23 are sections of three record screens that share one layout.

## A. Shell

Present in every screenshot. One build, used by every screen.

| # | Screen | Purpose | Key components | Source | Status |
| --- | --- | --- | --- | --- | --- |
| A1 | App shell | Frame for all work | Ribbon (tab row, command groups, contextual tab), grid sidebar, document tab strip with tab-list menu, status bar | all folders | Built |
| A2 | Home, empty | State before anything is open | Shell with an empty work area | `flow 1/1` | Differs: Keel opens on Today (F1) |
| A3 | Grid sidebar | Find and open a saved grid | Accordion of groups; three sources switched at the bottom (system grids, predefined grids, my grids); "Add group"; collapse | `flow 1/1`, `view TA/1` | Built (Keel: My views, Shared, System) |
| A4 | Status bar | Row count, warnings, clock, database, version | Text segments; warning with icon | `view TA/1` | Built 11 Dec 2026: replaces the row count in the table footer |
| A5 | Quick-access toolbar | Shortcuts above the ribbon | Six unlabelled icon buttons, three with menus | all folders | Not built: commands unknown (no labels or tooltips captured) |

## B. Ribbon

One component, many contents. The content is data, so each tab is a state variant of B1.

| # | Screen | Purpose | Key components | Source | Status |
| --- | --- | --- | --- | --- | --- |
| B1 | Ribbon | Commands, grouped by tab | Large buttons, small buttons in stacks of three, dropdowns, separators inside a group, disabled state | `ribbon/1–12` | Built (three density layouts) |
| B2 | Ribbon dropdown menu | Second-level commands | Flat list with icons; some items open a submenu; tooltip on hover | `ribbon/ribbon options/1–55`, `flow 1/2`, `flow 1/5`, `view TA/3` | Built 11 Dec 2026: menus filled from the appendix, one level of submenu |
| B3 | Contextual tab | Commands for the open screen | Extra tab at the end of the row, coloured by kind: green for a grid ("grid actions"), yellow for a record ("screen actions") | `view TA/1`, `view TA/4`, `view smf/3`, `flow 1/6` | Built for grid, security master, portfolio. New for transaction record |

### B1 states: global tabs

| Tab | Groups (in order) | Source | Status |
| --- | --- | --- | --- |
| Home | View / New; Position Analysis; Performance; Support; Tools | `ribbon/1` | Built |
| Securities | Security master; Issuer; Calculators; Projectors; Private Placements / Bank Loan; Reference Data; Customize; Redenomination | `ribbon/2` | Built |
| Mortgages | Loan master; Calculators; Projectors; Contacts; Correspondents; Collaterals; Commitments / Credit Shelf; Account Status; Customize; Loan Balance; Mortgage Income / Expense; Property Type; Price Index; Insurance | `ribbon/3` | Built 11 Dec 2026 |
| Market Data | Market Data; Prices; Rates; Ratings; Statistics; Corp / Global Actions; Reference Data; Setup; Price Points History; LEI; IMR Rates; Customize | `ribbon/4` | Built 11 Dec 2026 |
| Transactions | Transaction; Hedge Links; Variation Margin Processing; Managers and Brokers; Fees and Taxes; Reference Data; Customize | `ribbon/5` | Built 11 Dec 2026 |
| Accounting | Portfolios; Flexible Accounting; Mutual Funds; General Ledger; Journal Entries; Customize | `ribbon/6` | Built 11 Dec 2026 |
| Bank Cash | Cash Application; Bank Accounts; Manager Cash | `ribbon/7` | Built 11 Dec 2026 |
| Reports | Define; Reports Setup; Report; Links | `ribbon/8` | Built 11 Dec 2026 |
| Interface | Import; Interface Setup; Publish / Subscribe | `ribbon/9` | Built 11 Dec 2026 |
| Servicing | Billing (one command, disabled) | `ribbon/10` | Built 11 Dec 2026 |
| Administration | User Setup; System Administration; Setup; Settings; Audit; Workgroup; PDR Streaming | `ribbon/11` | Built 11 Dec 2026 |
| Preferences | Preferences | `ribbon/12` | Built 11 Dec 2026 |

The full command list per group, with button size and which have menus, is in the appendix.

### B3 states: contextual tabs

| Tab | Groups | Source | Status |
| --- | --- | --- | --- |
| Securities Transactions (grid) | Grid Display; Customize; Transaction; Position Analysis; Notes | `view TA/1` | Kept as in Keel (agreed): Grid Display and Customize stay in the table toolbar |
| Transaction record | Screen Display; Transaction; Options; Position Analysis; Market Data; Notes | `view TA/4` | Built 11 Dec 2026 |
| Security master record | Screen Display; Security master; Partnership; Equities; Market Data; Notes; Reference Data; Projectors | `view smf/3` | Built 11 Dec 2026: the groups follow the security's type |
| Portfolio record | Screen Display; Portfolios; Mutual Funds; LEI; Flexible Accounting | `flow 1/6` | Built |

## C. Grids

| # | Screen | Purpose | Key components | Source | Status |
| --- | --- | --- | --- | --- | --- |
| C1 | Securities transactions grid | List, filter and act on transactions | Table with row checkboxes, per-column filter, selected row, horizontal scroll; 14 columns visible (Txn #, Transaction type, Posted status, Portfolio, To portfolio, Sec ID, Sec ID type, Asset class, Issuer name, Trade date, Settlement date, Units, Settlement cash, Settlement FX rate); two ribbon selectors (view, portfolio set) | `view TA/1` | Built. Keel adds Notes and Principal columns, status pills, summary header |
| C1a | — message bar | Tell the user the row cap was hit | Yellow inline bar with icon and close; matching warning in the status bar ("1000 / 40234") | `view TA/1` | Built 11 Dec 2026 |
| C1b | — row context menu | Act on one row | 17 items in six groups: View transaction, Post, View block; Review status ▸; New transaction ▸; View security master, issuer, creditor, portfolio; Cross Reference, Transaction History, Income Transaction History, Consolidated Transaction History, Detail Analysis; Print, Export, Quick Search | `view smf/1`, `view smf/2` | Built 11 Dec 2026, plus Notes |

## D. Record screens

Three screens share one layout: a header band (what the record is, its identifiers, its actions), a
vertical section list (required sections marked, child sections indented, inapplicable sections
greyed), and a form made of collapsible panels with optional sub-headings and embedded sub-grids.
Each opens as a document tab with its own contextual ribbon tab. Each numbered row below is one
section of the screen, so a state variant of the layout.

### D1. Transaction record — Built 11 Dec 2026

Opened from the grid by View transaction (ribbon or row menu). Read-only until Modify.
Header: type and number; Security ID, type, currency; issuer and description; Modify, Post ▾,
Suspend, Print, Cancel.

| # | Section | Key components | Source |
| --- | --- | --- | --- |
| D1.1 | Trade Detail (required) | Two panels. Dates, portfolio lookup, broker, manager, program, source, custody bank and accounts; then units, price, principal, commission, fees, accrued income, cash, settlement cash, FX rate. Sub-grid: Basis FX Rates | `view TA/4` |
| D1.2 | Fee Detail (child of Trade Detail) | Total fees to cash. Sub-grid: Transaction Fees | `view TA/5` |
| D1.3 | Additional Information | Three panels, taller than the viewport. Broker Data, Unallocated Commissions, Trader Data, settlement fields. Sub-grids: Commission Allocation, Carry Value Override, Basis Data | `view TA/6` |
| D1.4 | Segments | Greyed in the nav | not captured |
| D1.5 | User Fields | One grid: Status, Required, Field name, Value | `view TA/7` |
| D1.6 | Country Specific | One panel, "Mexico": one dropdown | `view TA/8` |
| D1.7 | PCD Values | Sub-grid: impairment allowance values by basis | `view TA/9` |

### D2. Security master record — Built 11 Dec 2026

Opened from the grid row menu (View security master). Read-only until Modify.
Header: record kind and security type; Security ID, type, currency; issuer and description;
Modify, Print, Cancel. Captured for a common stock.

| # | Section | Key components | Source |
| --- | --- | --- | --- |
| D2.1 | Detail (required) | Four panels. Identifiers and issuer lookup; dividend, currencies, exchange, precision; Contractual Sale Restriction Data. Sub-grids: Indicated Annual Dividend History, Alternate Security IDs | `view smf/3` |
| D2.2 | Accounting | Two panels, taller than the viewport. General Ledger, Accounting Indicators (checkboxes), NAIC Data (28 fields in two columns). Sub-grid: Related Party Type by Portfolio | `view smf/4` |
| D2.3 | Credit Status (required, child of Accounting) | Creditor lookup, watch and problem lists, Credit Default. Sub-grid: Credit Enhancement Providers. Shows a yellow message bar | `view smf/5` |
| D2.4 | Credit Adjustment (child of Accounting) | Book value adjustment. Three sub-grids of per-basis checkboxes. Same message bar | `view smf/6` |
| D2.5 | Country Specific (child of Accounting) | Two panels: "Bermuda" (6 fields), "Mexico" (12 fields) | `view smf/7` |
| D2.6 | Operation Data | In the nav | not captured |
| D2.7 | Conversion Data | Sub-grid: Conversion; one checkbox | `view smf/8` |
| D2.8 | User Fields | Same grid as D1.5 | `view smf/9` |
| D2.9 | Fee Income / Expense | Sub-grid: Fee Income, empty, with Add | `view smf/10` |

Keel's Security master has 15 flat sections for a bond (Scheduled pay cash flow, Asset structure
type, Coupon detail, Payment, Call / put, Sinking fund and so on). The screenshot has 9 sections for
a common stock, three of them nested under Accounting. These are probably two security types of one
screen, so the section list must be data per type. Read mode stays plain text (agreed).

Built in group 4: the asset class picks the section list and the contextual tab's groups. A common
stock gets the nine sections above (eight drawn, Operation data a placeholder); every other asset
class keeps the bond's fifteen, of which only Detail and Payment are drawn, as before.

### D3. Portfolio record (new) — Built 11 Dec 2026

Opened from Home → Portfolios → New Portfolio. Edit mode from the start.
Header: Portfolio, Short name, Currency (blank until entered); Save, Cancel.

| # | Section | Key components | Source |
| --- | --- | --- | --- |
| D3.1 | Portfolio Detail (required) | Four panels; seven required fields. Sub-grid: Accounting Basis (reorderable rows). Default Methods, Trade Defaults | `flow 1/6` |
| D3.2 | Accounting | Moving Average Market, General Ledger Group, Repo Collateral. Matrix grid: hedge kind by setting | `flow 1/7` |
| D3.3 | Cash | Fields that stay disabled until a checkbox or dropdown is set; radio pair | `flow 1/8` |
| D3.4 | Pricing | Two checkboxes, bulk-set control. Grid: Price Settings, 22 rows with row checkboxes | `flow 1/9` |
| D3.5 | Segmentation | Two empty sub-grids with an entry row: Division Detail, Segment Detail | `flow 1/10` |
| D3.6 | Mutual Funds | Greyed in the nav | not captured |
| D3.7 | STIF Elections | One empty grid, scrolls sideways | `flow 1/11` |
| D3.8 | Status | Account fields, After Tax Rates. Sub-grid: contacts, with Add | `flow 1/12` |
| D3.9 | User Fields | Same grid as D1.5, empty | `flow 1/13` |
| D3.10 | Country Specific | One panel, "Mexico": dropdown and checkbox | `flow 1/14` |
| D3.11 | Investor | Greyed in the nav | not captured |

Keel has all eleven sections in the same order. Agreed: Save and Cancel stay pinned to the bottom
with the count of missing required fields. Empty sub-grids show their columns (group 1).

Built in group 5: Accounting basis rows reorder and Priority follows the order; Holiday schedule is
a lookup; Legal name is filled from the LEI; the hedge matrix always shows and takes input once the
hedge is on; Cash fields wait on "Cash application on" and on the manager cash election; Price
settings has row ticks and sets the ticked rows in bulk; Segmentation status is read-only; User
fields is a fixed grid; Mexico is always editable.

## E. Lookups and selectors

| # | Screen | Purpose | Key components | Source | Status |
| --- | --- | --- | --- | --- | --- |
| E1 | View Portfolio selector | Choose which portfolio to open | Document tab holding one small panel: code field with lookup button, read-only name, OK, Cancel | `flow 1/3` | Built 11 Dec 2026, as Quick find scoped to portfolios |
| E2 | Portfolio Selection lookup | Find a portfolio by code or name | Panel docked to the right of the work area, form behind it dimmed; "Find by" dropdown, search field; two-column table; OK (disabled until a row is picked), Cancel | `flow 1/4` | Built 11 Dec 2026, as a side panel modal to the record |

E2 is the only overlay in the set, and every lookup button in D1–D3 (portfolio, custody bank,
issuer, creditor, legal entity, holiday schedule) presumably opens the same pattern.

## F. In Keel, not in the screenshots

Kept as they are unless a later reference covers them.

| # | Screen | Purpose | File |
| --- | --- | --- | --- |
| F1 | Today | Start page: state of the close, what is waiting, recent items | `views/StartView.tsx` |
| F2 | Detail Analysis | Position figures for one security, settings rail | `views/DetailAnalysis.tsx` |
| F3 | Transaction History | Transactions for one security, running position | `views/TransactionHistory.tsx` |
| F4 | Notes panel | Notes on a transaction, beside the grid | `views/NotesPanel.tsx` |
| F5 | Quick find | Search securities, grids and screens | `QuickFind.tsx` |
| F6 | Compare | Two to four securities side by side | `Compare.tsx` |

Detail Analysis, Transaction History and Notes are ribbon commands in the screenshots, so the legacy
screens exist; they were not captured here. Keel's navigation alternatives (vertical tabs, spaces,
workbook, side panel, pane layouts) are ways of arranging screens, not screens.

## Shared patterns

| Pattern | Used by |
| --- | --- |
| Record layout: header band, section list, collapsible panels | D1, D2, D3 (23 sections) |
| Sub-grid inside a form, with a mini toolbar (reset, add, delete, two icon buttons) | 20 of the 23 sections |
| User Fields grid (Status, Required, Field name, Value) | D1.5, D2.8, D3.9: identical |
| Country Specific panel, titled by country | D1.6, D2.5, D3.10 |
| Lookup field: code, read-only name, lookup button | D1.1, D2.1, D2.3, D3.1, E1 |
| Yellow message bar with close | C1a, D2.3, D2.4 |
| View / New pair in a dropdown | 14 ribbon menus (portfolio, issuer, commitment, credit shelf, bank loan deal, collateral, custody accounts, report definition, templates, permission group and others) |
| Document tab with a contextual ribbon tab | C1, D1, D2, D3 |

## Near-duplicates

| Files | What they are |
| --- | --- |
| `view TA/1`, `view TA/2` | Identical grid; only the window focus differs |
| `view TA/1`, `view smf/1` | Same grid; the second has the row menu open |
| `view smf/1`, `view smf/2` | Same row menu, different item hovered |
| `flow 1/2`, `flow 1/5`, `ribbon options/41` | Same Portfolios menu |
| `flow 1/1`, `ribbon/1` | Same Home tab; the second is cropped to the ribbon |
| `ribbon options/1`, `/8` | Issuers menu, on Home and on Securities |
| `ribbon options/2`, `/6` | New security master menu, on Home and on Securities |
| `ribbon options/3`, `/39` | New transaction menu, on Home and on Transactions |
| `ribbon options/7`, `/18` | Issue Classifications menu, on Securities and on Mortgages |
| `ribbon options/12–13`, `/24–25` | Commitments and Credit Shelf menus, on Securities and on Mortgages |
| `ribbon options/46`, `/47` and `/49`, `/50` | Same menu, different submenu open |
| `ribbon/1–12` vs `ribbon options/*` | Same tab with and without a menu open |

## State variants

| State | Where it is shown | Not shown anywhere |
| --- | --- | --- |
| Empty | A2 (no tabs); empty sub-grids in D2.7, D2.9, D3.5, D3.7, D3.8, D3.9; E1 | An empty main grid |
| Selected | Grid row (C1); section in the nav; hovered menu item | Several rows ticked |
| Read-only | D1 and D2 throughout | — |
| Edit | D3 throughout | D1 or D2 after Modify |
| Disabled | Ribbon commands (Post, Delete, Block, mutual fund commands); nav sections (Segments, Mutual Funds, Investor); dependent fields in D3.3; OK in E2 | — |
| Required | Asterisk on fields and on nav sections | — |
| Warning | Row cap bar and status bar (C1a); credit message bar (D2.3, D2.4) | — |
| Loading | — | Not captured |
| Error, validation | — | Not captured: no save was attempted |
| Confirmation (post, delete, discard) | — | Not captured |

## Gaps and open questions

1. **Sections not captured:** D1.4 Segments, D2.6 Operation Data, D3.6 Mutual Funds, D3.11 Investor.
2. **Screens named but not captured:** View Issuer, View Creditor, Cross Reference, Income and
   Consolidated Transaction History, Security Returns Worksheet, new transaction entry, new security
   master, and every screen behind the ten non-Home ribbon tabs.
3. **Cut off in the capture:** columns past the right edge in C1, D1.2, D2.7, D3.7, D3.8 and E2;
   content below the fold in D1.3 and D2.2; eight field labels truncated in D2.1 and D2.2.
4. **Hidden by a tooltip:** one item each in the Fee Income, New Corporate Action and Cash Accounts
   submenus; three ribbon group labels (Bank Cash, Reports, Administration) are partly covered.
5. **Unlabelled icon buttons:** the quick-access toolbar, the two icons on every sub-grid toolbar,
   the button at the foot of the sidebar.
6. **Security master sections by type:** the screenshot (common stock) and Keel (bond) disagree.
   Treated here as two types of one screen. Group 4 builds both from one definition.
7. **Empty sub-grids:** an Add button (Keel) or the empty grid with its toolbar (screenshot). The
   queue assumes the empty grid, since the screenshot decides structure.
8. **Sample data to replace:** the screenshots carry the legacy product name in the title bar,
   sidebar, status bar and two Interface menus, plus real institution names and staff first names in
   group names. None of it is carried over.

## Build queue

Proposed order, most-reused patterns first. One group at a time; each ends with a review. Status is
**Queued** until a group is built, then **Built** with the date.

| # | Group | What is built | Inventory rows | Reused by | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Record foundations | Shared components only, no new screens: field, text / select / number / date / checkbox inputs, lookup field (display only), form grid, panel (collapsible), section list (with child and locked sections), record header, footer bar, sub-grid with its mini toolbar, matrix grid, message bar, icon button. The existing Security master and New portfolio screens are moved onto them, replacing their local copies | — | All 23 record sections; groups 3 to 6 | **Built** 11 Dec 2026, awaiting review |
| 2 | Ribbon content | Ribbon menu with one level of submenu; the ten tabs whose content differs, corrected from the appendix; about 48 menus filled; disabled commands. Commands with no screen keep the "not part of the prototype" message | B1, B2 | Every screen (67 screenshots) | **Built** 11 Dec 2026, awaiting review |
| 3 | Transaction record | New screen, six sections, its contextual ribbon tab, split button for Post. Opens from the grid (ribbon, row menu) as a tab; previews in the side panel | D1.1–D1.7, B3 | First full use of group 1 | **Built** 11 Dec 2026, awaiting review |
| 4 | Security master by type | Section list driven by security type; the common stock's nine sections added beside the bond's; child sections under Accounting; the credit message bar; contextual tab groups by type | D2.1–D2.9, B3 | Every security type added later | **Built** 11 Dec 2026, awaiting review |
| 5 | Portfolio record | Sections brought to the reference field by field: sub-grids (Accounting Basis, Price Settings, Division and Segment Detail, STIF, contacts), the hedge matrix, dependent fields in Cash | D3.1–D3.11 | — | **Built** 11 Dec 2026, awaiting review |
| 6 | Lookups | Side panel frame shared with the security preview and Notes; lookup panel (find by, search, table, OK / Cancel); wired to the six lookup fields; View Portfolio as Quick find scoped to portfolios | E1, E2 | Six fields across groups 3 to 5 | **Built** 11 Dec 2026, awaiting review |
| 7 | Grid and shell additions | Row menu extended to the 17 reference items; row cap message bar; status bar; quick-access toolbar if its commands are identified | C1a, C1b, A4, A5 | — | **Built** 11 Dec 2026, awaiting review (quick-access toolbar not built) |

Why this order:

- **Group 1 first** because one layout carries 23 of the 30 non-ribbon screenshots, and Keel has it
  twice as local copies. Building it on existing screens proves the components before anything new
  depends on them, and the review is a like-for-like comparison.
- **Group 2 second** because the ribbon is on every screen and is mostly data: wide coverage for
  little risk, and it makes the commands the later groups open from real.
- **Groups 3 to 5** go new screen first (transaction), then the one that changes shape (security
  master), then the one closest to done (portfolio).
- **Group 6 after the records** so the lookup panel is built once against all six fields that use it.
- **Group 7 last**: small additions with no dependants.

Not in the queue:

- Sections that were not captured (D1.4 Segments, D2.6 Operation Data, D3.6 Mutual Funds, D3.11
  Investor). They stay in the section list as locked or as placeholders until there is a reference.
- Screens named on the ribbon but not captured (see Gaps, item 2).
- From group 1: the matrix grid is a `SubGrid` with a label column, not its own component. The
  lookup field shows its button but opens nothing until group 6. The toast, selection bar, side
  panel frame, dialog and popover are still local; they move in the groups that use them (6 and 7).
- From group 2: separators inside a ribbon group are not drawn. Menu items have no hover tooltip.
  Menus whose items were not captured hold dummy entries: the templates under New security master
  and New loan master, External Applications, and the accounting bases under View Accounting
  Treatment. "PDR Streaming" is shown as "Data Streaming" in case the name is product branding.
  The contextual tabs keep their groups; the security master tab changes in group 4.
- From group 7: the row limit is simulated. Only the All transactions grid (System → Securities)
  reports a ledger of 40,234 rows, so that is where the message bar and the status bar warning show.
  The Review status submenu's three items are invented (not captured). The row menu keeps Keel's
  Notes item, which the reference does not have. The status bar's database and version segments
  became "Demo ledger" and "Keel prototype". The quick-access toolbar is not built.
- From group 6: lookup rows are dummy data, four to ten per lookup. Issuer and Creditor share one
  list. Choosing a portfolio in View Portfolio opens the portfolio record filled from the list (type,
  country, currency, short name); the other sections show the new-portfolio defaults. The reference
  never shows an existing portfolio, so that screen is the new-portfolio screen reused.
- From group 5: three rules are my reading of greyed fields, not captured behaviour: State opens for
  the United States, the termination fields open when Account status is Closed, and the redirect
  fields open when the election is Redirect manager cash (an option I added). Columns hidden behind
  scrollbars in STIF elections and contacts are not shown. Minor issue groups keep Keel's dummy
  names, without the reference's numeric codes. Current fiscal year end stays blank, where the
  reference defaults it to today. Mutual funds and Investor stay locked placeholders.
- From group 4: only two types exist, common stock and everything else. The reference's untitled
  panels have titles here, and labels the legacy screen truncated are written out in full; three of
  them are my reading of a cut-off label (Creditor relationship in substance, Foreign open-end
  registered fund, Foreign mutual fund (not registered)). Hidden rows and columns in the Credit
  adjustment and Conversion grids are not shown. Fields the reference greys out are disabled when
  editing. User field names are dummies. Equity Statistics answers "not part of the prototype".
- From group 3: the Post menu's items were not captured, so it holds Post and Post and close. Suspend,
  Print and the Notes and Summary ribbon commands answer "not part of the prototype". The reference's
  untitled panels have titles here (Dates and parties, Amounts, Settlement) so they can collapse. The
  lookup buttons open nothing until group 6. Edits are not kept: Save only checks Units and Principal.
  States designed without a reference: required-field errors, and a transaction that no longer exists.
- Loading, error, validation and confirmation states have no reference. Each group designs the ones
  its screens need from `DESIGN-SYSTEM.md`, and they are called out at that group's review.
- The six Keel screens with no reference (section F) are left as they are.

## Appendix: ribbon commands

**L** large button, **s** small button, **▾** has a menu, **|** separator inside the group,
*(off)* disabled.

| Tab | Group | Commands |
| --- | --- | --- |
| Home | View / New | Portfolios L▾, Issuers L▾, View security master s, New security master s▾, Security master templates s, View transaction s, New transaction s▾, New Report Definition L |
| | Position Analysis | Cross Reference L, Transaction History L▾, Detail Analysis L |
| | Performance | Security Returns Worksheet L |
| | Support | Support Center L |
| | Tools | External Applications L▾, Quick Find L |
| Securities | Security master | View security master s, New security master s▾, Security master templates s, Issue Classifications s▾, Sec ID Types s, Load Security s |
| | Issuer | Issuers L▾, Issuer Classifications L▾ |
| | Calculators | Calculators L▾ |
| | Projectors | Projectors L▾ |
| | Private Placements / Bank Loan | Commitments s▾, Credit Shelf s▾, Fee Income Setup s, Bank Loan Deal s▾ |
| | Reference Data | Inflation Index Methods s, Settlement Methods s, Exchanges s, Futures Symbols L |
| | Customize | User Fields Setup L▾ |
| | Redenomination | Redenomination L▾ |
| Mortgages | Loan master | View loan master s, New loan master s▾, Loan master templates s, Issue Classifications s▾, Loan ID Types s, Loan Status History s |
| | Calculators | Calculators L▾ |
| | Projectors | Projectors L▾ |
| | Contacts | Contact L▾, Data Setup L▾ |
| | Correspondents | Correspondents L |
| | Collaterals | Collaterals L▾, Loan / Collateral L |
| | Commitments / Credit Shelf | Commitments L▾, Credit Shelf L▾ |
| | Account Status | Account Status L |
| | Customize | User Fields Setup L▾ |
| | Loan Balance | Loan Balance L |
| | Mortgage Income / Expense | Mortgage Income s, Mortgage Expense s |
| | Property Type | Property Type L |
| | Price Index | Price Index L |
| | Insurance | Carrier s, Insurance Coverage s |
| Market Data | Market Data | Summary L |
| | Prices | Prices L▾, Quick Pricing L▾, Price Setup L▾, NAIC Data s, OSFI Data s, Alternate Ratings s, CM Ratings s, BSCR Ratings s |
| | Rates | FX Rates L▾, Base Rates s▾, Factors s, Nominal Values s, Yield Curves s▾, Discount Curves s▾ |
| | Ratings | Ratings L▾ |
| | Statistics | Issue Statistics s, Equity Statistics s |
| | Corp / Global Actions | Corp / Global Actions L▾ |
| | Reference Data | Countries s▾, Currencies s▾, Holidays s |
| | Setup | TBA Settlement Schedule L |
| | Price Points History | Modified FE/SVO Price Points L |
| | LEI | Legal Entity Identifier L |
| | IMR Rates | Tax Class s, Tax Rate s, Allocation Rates s |
| | Customize | User Fields Setup L▾ |
| Transactions | Transaction | View transaction L, New transaction L▾ |
| | Hedge Links | Link Setup L |
| | Variation Margin Processing | Futures Margin Processing L, Swaps Margin Processing L |
| | Managers and Brokers | Managers L, Brokers s, Soft Dollar Commitments s, Imputed Commission Rates s |
| | Fees and Taxes | Transaction Fees L, Withholding Taxes s▾, Sec Fee Rates s |
| | Reference Data | Trade Reason s, Investment Program s, Impairment Purpose s, NAIC Hedge Risk Types s, Fair Value Transaction Classifications s, IPT Classifications s |
| | Customize | User Fields Setup L |
| Accounting | Portfolios | Portfolios L▾, STIF Elections s, N-Basis Templates s, Journal Entry Settings s, Portfolio / Bank L \| Close / Reopen L \| Bank Account Close / Reopen L \| Edit Closed Period Record L, Bases Compare L |
| | Flexible Accounting | New Accounting Treatment L, View Accounting Treatment L▾ |
| | Mutual Funds | Pool L▾, Reinvestment s, Expense Budgeting s, Expense Cap s \| Shares L▾, NAV L▾ |
| | General Ledger | Chart of Accounts s, GL Groups s, GL Columns s, GL Mapping L |
| | Journal Entries | Manual Entries L, Unpost Journal Entries L |
| | Customize | User Fields Setup L |
| Bank Cash | Cash Application | Cash Application L, Offset Templates s, Parameter Setup s |
| | Bank Accounts | Bank Accounts L▾, Banks s, Bank Account Groups s, Bank Cash Flow s \| Portfolio / Bank L |
| | Manager Cash | STIF Election s, Credit Rates s, Purpose s |
| Reports | Define | Report Definition L▾ |
| | Reports Setup | Templates L▾ \| Printers L |
| | Report | Report Groups L |
| | Links | Report portal L *(off)* |
| Interface | Import | Import Browser L▾, Load External Data File L |
| | Interface Setup | Vendors s▾, Vendor Data Source s, Price Sources s▾, Communication Settings s, Interface Settings s |
| | Publish / Subscribe | Subscriptions L, Delivery Methods s, Undeliverable Events s |
| Servicing | Billing | Invoice L *(off)* |
| Administration | User Setup | Users L▾, Permission Groups L▾ |
| | System Administration | Portfolio Groups s, Generic Security Blotters s, View Logon Records L, Archive Management L |
| | Setup | External Applications L, Queues L, Address Book L |
| | Settings | System Settings L, Accounting Settings L |
| | Audit | Audit Settings L, Audit Tracking L |
| | Workgroup | Workgroups L |
| | PDR Streaming | PDR Streaming Settings L |
| Preferences | Preferences | User Defaults L, Change Password L, User Defined Blotters L |
| *Grid (contextual)* | Grid Display | Refresh s, Print s, Export s, view selector, portfolio-set selector |
| | Customize | Layout L, Search L▾, Private Searches L▾, Public Searches L▾, Save Grid Settings L▾ |
| | Transaction | View transaction L▾, Post s *(off)*, Reverse s, Delete s *(off)*, Pending Delete s *(off)*, Review Status s▾, Block transaction L *(off)*, Security master s▾, Issuer s▾, View Portfolio s |
| | Position Analysis | Cross Reference L, Transaction History L▾, Detail Analysis L |
| | Notes | Notes L |
| *Transaction record (contextual)* | Screen Display | Print, Expander ▾ |
| | Transaction | Security master, Portfolio |
| | Options | Underlyer security master *(off)*, Underlyer Issuer *(off)* |
| | Position Analysis | Transaction History ▾ |
| | Market Data | Summary |
| | Notes | Notes |
| *Security master record (contextual)* | Screen Display | Print, Expander ▾ |
| | Security master | Issuer ▾, View Creditor, Copy security master, Percent Ownership |
| | Partnership | Tax Credit Schedules *(off)* |
| | Equities | Equity Statistics |
| | Market Data | Summary |
| | Notes | Notes |
| | Reference Data | Futures Symbols *(off)* |
| | Projectors | Projectors ▾ *(off)* |
| *Portfolio record (contextual)* | Screen Display | Print, Expander ▾ |
| | Portfolios | Copy Portfolio, Portfolio / Bank *(off)*, Journal Entry Settings *(off)*, Bases Compare |
| | Mutual Funds | Pool, Reinvestment, Expense Budgeting, Expense Cap, Shares, NAV Initialization, Calculate NAV *(all off)* |
| | LEI | Legal Entity Identifier *(off)* |
| | Flexible Accounting | View Accounting Treatment |

### Menus

| Tab | Command | Items |
| --- | --- | --- |
| Home, Accounting | Portfolios | View Portfolio, New Portfolio |
| Home, Securities | Issuers | View Issuer, New Issuer |
| Home, Securities | New security master | Fixed Income ▸, Money Market ▸, Open Repo ▸, Term Repo ▸, Preferred Stock ▸, Common Stock ▸, Partnerships ▸, Options ▸, Futures ▸, TBA ▸, Swaps ▸, Swaptions ▸, Bank Loan Facility ▸, Securities Lending ▸, Mortgage Loan ▸ (submenus not captured; they list templates) |
| Home, Transactions | New transaction | Security, Swaps, FRA, Fee Income ▸ (Security, Commitment?, Credit Facility / Shelf Instrument), Manager Cash, Mortgage Loan, Shareholder, FX Forwards, Cash, Add Link |
| Home | Transaction History | Transaction History, Income Transaction History, Consolidated Transaction History |
| Home | External Applications | One user-defined group |
| Securities, Mortgages | Issue Classifications | Issue Classification, Issue Group |
| Securities | Issuer Classifications | Issuer Classification, Issuer Group |
| Securities | Calculators | Context Sensitive, MBS, Corporate Bond, Accrued Income |
| Securities | Projectors | Amortization, Swap Amortization, Cash Flow, Swap Cash Flow, Prepayment Assumptions, Regenerated Payments, LIHTC Tax Benefits, LIHTC Amortization |
| Securities, Mortgages | Commitments | View Commitment, New Commitment |
| Securities, Mortgages | Credit Shelf | View Credit Shelf, New Credit Shelf |
| Securities | Bank Loan Deal | View Bank Loan Deal, New Bank Loan Deal |
| Securities | User Fields Setup | Securities, Commitments, Promise, Bank Loan Deal, Issuer (each "… User Fields") |
| Securities | Redenomination | Custody Account Relationship, Redenomination Processing, Reverse Redenomination, Restore Legacy security master |
| Mortgages | New loan master | Mortgage Loan ▸ (a list of user-defined templates) |
| Mortgages | Calculators | Accrued Income |
| Mortgages | Projectors | Amortization, Cash Flow, Payoff Data |
| Mortgages | Contact | Contact, View Contact, Contact Group |
| Mortgages | Data Setup | Look Up Data Setup |
| Mortgages | Collaterals | Collaterals, View Collateral, New Collateral |
| Mortgages | User Fields Setup | Mortgage Loan, Collateral, Appraisals, Insurance, Taxes, Operating Statement, Contact, Commitments, Promise (each "… User Fields") |
| Market Data | Prices | Price History, Price Components, Book Value / Market Value History, Capital Statement History, Price Cash Flow Risk |
| Market Data | Quick Pricing | Quick Pricing, Yield Curve Pricing, Spread Pricing |
| Market Data | Price Setup | Price Structures, Price Types, Valuation Methods |
| Market Data | FX Rates | FX Rates, FX Period Setup |
| Market Data | Base Rates | Base Rate Names, Base Rates |
| Market Data | Yield Curves | Yield Curves, Yield Curve Rates |
| Market Data | Discount Curves | Discount Curves, Discount Curve Rates |
| Market Data | Ratings | Ratings History, Ratings Setup, Mod F Rating Agency Priority |
| Market Data | Corp / Global Actions | Corporate Actions Summary, New Corporate Action ▸ (Conversion, Spin Off, one hidden item, Tax Free Exchange, Return of Capital, Tax Free Dividend, Stock Split, Cash / Stock Dividend, Stock Rights, Stock Warrant), Global Action History, New Global Action |
| Market Data | Countries | Countries, ISO Countries |
| Market Data | Currencies | Currencies, ISO Currencies, Currency Valuation Methods, Currency Conversions |
| Market Data | User Fields Setup | Price User Fields |
| Transactions | Withholding Taxes | Based on Rules, Based on Country |
| Accounting | View Accounting Treatment | A list of the site's accounting bases (ten in the capture) |
| Accounting | Pool | Pool Portfolio Setup, Participant Portfolio Setup, Pool Reinvestment Structure |
| Accounting | Shares | Share Proof, Actual Settled Shares |
| Accounting | NAV | NAV Initialization, Calculate NAV |
| Bank Cash | Bank Accounts | Cash Accounts ▸ (View, New?), Custody Accounts ▸ (View, New) |
| Reports | Report Definition | View Report Definition, New Report Definition |
| Reports | Templates | Report Templates ▸ (View, New), Export Module Templates ▸ (View, New) |
| Interface | Import Browser | Cash Data Type, Other Data Types |
| Interface | Vendors | System Vendors, User Defined Vendors |
| Interface | Price Sources | System Price Sources, User Defined Price Sources |
| Administration | Users | Users, New User |
| Administration | Permission Groups | View Permission Group, New Permission Group, AD Group Mapping |
| *Grid (contextual)* | View transaction | View transaction, New transaction ▸ |
