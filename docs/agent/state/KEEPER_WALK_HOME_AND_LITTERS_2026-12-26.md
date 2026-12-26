SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk — Home and litters list state (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** Retry keeper walk of Home and the litters list on `AskKim/A3-5`, at 390 × 844 (touch on) and 1280 × 800, front and back, on a fresh keeper build with an empty workspace, a small own herd (3 rabbits, 1 logged pairing) and the large sample herd. Fix only cheap copy, reachability and silent-failure rows, each with a red-first test where honest; leave design and behaviour calls open.

**Base and walk build:** fresh `origin/main` at **`7dd878249`**, with `git submodule update --init packages/engine` and `npm ci`; retry keeper build from `npm run build` at **`builtAt` `2026-12-26T11:43:44.976Z`**, entry **`assets/index-DKhZAw8i.js`**, `appVersion` `0.1.0-alpha.4`, `dev: false`, served from a copy of `dist/` on port 3000, measured in headless Chromium 159 with Playwright.

## PART 1 — FOR HUMANS

**Count line: 14 findings — 7 fixed, 7 open. 0 silent failures.**

The findings page is [`docs/agent/findings/KEEPER_WALK_HOME_AND_LITTERS_2026-12-26.md`](../findings/KEEPER_WALK_HOME_AND_LITTERS_2026-12-26.md); the screenshots are in [`docs/agent/state/keeper-walk-home-litters-2026-12-26/`](./keeper-walk-home-litters-2026-12-26/) (71 PNGs: 47 first-pass before/after images plus 24 `retry-*.png` retry views).

### Fixed rows (each committed alone after a red-first test where honest)

| Row | What changed | Commit |
| --- | --- | --- |
| 1 | Home empty sample card: "removable in one click" → "removable at any time". | `aecf12069` |
| 2 | Home species sort hint: drag words hidden below `sm`, matching the drag grip. | `54ddda121` |
| 3 | Hub module sort hint: drag words hidden below `sm`. | `4e78d0bbe` |
| 4 | Home Week Ahead collapsed empty summary follows the chosen horizon (7 vs 14 days). | `3592397dd` |
| 5 | Hub pairing row: "5 live Kits" → "5 live kits". | `6c2e10eef` |
| 6 | Litters born-litter sample note names `Record births / counts` and `Add these kits to the herd`. | `9952e6538` |
| 7 | Breeding Certificate note placeholder shortened to "Optional note for recipient" so it fits at 390 (browser proof only). | `f221f636b` |

The seven commits were written red-first on base `0f5f85fbe` in the first pass and replayed cleanly on fresh base `7dd878249` for this retry; the same tests pass on the retry tree.

### Open rows (design or behaviour calls)

1. **Row 8 — sample memo stays after sample removal.** Removing sample data leaves "Memo Pad — Sample Rabbit notes."; the confirmation says it removes sample records in Rabbit and the deletion writes "Deleted Rabbit testing data (293 sample animals, 327 total testing records)." Decide whether sample removal owns sample memos.
2. **Row 9 — controls under 44 px high at 1280.** Home alert-card buttons are 28–32 px high, the memo close is 28 × 28, Week Ahead export/Google buttons are 32 px and the task complete button is 24 × 24, kindling dialog controls are 40 px (checkbox 24 × 24), the certificate note input is 30 px high, and the Breeding Calendar prev/next and toggles are 32–36 px high. They meet the 24 px desktop floor; raising them changes the desktop target policy and layouts. At 390 touch they are 44–48 px except native checkboxes inside at-least-44 px labels; the small-herd backup card buttons are 44 px or taller at 1280.
3. **Row 10 — Week Ahead `Open Rabbit` doors.** Both doors on the retry sample Week Ahead (Pre-Kindling Health & Bedding Check and Expected Kindling Check & Kit Count) go to `/dashboard/`, not one to the Breeding Record as the first pass reported. The label does not say the destination; naming it is a copy/design call.
4. **Row 11 — Breeding Calendar at 390 shows SUN–TUE only.** The 760 px month grid sits in a 358 px `overflow-x-auto` wrapper with no scroll cue; the other days are reachable by sideways scroll. Calendar layout is a design call.
5. **Row 12 — ledger row 3 sits below the internal `max-h-[70vh]` scroll window at 390** (591 px client against 959 px scroll height, 2 of 3 rows visible) while the footer says "Showing 1–3 of 3 breeding records"; reachable by scrolling inside the ledger.
6. **Row 13 — sticky `Log Rabbit Breeding` bar overlays form fields while scrolling** at 390 and 1280 (56 px high); deliberate sticky submit, placement is a design call.
7. **Row 14 — "Record births / counts" vs "Update Kindling"/"Kindling".** Known terminology call (`SHAPE-23-TERMS-2026-12-25.md`).

### What passed

- Empty workspace: sample card copy fixed, empty Week Ahead collapsed 14-day copy fixed, empty litters form disabled with visible reason until both unlisted parents are typed, then logged "Logged Empty Doe × Empty Buck and scheduled 6 tasks.", added both animals to the herd marked Needs Attention, and opened kindling/certificate/delete-prompt/calendar/CSV.
- Small herd: Home showed `Gestations 1`, `Open Tasks 6` and the backup reminder; `Save a backup` wrote "Saved Backup Copy (3 animals, 0 photos …", `Remind me in 24 hours` hid the card and it stayed hidden after reload, `Open Backups` went to `/import-export/`. Week Ahead 7 days empty and Next 14 Days showed 1 upcoming Palpation Check. Litters logging of a second pairing wrote "Logged Retry Doe Two × Retry Buck and scheduled 6 tasks."; toggles, preview, filters, kindling dialog, certificate, delete `Keep`, calendar and CSV worked.
- Large sample: Home alert actions all gave status or navigation (`Clear Alert`, `Ignore Permanently`, memo close, tasks, links), `Complete task` updated counts, `Remove sample data` went menu → confirmation → cancel keeps data → confirm writes the deleted status. Litters list: `Include Archived (282)` toggles; all 3 rows open kindling and certificate; clearing a kindling date keeps the dialog open with "Pick the actual kindling date before saving."; certificate zoom, save HTML, share (says it saved instead), save PDF and print worked with no errors; delete prompt `Keep` kept 3 rows and `Yes, delete` removed one with "Breeding & linked tasks removed."; search/status filters and `Reset Ledger Filter` worked; calendar opened; CSV expanded and opened the file chooser. Hub showed "5 live kits", arrow-only sort hint at 390 and `Open Breeding Record` → `/breeding/`.
- Week Ahead `Export .ICS` and `Google Calendar` open the "Add 2 Tasks to Calendar" modal after lazy load; `Download Offline .ICS` downloaded the `.ics` file, `Sign in with Google` wrote "This build ships no Google OAuth Client ID.", and Cancel/Escape closes it.
- No silent failures on either screen in any scenario; 0 console/page errors; no page-level horizontal overflow, clipped lines or off-edge controls at either width except rows 11 and 12.

### Checks and landing

- `npx tsc --noEmit` — PASS.
- Focused tests for the seven fixes (`sampleDataNudges.render.test.tsx`, `sampleData.test.ts`, `speciesDashboardHub.render.test.tsx`, `homeSpeciesScreenFlows.render.test.tsx`) — PASS.
- `npm run build` — PASS.
- `npm run verify:gates` — PASS.
- `npm run audit:docs -- --check` (manual check) — exits 1 only for the two pre-existing findings pages missing PART 1 (`DEAD_STYLE_SWEEP_2026-12-26.md`, `UNUSED_IMPORTS_LEAN_OUT_2026-12-26.md`); index gaps, stale README citations and both halves of this page and the findings page are clean.
- `npm run verify:live-docs` (manual check) — exits 1 only for the two pre-existing unlisted pages (`DEAD_STYLE_SWEEP_2026-12-26.md`, `UNUSED_IMPORTS_LEAN_OUT_2026-12-26.md`); this page and the findings page are listed and clean.
- Landing: committed on the retry branch from `7dd878249` and queued through the Merge Train on green `origin/main`; the docs commit carries this page, the findings page, the README rows, the LIVE_DOCS lines and the bo wire entry; merge hash reported in the final reply.

## PART 2 — FOR AI / DEVELOPERS

- **Walk method:** headless Chromium 159 (Playwright 1.65.1) against a local `vite preview` of `dist/` on port 3000, 390 × 844 with `hasTouch: true, isMobile: true` and 1280 × 800. Empty workspace, small own herd (3 rabbits + 1 pairing through the form), and sample-mode Rabbit (293 active, 3 breeding records, 5 open tasks, 1 gestation, 282 archived).
- **Fix commits (code):** `aecf12069` (row 1), `54ddda121` (row 2), `4e78d0bbe` (row 3), `3592397dd` (row 4), `6c2e10eef` (row 5), `9952e6538` (row 6), `f221f636b` (row 7). Red-first tests were seen fail before each code fix in the first pass; the same tests pass after replay on the retry base.
- **After-fix browser checks:** empty Home at 390/1280 shows "removable at any time" and the arrow-only sort hint at 390; collapsed Next 14 Days reads "Nothing in the next 14 days. Add a task in Tasks to see it here."; hub shows "5 live kits" and the arrow-only sort hint at 390; sample ledger note names `Record births / counts` and `Add these kits to the herd`; certificate note input fits at both widths; 0 page errors.
- **Screenshots:** 71 PNGs under `docs/agent/state/keeper-walk-home-litters-2026-12-26/` (47 first-pass before/after and open-row images plus 24 `retry-*.png` retry views).
- **Scope kept:** no dependency, `prompts/master_system_prompt.md`, scorecard, deploy file, budget or keep-off change; `packages/engine` untouched beyond submodule init.
