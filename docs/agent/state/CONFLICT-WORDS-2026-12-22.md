SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — CONFLICT-WORDS-1: two-tab conflict words (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `CONFLICT-WORDS-1` from shape 32 (`AskKim/staging` `plans/workorder-conflict-words.yaml` at `343f713353`).
**Base:** fresh `AskKim/A3-5` `origin/main` `b06a01825`.
**Build walked:** local keeper build (`npm run build`, base `/`), entry `assets/index-BykK4JNB.js`, `builtAt` `2026-12-22T18:12:49.700Z`, `commit` `b06a0182`, `appVersion` `0.1.0-alpha.4`, `dev` `false`, PWA precache 125 entries / 4638.79 KiB. The walk ran on commit `b06a0182` before merge `57e2c0194`.
**Browser:** Playwright 1.65.2, headless Chromium 159, fresh context per width, served from `/tmp/serve` (copy of `dist/`) at `http://127.0.0.1:3006/`. At 390 × 844 (Android phone UA, touch on, mobile on, DPR 2) and 1280 × 900. Workspace started empty through Getting Started (`My Workspace`, Rabbit), then one animal with the long name `Very Long Maple Seed Name That Wraps On A Phone Screen` (`TT-1`) was added and opened in two real tabs at `/herd/`. 0 console errors and 0 page errors at both widths.

## PART 1 — FOR HUMANS

### Old and new lines

| Line | Old | New |
| --- | --- | --- |
| Reload line | `Reload to see the newer version, then make your change again. Your typed entries are kept.` | `Reload This Animal throws away what you typed and loads the saved copy.` |
| Overwrite line | (none of its own; the old sentence covered both buttons) | `Overwrite With My Edits saves what you typed. Your typed entries are kept.` |

Both live in `src/components/AnimalEditorModal.tsx`: `This animal changed in another tab.` is line 1906 (unchanged), the Reload line is line 1909, the Overwrite line is line 1912, `Changed here too: ...` is lines 1914-1920 (unchanged), and both buttons stay in the same order at lines 1924-1939 with the same labels, `Reload This Animal` then `Overwrite With My Edits`. The old sentence was at lines 1908-1910.

### What each button does to the typed entries

- **`Reload This Animal`** calls `applyLatestRemoteAnimalToForm(concurrentConflict.remoteAnimal!)` (`src/components/AnimalEditorModal.tsx:1927`). That function copies every field of the stored animal into the form and clears the conflict alert. Every typed entry in the open form, including the conflicting field, is thrown away and replaced by the saved copy.
- **`Overwrite With My Edits`** calls `executeSave(true)` (`src/components/AnimalEditorModal.tsx:1935`). That saves the current typed draft with the forced-overwrite flag, so the keeper's typed entries are kept and replace the stored copy.

The reload-only branch (`src/components/AnimalEditorModal.tsx:1864-1896`) shows `This animal changed in another tab. Reload it to see the saved copy.` from `src/domain/animalConflicts.ts:843` with only `Reload This Animal`; it makes no kept-words claim and did not change.

### What was seen in the app

At both widths, the long animal name was opened in two real tabs. Tab one saved `... One-A`; tab two typed `... Two-B` and pressed `Save Rabbit`. Tab two showed the conflict alert with the exact words:

- `This animal changed in another tab.`
- `Reload This Animal throws away what you typed and loads the saved copy.`
- `Overwrite With My Edits saves what you typed. Your typed entries are kept.`
- `Changed here too: Name.`
- Buttons `Reload This Animal` and `Overwrite With My Edits` in that order.

Pressing `Reload This Animal` closed the alert and put `... One-A` in the `Animal Name` field. Pressing `Overwrite With My Edits` after a second conflict closed the dialog and left the profile showing `... Two-D`, the name tab two typed.

At 390 wide, the conflict alert measured 322 px scroll width and 322 px client width, with height 266 px and client height 266 px; no element inside it had a scroll width or height larger than its client box. At 1280, the alert measured 716 px / 716 px wide and 167 px / 167 px tall; no element inside it was cut. The two copy lines and the long dialog title wrap cleanly.

### Screenshots (all under `CONFLICT-WORDS-2026-12-22/`)

| File | Width | Shows |
| --- | --- | --- |
| `conflict-390.webp` | 390 × 844 | Conflict alert with each button's own line, `Changed here too: Name.`, both buttons; long name in the dialog title |
| `after-reload-390.webp` | 390 × 844 | Form after `Reload This Animal`: alert gone, `Animal Name` holds the other tab's saved name |
| `after-overwrite-390.webp` | 390 × 844 | Profile after `Overwrite With My Edits`: tab two's typed name saved |
| `conflict-1280.webp` | 1280 × 900 | Same conflict alert at desktop width |
| `after-reload-1280.webp` | 1280 × 900 | Form after `Reload This Animal` at desktop width |
| `after-overwrite-1280.webp` | 1280 × 900 | Profile after `Overwrite With My Edits` at desktop width |

![390 × 844: conflict alert with a line for each button](CONFLICT-WORDS-2026-12-22/conflict-390.webp)

![1280 × 900: conflict alert with a line for each button](CONFLICT-WORDS-2026-12-22/conflict-1280.webp)

![390 × 844: after Reload This Animal, the field holds the saved copy](CONFLICT-WORDS-2026-12-22/after-reload-390.webp)

## PART 2 — FOR AI / DEVELOPERS

- **Copy only:** `src/components/AnimalEditorModal.tsx:1908-1913` replaces the shared old sentence with one line for `Reload This Animal` (`1909`) and one line for `Overwrite With My Edits` (`1912`), keeping `Your typed entries are kept.` only on the overwrite path where it holds. Headline `1906`, `Changed here too:` `1914-1920`, button labels, order, handlers and state are unchanged. No behavior change.
- **Tests updated, none added:** `src/components/__tests__/animalEditor.deep.render.test.tsx:600-606` now pins the two new lines instead of `Reload to see the newer version`. Focused run: 1 file / 27 tests PASS.
- **Not touched:** no gate, cap, ceiling, chunk budget, boot lock or deploy file; no lock, write check or button behavior changed; reload-only branch unchanged.
- **Checks on branch tip:** `npx vitest run src/components/__tests__/animalEditor.deep.render.test.tsx` PASS (27/27); `npm run build` PASS (keeper precache 125 entries / 4638.79 KiB); `npm run verify:bundle-budget` PASS both directions (dev preview 132 entries / 4960 KiB of the unchanged 4961 KiB ceiling; keeper 125 entries / 4641 KiB of the unchanged 4643 KiB ceiling, no ceiling changed); `npm run verify:gates` PASS; `npm run verify:landing-tree` PASS. Claim and release are on the `chats` wire.
