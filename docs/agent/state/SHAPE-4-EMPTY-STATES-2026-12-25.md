SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 4 — empty states (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 4 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Every empty state. Done when the file lists each screen whose empty state does not say why it is empty and what to do next." Look, measure and write one page only: no app code, no new test, no gate, no prompt, no workflow file, no `AGENTS.md`, no Pedigree file.

**Base and build stamp:** clean `main` on `AskKim/A3-5` at **`c52d52e86`**, keeper build from `npm run build` at **`builtAt` `2026-12-25T21:22:27.170Z`**, entry **`assets/index-CKdDeYgl.js`**, `appVersion` `0.1.0-alpha.4`, `commit` `c52d52e8`, `dev: false`, served locally on port 3020 with Chromium at **390 × 844** and **1280 × 900**.

## PART 1 — FOR HUMANS

### Verdict

**29 empty states were checked at 390 × 844 and 1280 × 900 on build `assets/index-CKdDeYgl.js` (`builtAt` `2026-12-25T21:22:27.170Z`). 3 fail: they do not say why they are empty, or do not say what to do next, or both.**

**Status (2026-12-25):** the three failing empty states below were fixed in this follow-up copy-only commit; the table and notes below record what the walk found before the fix.

The worst one is the **Tasks print preview** with no tasks: it prints only **`No tasks to print.`** It gives no reason and no next step, while the Tasks screen itself says `No tasks yet — press Add Task above to add one.`

The three failing empty states, with the exact words on screen:

| Screen | Width | What is shown when empty | Missing reason | Missing next step |
| --- | --- | --- | --- | --- |
| Home — Week Ahead agenda, collapsed default view (empty workspace) | 390 × 844 and 1280 × 900 | `Week Ahead — Next 7 Days` and `Clear` (phone: `Week Ahead` and `Clear`) | Yes | Yes — expanding the card shows `No tasks or expected births scheduled within the next 7 days. Switch to Next 14 Days above, or add a task in Tasks.` |
| Tasks — Print task list preview (empty workspace, 0 tasks) | 390 × 844 and 1280 × 900 | Preview header `0 tasks`, body `No tasks to print.` | Yes | Yes |
| Tasks — Breeding Tick Sheet preview (empty workspace) | 390 × 844 and 1280 × 900 | Preview header `0 breedings`, body `No breedings in the last 35 days.` | No — the header says `Breedings, last 35 days` and the sentence names the 35-day window | Yes |

### What passed

These empty states were checked and say why they are empty and what to do next: Home start-your-herd card; Dashboard `Rabbit Hub is Ready`; Herd no animals, no archived animals, filtered-empty and search-empty (each has the matching sentence plus `Clear Search` or `Reset Herd Filters`); Animal profile Photos, Breeding and Weights & Care Journal; Bench no animals and filtered-empty; Breeding no herd, ledger empty, ledger filtered-empty; Tasks Open and Done; Pedigree no animals; Memo write view and formatted view; Import/Export Local Backups, Offloaded animals and exporter Subject Animal (`No animals yet — add one in Herd first` and `Add or select an animal first.`); Dashboard Tasks Open, Tasks Done and Upcoming Kindlings blocks; Settings Calendar export (`No open task has a date yet, so add a date to a task in Tasks, then come back to export the calendar.`).

No app code, test, gate, prompt, workflow, `AGENTS.md` or Pedigree file changed.

## PART 2 — FOR AI / DEVELOPERS

**Method.** Three fresh Chromium profiles were created against the served keeper build:

- **Sample herd:** Getting Started → Rabbit → `Explore with a sample herd` → `Finish setup` (`293` sample animals · `327` sample records across 1 species).
- **Empty workspace:** Getting Started → Rabbit → `Add your first animal` → `Finish setup` (`0 animals`).
- **One-animal workspace:** the empty workspace plus one rabbit saved through Herd → `Add Rabbit` (`1 animal`, no breedings, no tasks).

Every keeper-reachable route was opened at 390 × 844 and 1280 × 900: `/` (All Species), `/dashboard/`, `/herd/`, `/bench/`, `/breeding/`, `/tasks/`, `/pedigree/`, `/memo/`, `/import-export/`, `/settings/`. `/development/` is not a keeper route and returned the not-found page. Hidden modules in the keeper build (`growth`, `genetics`, `shows`, `e-legs`, `calendar`, `feed`, `economics`, `crm`, `reports`, `journal`, `judge`, `healthReference`, `cages`, `admin` and its tools) were not walked because a keeper cannot reach them.

**States checked (29).** Home: start-your-herd card; Week Ahead agenda (collapsed and expanded; flagged). Dashboard: `Rabbit Hub is Ready`; Tasks block Open empty; Tasks block Done empty; Upcoming Kindlings empty. Herd: no animals; `Archived (0)` with no archived animals; age filter `Kits (0)`; search `zzzz`. Animal profile: Photos (0); Breeding card (`No breeding event for Cinnamon Hollow Ember; 1 linked by parent fields.`); Weights & Care Journal (0 entries). Bench: no rabbits; `Juniors / Growouts Only` filter with none. Breeding: empty herd; empty ledger; ledger status `Missed or slipped` and ledger search `zzzz` (same filtered-empty state). Tasks: Open empty; Done empty; Print task list preview (flagged); Breeding Tick Sheet preview (flagged). Pedigree: no rabbits. Memo: Write empty; Formatted View empty. Import/Export: Local Backups empty; Offloaded animals modal empty; exporter Subject Animal empty. Settings: Calendar export with no dated open tasks.

**Failing states and source locations.**

- **Home Week Ahead collapsed empty.** `src/components/home/HomeWeekAheadAgenda.tsx` renders `Clear` in the header when `agenda.items.length === 0`; the `No tasks or expected births...` guidance renders only inside `agendaOpen`. Default state shows neither reason nor next step until the keeper taps the card.
- **Tasks print preview empty.** `src/domain/taskListPrint.ts` emits the empty row `No tasks to print.` for a workspace with no tasks; no reason or next-step sentence is included. On screen, Tasks uses `No tasks yet — press Add Task above to add one.`
- **Breeding Tick Sheet preview empty.** The tick sheet HTML prints the heading `Breedings, last 35 days` and the empty row `No breedings in the last 35 days.`; it names the window (reason) but gives no next step such as switching to 60 days or logging a breeding.

**Not counted as separate empty states.** Pedigree and birth/breeding certificate previews render `—` and `Unknown` placeholders for missing fields rather than an empty-state message, and the pedigree screen's card legend already explains the gray dashed `Unknown ancestor` card. Missing-parent messages in the animal editor (`PedigreeLinkParentDialog`) were read in source and already say why and what to do next, but were not opened in the browser walk and are not counted in the 29.

**Build stamp for every number above:** `AskKim/A3-5` `c52d52e86`, keeper build `assets/index-CKdDeYgl.js`, `builtAt` `2026-12-25T21:22:27.170Z`, `appVersion` `0.1.0-alpha.4`, `dev: false`.
