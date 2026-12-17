# Keel — UI framework

The rules every Keel screen follows, whatever it is for. A new screen is designed by answering the
questions here in order; it should need no new layout, no new component and no new decision about
where things go.

| Document | Answers |
| --- | --- |
| `FRAMEWORK.md` (this file) | How is a screen put together, and how does it behave? |
| `DESIGN-SYSTEM.md` | What does it look like, and which components exist? (tokens, component list) |
| `SCREENS.md` | Which screens are there? (inventory and status) |

Written 11 December 2026 from the code as it stands. Where the code does not yet follow a rule, the
rule is still stated and the gap is listed under [Where the code departs](#where-the-code-departs).

## The model in one page

1. **The frame is fixed.** Ribbon, sidebar, tab strip, work panel, status bar. A screen only ever
   fills the work panel, or a side panel beside it.
2. **A screen is one of seven types.** List, record, read-out, report, start, side panel, picker.
   The type decides its anatomy.
3. **A screen opens in one of four ways.** Tab, side panel, dialog, in place. What the user is doing
   decides which.
4. **Every command has one home.** Ribbon, screen header, table toolbar, row menu, selection bar or
   footer. What the command acts on decides which.
5. **Every screen defines the same set of states.** Empty, loading, error, read, edit, changed,
   invalid, disabled, selected, limited, missing.
6. **Every message has one channel.** Next to the field, message bar, toast, status bar or dialog.
   What the message is about decides which.

## 1. The frame

| Region | Holds | Never holds |
| --- | --- | --- |
| **Ribbon** | Commands that act on records, in tabs and groups. A contextual tab for the focused screen | Commands that only change how a table is shown; fields |
| **Sidebar** | Where to go: Favourites, My grids (with saved screen layouts as folders), Shared, System, the open list (vertical tabs), the close meter, theme | Commands on a record |
| **Tab strip** | What is open | Anything that is not an open screen |
| **Work panel** | One screen, or a screen layout of panes each holding one screen | Navigation |
| **Side panel** | One thing consulted or picked while the screen beside it stays put | A place to do long work; a second side panel |
| **Status bar** | Facts about the focused screen and the session: counts, a standing warning, time, ledger | Actions; anything that needs an answer |

A screen must work in all of these containers without changes: a full tab, a pane in a layout, a
split, and (for records) the side panel. That is why layout responds to the screen's own width
(section 10) and why a screen hides its own title when its container already shows it.

## 2. Screen types

Pick the type by what the user came to do. If two fit, the screen is two screens.

| The user wants to… | Type | Example today |
| --- | --- | --- |
| Find rows and act on one or many | **List** | Transactions grid |
| Read or change one thing | **Record** | Transaction, security master, portfolio |
| Read computed figures about one thing | **Read-out** | Detail Analysis |
| Set parameters, run, read a table | **Report** | Transaction History |
| See where things stand and choose what to do | **Start** | Today |
| Check or add something without leaving | **Side panel** | Security preview, notes |
| Choose one item to open or to fill a field | **Picker** | Lookup panel, Quick find |

### List

```
Header        eyebrow · title (display, 26px) · summary figures · the one primary action
Message bar   optional: a standing condition of the list (row limit)
Toolbar       status filter · advanced filter chip · search · Reset, Save ▾ · refresh, export, print · filters, advanced filter, columns
Table         pinned selection and ID columns on the left, row actions on the right
Selection bar floats over the table while rows are ticked: count, value, actions, Esc
```

- One table per list screen, on the shared defaults (`mrtDefaults`).
- A row click previews; a double-click or the ID opens. Nothing else opens a record from a row.
- A right-click and the row's "…" button open the same menu.
- Sorting, filtering and columns are the table's business and live in its toolbar. Together they
  are the *grid*, and the grid is what the user saves (see "What a user saves" below).
- The header eyebrow names where the grid lives in the sidebar ("My grids · Daily close"), so the
  screen and the sidebar read as one.
- Columns and the advanced filter open as side panels beside the table and change nothing until
  Apply. An applied advanced filter shows as a chip after the status filter, and the status
  counts count only the rows it leaves.
- The row count is in the status bar, not the table.

### What a user saves

Three levels, each holding the one below it. Each has one name and one icon, used the same way in
the toolbar, the side panels, the sidebar and the Screen layout button.

| Level | Icon | Holds | Saved from | Found in |
| --- | --- | --- | --- | --- |
| **Column layout** | columns | Which columns show, their order and widths | Save ▾ → Save column layout…, or the Columns panel | The Columns panel's Column layout picker. Works on any grid |
| **Grid** | table | The rows it is drawn from, its column layout, sort, column filters, search, advanced filter and status filter | Save (changes to this grid), or Save ▾ → Save as new grid in My grids… | **My grids**, in the folder chosen when saving |
| **Screen layout** | the pane arrangement | The panes, their sizes, and the grid or screen in each | The Screen layout button in the tab strip | The Screen layout button. One the user saves is also a **folder in My grids** |

- **A grid opens as saved.** Opening it from My grids, or as a pane of a screen layout, gives the
  same columns, sort and filters. A screen layout stores grid names, never copies of them, so
  saving a grid changes every screen layout that holds it.
- **Changed is marked.** From the first change to the grid, the header shows "Not saved", Reset
  appears and Save is enabled. Reset goes back to the grid as saved, not to Keel's defaults. With
  nothing changed, Save is disabled and its menu still offers both "Save as…" commands.
- **Save as new grid** names the grid, picks its folder in My grids and lists what it keeps (only
  what is set, columns always), each with a tick. A name already in My grids replaces that grid
  and the button says "Replace". The tab then shows the new grid.
- **Shared and system grids are read-only.** Save is disabled with a tooltip; Save as new grid
  makes the user's own copy.
- **A saved screen layout is a folder in My grids**, after the grid folders, marked with its pane
  icon. Its name opens the layout; opened as a folder it lists the grid in each pane, by its name
  in My grids, with an icon marking which pane it fills. The screen layouts Keel ships with are in
  the Screen layout button only.
- **While a screen layout is on screen,** each grid in it shows that pane icon in My grids in place
  of its table icon, so the sidebar shows where each grid is.
- **Deleting** a saved grid or screen layout from the sidebar happens at once, with Undo in the toast.
  Deleting a column layout, or a screen layout from the Screen layout button, has no Undo yet.
- Saved grids, column layouts and screen layouts are kept in the browser (`gridStore.ts`).

### Record

```
Header        kind › title · description · facts · status tag        actions (Modify, primary…)
Message bar   optional: a condition of the whole record
Section list  208px, left │ Panels: titled, collapsible, each a form grid or a sub-grid
Footer bar    only while editing: what is missing            Cancel · Save
```

Built only from `record.tsx`, `form.tsx` and `SubGrid.tsx`, with `useEdit` for its edit state.

- **Sections** split a record by subject. Changing section swaps the panels in place and keeps what
  was typed in the others. A section can be required (asterisk), carry a count of problems, show
  whether it holds data, be a child of another, or be locked with the reason as its tooltip.
- **Panels** group fields that are read together. A panel has a title, so it can collapse. Two short
  panels may sit side by side (`PanelRow`).
- **Fields** are label above value, three columns where there is room and two where there is not.
- **A list inside a record** is a sub-grid in its own panel: fixed rows (`SubGrid`) or rows the user
  adds (`EditableGrid`). It shows its columns when empty.
- **Reads as text, edits as inputs.** A record opens in read mode: plain values, "—" for empty.
  Modify turns every editable field into a control at once. A new record opens in edit mode.
- **Save and Cancel are in the footer**, never the header. The header holds what you can do *to* the
  record (Modify, Post, Print); the footer holds how you leave edit mode.

### Read-out

```
Header        kind › identifier · description                       last run / as of
Title block   eyebrow · name (display) · one line of identifying facts
Message bar   optional: a data problem with the figures below, and what to do about it
Figure tiles  the handful of numbers the screen exists for
Tables        the breakdown behind the tiles          │ Rail: settings and related screens
```

- Nothing here is edited in place. Settings sit in the rail as a properties list and change the
  run, not the record.
- A figure that is wrong or missing is flagged on its tile and explained in the message bar, with
  one button for what to do about it.

### Report

```
Header        kind › identifier · description
Parameter bar range · filter chips · more filters                    the one primary action: Run
Table         result of the last run
```

- Parameters are one row above the result. Changing a parameter does not change the table; Run does.
- The result is a table on the shared defaults. It is read-only.

### Start

```
Headline      eyebrow · one sentence stating where things stand (display) · the one primary action
Tiles         three or four figures
Lists         what is waiting · where to go
```

- Says the state in words first and figures second. Every figure and row is a way into a screen.
- No tables and no forms. If it needs either, it is a list or a record.

### Side panel

```
Header        title · controls (switch, keep open) · close
Body          a record, a thread or a table, in read mode
Footer        optional: a composer, or the panel's own actions
```

Built on `SideFrame`.

- Belongs to the screen it opened from and closes when that screen loses focus. One at a time.
- Docks beside the screen where there is room and floats over it where there is not.
- Esc closes it. If it shows items from a list, J and K step through them.
- Anything shown in a side panel can be kept open as a tab. The panel is for looking; the tab is for
  working.

### Picker

```
Header        what is being chosen · close
Search row    what to search by · the query
Results       table or list; first match highlighted
Footer        Cancel · OK        (a picker that opens something needs no footer: choosing is the action)
```

- **Filling a field:** the lookup panel, a side panel that dims the form until it is answered.
- **Going somewhere:** Quick find, a dialog. It can be opened scoped to one kind of thing.
- Arrow keys move, Enter chooses, Esc cancels, a double-click chooses. OK is disabled until
  something is picked. No match shows "Nothing matches “query”."
- A picker never opens as a tab.

## 3. How a screen opens

| What the user is doing | Opens as | Closes by |
| --- | --- | --- |
| Working in something: a list, a record, a read-out, a report | **Tab** | Closing the tab |
| Looking at something from a list row | **Side panel** preview; "Keep open" makes it a tab | Esc, or leaving the list |
| Adding to or consulting something without leaving (notes) | **Side panel** | Esc |
| Shaping a table: columns, advanced filter | **Side panel** beside the table; it shares the side with notes | Apply, Cancel, Esc |
| Saving a grid to My grids | **Popover** from the Save button | Save, Cancel, Esc |
| Filling a field from a list of records | **Side panel**, modal to the form | OK, Cancel, Esc |
| Going to a known thing by name | **Dialog** (Quick find) | Choosing, Esc |
| Confirming something that cannot be undone | **Dialog** | Its two buttons |
| Moving between parts of one thing (sections, screens of a security) | **In place** | — |

There are no drawers, no full-page takeovers, no tab that holds a single field, and no dialog that
holds a form. A short form that names something being saved (a grid, a screen layout) hangs from
the button that saves it.

**Tab identity.** A tab is named after the thing, not the screen ("NGT-2027", "Transaction 99323"),
with an icon for the kind of screen. Opening something already open goes to its tab. Screens that
belong to one thing share its tab and switch in place.

## 4. Where a command goes

Decide by what the command acts on.

| The command acts on… | Home | Examples |
| --- | --- | --- |
| Records, from anywhere | **Ribbon**, global tab | New portfolio, View portfolio |
| The focused screen's record or selection | **Ribbon**, contextual tab | Post, Reverse, Notes |
| The record on this screen | **Screen header**, right | Modify, Post, Print |
| How this table is shown | **Table toolbar** | Search, filter, advanced filter, columns, Save ▾, Reset, export, refresh |
| How the workspace is arranged | **Screen layout button**, tab strip | Presets, saved screen layouts, Save, keep panes in step |
| What is saved: grids and screen layouts | **Sidebar**, My grids | Open, delete (on hover, with Undo) |
| One row | **Row menu** ("…" and right-click) | View transaction, Review status |
| The ticked rows | **Selection bar** | Post, Reverse, Delete, Compare |
| The edit in progress | **Footer bar** | Save, Cancel |
| One panel's list | **Panel header**, right | Add, Delete |

Rules:

- **One primary (filled) button per screen.** It is the action the screen exists for. Everything
  else is secondary, ghost or an icon.
- **A command may appear in two homes, never with two meanings.** Post is on the ribbon, the
  selection bar and the row menu, and does the same thing in each.
- **Unavailable is disabled, not hidden**, so the command's place does not move. A command that will
  never apply to this kind of record is left out.
- **Related actions share a split button** (Post ▾), with the common one on the face.
- **Destructive commands** use the danger style and are never the primary.
- **Icon-only buttons** are for the table toolbar and panel chrome only, and always carry a tooltip.

## 5. States

Every screen states what it shows in each of these. "Design" means no screen has it yet.

| State | Rule | Today |
| --- | --- | --- |
| **Empty** | Say what would be here and how to add it. A table keeps its column headers and puts the sentence under them | Sub-grids, pickers, locked sections. Design: the main grid with no rows |
| **Loading** | Keep the frame and the screen's header; show the body as rows of grey bars at real row height. No spinner over the whole screen | Design: sample data is instant |
| **Failed to load** | An error message bar under the header with what failed and Retry. The body stays empty, not stale | Design |
| **Missing** | The thing the tab pointed to is gone: one sentence and a way back, in the body | Transaction record |
| **Read** | Values as text. Empty is "—". Nothing looks like an input | All records |
| **Edit** | Controls replace values; "Editing" tag in the header; footer bar appears | All records |
| **Changed** | "Not saved" tag in the header from the first change until Save. Leaving asks before discarding only if something was entered. A grid marks it the same way, with Reset beside Save, and never asks on leaving | Portfolio, grids |
| **Required** | Asterisk on the label, and on the section that holds it | Records |
| **Invalid** | Shown after the first Save attempt, not while typing: red border and a sentence under the field, a count on the section, the list of what is left in the footer | Portfolio, transaction |
| **Disabled** | 40% opacity. If it depends on another field, it enables as soon as that field allows. In read mode a field that does not apply shows "—" | Portfolio |
| **Locked** | A section or command that cannot be used yet is listed, disabled, and says why | Section list |
| **Selected** | Grey fill for the current row or section; pale teal for ticked rows; the selection bar shows the count | Lists |
| **Limited** | More matches than can be shown: warning message bar above the table, and the same warning in the status bar | All transactions |

## 6. Feedback

Decide by what the message is about and whether it needs an answer.

| The message is about… | Channel | Lasts |
| --- | --- | --- |
| One field | **Under the field** | Until fixed |
| The whole record or list, and it is a standing condition | **Message bar** under the header | Until dismissed or no longer true |
| Something the user just did | **Toast**, bottom right, with Undo where it can be undone | 5 seconds |
| A fact about the screen that is always worth knowing | **Status bar** | Always |
| A state of the record | **Tag** in the header (Editing, Not saved) or the status chip | While true |
| A choice that cannot be undone | **Dialog** | Until answered |

- One message bar at a time. If two apply, the one about what the user is doing now wins.
- Undo before confirm: if an action can be undone, do it and offer Undo; do not ask first.
- A toast never carries the only copy of something the user needs. It reports; it does not instruct.
- Tones: neutral for information, amber for a warning, rose for an error. Teal is never a message
  tone; it means posted or primary.

## 7. Showing data

| Kind | Rule |
| --- | --- |
| Amounts | Right-aligned, tabular, two decimals with the decimals stepped back (`Num`). Zero is muted. Negative is red |
| Units | Up to six decimals, no padding |
| Identifiers | Mono, 12px. Never truncated in a table; the column is sized for them |
| Dates | One format throughout a screen. Today: MM/DD/YYYY in tables and read mode |
| Empty | "—", in `neutral-400`. Never blank, "N/A" or 0 |
| Status | The status chip: icon and word, or the icon alone where the column is narrow |
| Names | Truncate with an ellipsis; the full value is the tooltip |
| Codes with a name | Code in mono, then the name in plain text |
| Counts | In the title of what they count ("Contacts 3"), muted |

A table column is one of: identifier (pinned left), text, figure (right-aligned), date, status, or
actions (pinned right). Column headers are sentence case and never wrap.

## 8. Keyboard

These hold on every screen. A screen adds keys only for what is particular to it.

| Key | Does |
| --- | --- |
| Tab | Moves between regions and controls. A row of like buttons (ribbon row, toolbar) is one stop |
| Arrow keys | Move inside a row of buttons, a menu, a list of results. Right opens a submenu, Left closes it |
| Enter | Activates; in a picker, chooses |
| Esc | Closes the topmost thing: menu, then picker, then side panel, then selection |
| Ctrl / Cmd K | Quick find |
| J / K | Next and previous item, where a side panel shows items from a list |
| Ctrl / Cmd Enter | Saves, in a composer |
| Alt 1–9, Alt T, Alt W | Tabs: go to, new, close |

Every control shows the 2px accent focus outline. Anything reachable by pointer is reachable by
keyboard, including the row menu.

## 9. Words

- Sentence case for everything: titles, buttons, menu items, column headers, field labels.
- A button says what it does with a verb ("Save portfolio", "Post"), not "OK" or "Submit". OK is
  only for a picker.
- A menu item whose menu replaces the open one ends with "…".
- An empty state says what is missing and what to do: "No alternate IDs. Choose Add to enter one." In read mode it only says what is missing
- An error says what is wrong in the field's own words: "Units is required".
- Numbers in sentences are counted for the reader: "2 required fields left: Units, Principal".
- One name per thing. A record is called the same in its tab, its header, the ribbon and the menu.
- Saved things are a **column layout**, a **grid** or a **screen layout**. Never "view", and never
  "layout" alone. The sidebar section is **My grids**.

## 10. Width

A screen lays itself out from the width it has been given, not the window's, because the same
screen runs in a tab, a pane, a split and the side panel.

| Element | Rule |
| --- | --- |
| Form grid | Three columns where its panel is 576px or wider; two below |
| Paired panels | Side by side where the form is 768px or wider; stacked below |
| Record header | Drops facts below a 1024px pane, then the record kind below 672px. Title, status and actions stay |
| Record form | Never wider than 980px; centred |
| Table toolbar | In a pane, keeps what shapes the list (filter, search, advanced filter, columns, Save) and drops refresh, export, print. The advanced filter chip shows a count of conditions in place of the query |
| Side panel | Docks where there is room; floats over the screen where there is not |
| Ribbon | Never scrolls sideways; what does not fit moves into the overflow menu |

Nothing on any screen scrolls sideways except a table's own columns.

## 11. Adding a screen

Answer these in order. If an answer is not in this document, the framework has a gap: add the rule
here first, then build.

1. **Type.** Which of the seven is it? (section 2)
2. **Opening.** Tab, side panel, dialog or in place, and what is the tab called? (section 3)
3. **Primary action.** What is the one filled button?
4. **Commands.** List them, and give each its home. Does the screen need a contextual ribbon tab?
   (section 4)
5. **Content.** For a record: sections, then panels, then fields and sub-grids. For a list: columns
   and their kinds. For a read-out: tiles, then tables.
6. **States.** Fill in the table in section 5 for this screen. Mark which the reference did not
   show and were designed.
7. **Messages.** Which standing conditions get a message bar; which actions get a toast, and which
   of those can be undone. (section 6)
8. **Narrow.** Check it at pane width (about 480px) and in the side panel.
9. **Build** from the shared files only: `record.tsx`, `form.tsx`, `SubGrid.tsx`, `ui.tsx`,
   `useEdit.ts`, `tableOptions.tsx`, `mrtDefaults`. A value that is not a token in `DESIGN-SYSTEM.md` is a
   one-off style.
10. **Record it** in `SCREENS.md`.

## Where the code departs

Eleven departures were found when this was written. Eight were fixed the same day; three remain.

| Rule | Departure | Why it remains |
| --- | --- | --- |
| Loading and failed-to-load | Not built anywhere | All data is in memory, so neither state can occur or be tried. Build them with the first screen that fetches |
| One date format | Tables and read mode show MM/DD/YYYY; date inputs follow the browser's locale | The inputs are the browser's own date control. One format needs Keel's own date field |
| Read-out, report and start use only shared layout | Detail Analysis, Transaction History and Today each lay out their own title block, parameter bar and lists | Each type has one screen, so there is nothing yet to share the layout with. Extract it when a second screen of the type is built |

Fixed on 11 December 2026:

| Rule | What changed |
| --- | --- |
| Read-out and report use the shared parts | Detail Analysis and Transaction History use `RecordHeader`, `Panel`, `FormGrid`, `Field`, `MessageBar`, `Tile`, `FilterChip` and the shared form controls |
| A dialog confirms what cannot be undone | `Dialog` and `ConfirmDialog` in `ui.tsx`; Quick find uses the frame; discarding is confirmed by `DiscardDialog` on all three records |
| Colour is from the tokens | Done and matched marks use the accent; positive units are plain |
| Toast, selection bar and figure tile are shared | `Toast`, `SelectionBar` and `Tile` in `ui.tsx` |
| Every list has an empty state | The main grid says nothing matches and offers to clear the search and filters |
| "Changed" is marked on every record | `useEdit` and `EditTag`: "Editing", then "Not saved" from the first change; Cancel asks only when something changed |
| Negative amounts are red | `Num` colours them, in every table |
| Empty states say what to do | The remaining one was reworded |
