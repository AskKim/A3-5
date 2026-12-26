SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk — Home and litters list state (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** Keeper walk of the Home screen and the litters list on `AskKim/A3-5`, at 390 × 844 (touch on) and 1280 × 800, front and back, on a fresh keeper build. Fix only cheap copy, reachability and silent-failure rows, each with a red-first test where honest; leave design and behaviour calls open.

**Base and walk build:** clean `origin/main` at **`0f5f85fbe`**, with `git submodule update --init packages/engine` and `npm ci`; keeper build from `npm run build` at **`builtAt` `2026-12-26T09:32:57.685Z`**, entry **`assets/index-DHiylm5y.js`**, `appVersion` `0.1.0-alpha.4`, `dev: false`, served from a copy of `dist/` on port 3000, measured in headless Chromium 159 with Playwright.

## PART 1 — FOR HUMANS

**Count line: 14 findings — 7 fixed, 7 open. 0 silent failures.**

`audit:docs -- --check` was run as a manual check (not in the gates); it is clean for the two pages written here and still exits 1 on two pre-existing findings pages missing PART 1.

The findings page is [`docs/agent/findings/KEEPER_WALK_HOME_AND_LITTERS_2026-12-26.md`](../findings/KEEPER_WALK_HOME_AND_LITTERS_2026-12-26.md); the screenshots are in [`docs/agent/state/keeper-walk-home-litters-2026-12-26/`](./keeper-walk-home-litters-2026-12-26/).

### Fixed rows (each committed alone after a red-first test where honest)

| Row | What changed | Commit |
| --- | --- | --- |
| 1 | Home empty sample card: "removable in one click" → "removable at any time". | `9939ca3da` |
| 2 | Home species sort hint: drag words hidden below `sm`, matching the drag grip. | `a13fe2730` |
| 3 | Hub module sort hint: drag words hidden below `sm`. | `fcc7325a0` |
| 4 | Home Week Ahead collapsed empty summary follows the chosen horizon (7 vs 14 days). | `a4755cd73` |
| 5 | Hub pairing row: "5 live Kits" → "5 live kits". | `d9df455dd` |
| 6 | Litters born-litter sample note names `Record births / counts` and `Add these kits to the herd`. | `b7613d325` |
| 7 | Breeding Certificate note placeholder shortened to "Optional note for recipient" so it fits at 390 (browser proof only). | `c2ec2566c` |

### Open rows (design or behaviour calls)

1. **Row 8 — sample memo stays after sample removal.** Removing sample data leaves "Memo Pad — Sample Rabbit notes."; decide whether sample removal owns sample memos.
2. **Row 9 — controls under 44 px high at 1280.** Home alert-card buttons are 28–32 px high, the expanded Week Ahead complete button is 24 × 24, and the kindling dialog buttons and certificate note input are 30–40 px high. They meet the 24 px desktop floor; raising them changes the desktop target policy and layouts.
3. **Row 10 — two Week Ahead doors both read "Open Rabbit".** The birth item opens the Breeding Record and the task item opens the Hub; naming destinations is a copy/design call.
4. **Row 11 — Breeding Calendar at 390 shows SUN–TUE only.** The 760 px month grid sits in `overflow-x-auto` with no scroll cue; the other days are reachable by sideways scroll. Calendar layout is a design call.
5. **Row 12 — ledger row 3 sits below the internal `max-h-[70vh]` scroll window at 390** while the footer says "Showing 1–3 of 3 breeding records"; reachable by scrolling inside the ledger.
6. **Row 13 — sticky `Log Rabbit Breeding` bar overlays form fields while scrolling** at 390 and 1280; deliberate sticky submit, placement is a design call.
7. **Row 14 — "Record births / counts" vs "Update Kindling"/"Kindling".** Known terminology call (`SHAPE-23-TERMS-2026-12-25.md`).

### What passed

- Every door to the litters list worked: Home nav, summary `Gestations`, card `View Breeding Record`, Week Ahead birth item, hub `Open Breeding Record`, and Herd → female profile → `Start a breeding` (dam preselected).
- No silent failures on Home or the litters list: alert actions, memo open/close, banner dismiss, sample load chooser, sample removal menu → confirm → removal, ledger search/filter/reset, kindling save validation, delete confirmation and status line, certificate preview, and CSV section expansion all gave feedback.
- No page-level horizontal overflow, clipped lines or off-edge controls at either width except the calendar grid and ledger scroll window. At 390 touch, controls meet 44–48 px except native checkboxes inside labels at least 44 px high.

### Checks and landing

- `npx tsc --noEmit` — PASS.
- `npm run build` — PASS.
- `npm run verify:gates` — PASS.
- `npm run audit:docs -- --check` (manual check) — index gaps, stale README citations and both halves for this page and the findings page are clean; the command still exits 1 for two pre-existing findings pages missing PART 1 (`DEAD_STYLE_SWEEP_2026-12-26.md`, `UNUSED_IMPORTS_LEAN_OUT_2026-12-26.md`), which this walk did not touch.
- Landing: queued through the Merge Train on green `origin/main`; the docs commit carries this page, the findings page, the README rows, the LIVE_DOCS lines and the bo wire entry.

## PART 2 — FOR AI / DEVELOPERS

- **Walk method:** headless Chromium 159 (Playwright 1.65.1) against a local `vite preview` of `dist/` on port 3000, 390 × 844 with `hasTouch: true, isMobile: true` and 1280 × 800. Getting Started finished empty first, then with `getting-started-mode=sample`.
- **Fix commits (code):** `9939ca3da` (row 1), `a13fe2730` (row 2), `fcc7325a0` (row 3), `a4755cd73` (row 4), `d9df455dd` (row 5), `b7613d325` (row 6), `c2ec2566c` (row 7). Red-first tests were run before each code fix and passed after; row 7 has browser measurement proof only (396 px old placeholder in a 231 px input at 390; 201 px new placeholder in the same field; 153 px in 865 px at 1280).
- **After-fix browser checks:** empty Home at 390/1280 shows "removable at any time" and the arrow-only sort hint at 390; Next 14 Days collapsed shows "Nothing in the next 14 days. Add a task in Tasks to see it here."; hub shows "5 live kits" and the arrow-only sort hint at 390; ledger note names `Record births / counts`; certificate note input fits at both widths; 0 page errors.
- **Screenshots:** 47 PNGs under `docs/agent/state/keeper-walk-home-litters-2026-12-26/` (before states, after states and open-row evidence).
- **Scope kept:** no dependency, `prompts/master_system_prompt.md`, scorecard, deploy file, budget or keep-off change; `packages/engine` untouched beyond submodule init.
