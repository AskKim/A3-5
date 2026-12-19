SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# New-user onboarding tidy 1 state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/new-user-onboarding-tidy-1-2026-12-18.md`](../state/new-user-onboarding-tidy-1-2026-12-18.md)
on fresh `origin/main` `6bf64d43b`
(`6bf64d43bbcf9cfc6b92c8adfd43b42d9a7b7d4e`). All 119 lines (103 non-blank, 8,515 bytes) were
read. The seven faults and fixes, source paths and line refs, quoted wording, commits, landing
merges, screenshot counts, README rows and wire entry were checked against the tree and git
history. The source page was not edited; no code, README or copy changed.

**Fix status (2026-12-19, fix round on fresh `origin/main` `95816bdf9`, commit `33d8ac9af`).** All 4 breaks are fixed in [`docs/agent/state/new-user-onboarding-tidy-1-2026-12-18.md`](../state/new-user-onboarding-tidy-1-2026-12-18.md): the base is now `4a2ef90e7`; the dev preview ceiling/spare now reads the landing tree's 4,949 KiB ceiling (5,067,776 B) with 10,267 B spare against the recorded 5,057,509 B (4,939 KiB), and the tip ceiling is 4,955 KiB; the Landing section records the onboarding landing queue branch `queue-1797569333055-4a2ef90e7` / merge `24f5a30fa` and the fresh-eyes read landing queue branch `queue-1797645378329-5dfb7774d` / merge `9284aa5fc`; and `Next exact step` no longer waits for that landing. Both state README rows now use the 4,949 KiB / 10,267 B spare figures and the 4,955 KiB tip ceiling. Old wire entries are left as written history; a new `chats` wire entry records the fix. The read below is kept as written and the break count stays 4.

**Result: 4 breaks.**

| # | Lines | What the page says | What is true now | Proof |
| --- | --- | --- | --- | --- |
| 1 | 46-48 | The work was "rebased onto `3176d9195` for landing". | The final code commit `1f921f318` has parent `4a2ef90e7`, so the landing rebase base is `4a2ef90e7`. `3176d9195` is an earlier main tip (2026-12-18T04:16:26Z), not the final landing base. | `git show -s --format='%H %P' 1f921f318` prints `4a2ef90e7848b9b4862783519c47228e0ecec3e2`; `c31ed7cba` has parent `1f921f318`; the landing merge subject is `Merge remote-tracking branch 'origin/queue-1797569333055-4a2ef90e7'`; the `chats` wire entry at line 764 already says "rebased on origin/main 4a2ef90e7". |
| 2 | 70-71 | Dev preview precache is "4,939 KiB against the unchanged 4,939 KiB ceiling (5,057,509 B of 5,057,536 B, 27 B spare)". | At the landing tree (`1f921f318` / `c31ed7cba`) the dev preview `precacheKiB` ceiling is `4949` (5,067,776 B), raised by `f4b4ea5e6` before the final rebase. Against that ceiling the recorded 5,057,509 B leaves 10,267 B spare (about 10 KiB), not 27 B. At the fresh tip the ceiling is `4955` (`scripts/chunk-budget.json:47`). The job did not raise the budget; another job did before the final rebase. Both README rows and the old wire entry repeat `27 B spare`. | `git show c31ed7cba:scripts/chunk-budget.json` has `devPreview.precacheKiB` = `4949`; `git merge-base --is-ancestor f4b4ea5e6 c31ed7cba` exits 0; `scripts/chunk-budget.json:47` at `6bf64d43b` is `4955`; `git show -s --format='%s' 567455ab2` records the later raise to 4955; `docs/README.md:102`, `docs/agent/README.md:103` and `docs/agent/team/wire/chats.md:764` say `27 B spare`. |
| 3 | 90-97 | "The landing queue branch and merge sha are recorded in the wire entry once merged." | They are not recorded. The `chats` wire entry has no landing queue branch and no merge sha; its `Do not repeat` line still says "Merge Train lands this queue branch then state page records landing sha". The actual landing was queue branch `queue-1797569333055-4a2ef90e7`, merged as `24f5a30fa` on 2026-12-18T04:56:51Z. | `docs/agent/team/wire/chats.md:764-766`; `git show -s --format='%H %P %s' 24f5a30fa` gives parents `034d40c04` and `c31ed7cba` and the queue branch name in the subject; `git merge-base --is-ancestor c31ed7cba 24f5a30fa` and `git merge-base --is-ancestor 24f5a30fa origin/main` both exit 0. |
| 4 | 114-119 | "Next exact step: Wait for the Merge Train to land the queue branch, then verify the landing merge contains the fix ... record the landing sha in the wire entry and state page, delete the local branch and the `/tmp` scratch files". | The Merge Train already landed the branch at `24f5a30fa`; the landing merge contains `c31ed7cba` and is an ancestor of `origin/main`. Neither the wire entry nor the state page was updated with the landing sha. The local cleanup items cannot be checked from this clone. | `git show -s --format='%H %P %ad %s' --date=iso-strict 24f5a30fa`; `git merge-base --is-ancestor c31ed7cba 24f5a30fa` exit 0; `grep -n '24f5a30fa\|queue-1797569333055' docs/agent docs/README.md` finds no landing record. |

### What matched

- **Seven faults and fixes:** all seven match source at `6bf64d43b`.
  1. Steps 2–3 hide the welcome intro, `Been here before?` and clear notice, and make the shared
     `h1` `sr-only`: `src/components/GettingStartedScreen.tsx:350,357-393`; `data-g` is on the
     section at `:350`.
  2. `body:has([data-g]) nav, body:has([data-g]) [aria-label='Settings'] { display: none; }` is at
     `src/index.css:318-321`; `src/App.tsx`, `src/main.tsx` and `index.html` are unchanged in
     `1f921f318` and `c31ed7cba`.
  3. Accept-default labels are `Keep My Workspace`, `Keep Rabbit`, `Finish with sample herd` and
     `Finish with empty workspace` via `GettingStartedScreen.tsx:253-262`; the default species
     helper picks Rabbit at `:90-93`.
  4. `STEP_LABELS` is `['Farm', 'Species', 'Start']` at `GettingStartedScreen.tsx:69`.
  5. Step 2 copy `you can load next` is at `GettingStartedScreen.tsx:479`.
  6. `WelcomeBackPanel.tsx:83` has `Finish and open Import` / `Saving…`; the accident answer says
     `open it in Import / Export` at `:186`; the new-phone copy is at `:220-221`;
     `GettingStartedScreen.tsx:668` has `Finish and open Import` and finishes setup into Import /
     Export.
  7. `HomeSpeciesScreen.tsx:415` has heading `Start your herd`, and `:431` keeps the
     `Register your first animal` button, which opens `/herd/` with the first-animal dialog
     (`:423-427`, `HerdScreen.tsx:159,359-360`).
- **Quoted wording:** `Workspace ready — sample herds loaded for Rabbit.` is at
  `src/hooks/workspaceStore/useSpeciesDataActions.ts:748-751`. Empty Home, `/herd/` and
  `/import-export/` finish paths match the source and tests.
- **Screenshots:** the folder has 5 `before/` images and 9 `after/` images. The 390 px step 3 image
  is 844 CSS px tall after (1,091 before), and step 2 is 1,247 after (1,496 before). The 1280 px
  step 3 after image measures 1,355 CSS px; its before height and browser console counts were not
  re-run.
- **Commits and scope:** `1f921f318` changes the four source files and three focused test files;
  `c31ed7cba` adds the findings/state pages and 14 screenshots and updates `KNOWLEDGE_BASE.md`,
  `AskKim/buffy` `agent/PHONE_TEST_LIST.md`, both READMEs and the wire entry. The old findings page was
  deleted and its README rows removed by `ea885b4aa` on 2026-12-18, matching the retirement line.
- **README rows and wire history:** both state-page rows exist at `docs/README.md:102` and
  `docs/agent/README.md:103`; except for the repeated `27 B spare` figure, their summaries match
  the page. The old wire entry at `docs/agent/team/wire/chats.md:762-767` exists; its
  `4a2ef90e7` base is right, while its landing note and spare figure are stale.
- **Failed attempts:** `failed-1797567297442-47a52e1f6` and `failed-1797568716539-66dc58078`
  exist and match the first and third docs commits (`b57aeb396` on `47a52e1f6`, `077b6c3ce` on
  `66dc58078`). The middle `failed-1797568160677-3176d9195` branch is absent at the tip; the
  six-hour cleanup workflow deletes failed branches whose changes are on main, so this is not
  counted as a break.
- **Counts and checks:** the historical 12 focused files / 159 tests could not be replayed at the
  old tree; on fresh `6bf64d43b` the same 12 files give 162 tests, 161 passed and 1 failed in
  `wipedStorageFreshStart` because a later error-copy change expects a different startup sentence;
  three tests were added after `c31ed7cba`, so the recorded 159 is consistent. `check:doc-claims`
  still reports the two named `COVERAGE_DARK_LINES.md` claims in `COVERAGE.md:1717,1773`, among 39
  missing-path claims now (mostly later retired findings files).

### Notes and what was not verified

- The browser walks, console-error counts, red-first run and screenshot look were not re-run. The
  keeper/dev build hashes, byte sizes and bundle-budget/chunk runs were not rebuilt from the old
  tree; the budget ceiling and spare figure were checked from the committed budget file and history.
- The middle failed-branch history and the unrecorded landing step are described from current refs
  and commit history; no old GitHub Actions logs were opened.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `6bf64d43bbcf9cfc6b92c8adfd43b42d9a7b7d4e` (`6bf64d43b`), fetched
at the start of the read. Target page is 119 lines, 103 non-blank, 8,515 bytes, blob
`dd449e633bd48704d433977195516446a58ee900`; last changed in `ea885b4aa` (2026-12-18T21:21:57Z),
added in `c31ed7cba` (2026-12-18T04:14:46Z). Read-only on the target page; docs only.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch origin main`; `git rev-parse origin/main`; `wc -l`, `grep -cv '^$'`, `wc -c`; `git log -- <target>` | tip `6bf64d43b`; target 119 lines, 103 non-blank, 8,515 bytes; `c31ed7cba` then `ea885b4aa` |
| `git show -s --format='%H %P' 1f921f318`; `git show -s --format='%H %P %s' 24f5a30fa`; ancestry checks | code parent `4a2ef90e7`; merge `24f5a30fa` parents `034d40c04` + `c31ed7cba`; `c31ed7cba` and merge are ancestors of `origin/main` |
| `git show c31ed7cba:scripts/chunk-budget.json`; `git show -s --format='%s' f4b4ea5e6 567455ab2`; `scripts/chunk-budget.json:47` | landing ceiling `devPreview.precacheKiB` = 4949 (raised by `f4b4ea5e6`); current 4955 (raised by `567455ab2`); 5,067,776 B vs 5,057,509 B leaves 10,267 B |
| `git show --name-status 1f921f318`; `git show --name-status c31ed7cba`; `git diff 4a2ef90e7 c31ed7cba -- src/App.tsx src/main.tsx index.html` | source commit 7 files; docs commit 22 files; boot-locked files unchanged |
| Source reads: `GettingStartedScreen.tsx:69,90-93,253-262,350,357-393,479,668`; `WelcomeBackPanel.tsx:83,186,220-221`; `HomeSpeciesScreen.tsx:415,423-431`; `src/index.css:318-321`; `useSpeciesDataActions.ts:748-751` | all quoted wording, labels and line refs match |
| Screenshot folder count and PNG header probe | 14 images (5 `before/`, 9 `after/`); 390 step 3 1688 px (=844 CSS) after / 2182 px (=1,091) before; 390 step 2 2494 (=1,247) / 2992 (=1,496); 1280 step 3 after 2710 px at 2x (=1,355) |
| Focused 12-file vitest run on `6bf64d43b` | 12 files, 162 tests: 161 passed, 1 failed (later error-copy wording in `wipedStorageFreshStart`); 3 tests added since `c31ed7cba` |
| `npm run check:doc-claims` | FAIL — 39 missing path claims; the two named `COVERAGE.md:1717,1773` `COVERAGE_DARK_LINES.md` claims are still among them |
| `grep -n '24f5a30fa\|queue-1797569333055' docs/agent docs/README.md`; `git ls-remote origin 'refs/heads/failed-*'` | no landing record; matching failed refs exist for first and third attempts, none for the middle attempt |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-18 | title, date, intro, retirement line, screenshot line | matches; old findings page retired by `ea885b4aa`; 5/9 screenshot count and paths match |
| 19-44 | seven faults/fixes, seen-now sentences, closing line | all seven source claims match; walk-only measurements/console count not re-run; retirement and counts match |
| 45-63 | Base, Code, Tests | break 1 (wrong rebase base); source/test paths, labels and files match; test count historical not replayed |
| 64-76 | Checks, budget, audit/links, doc-claims | break 2 (ceiling and spare); commands and two COVERAGE.md claims match; bundle/chunk commands not rebuilt |
| 77-89 | Walk evidence, Docs, Not touched | screenshot facts checked where header/data exist; walk-only positions/console not re-run; boot-locked files untouched; docs list matches |
| 90-97 | Landing, failed attempts, wire record | break 3 (no landing queue branch or merge sha in wire); failed branch history partly unprovable; next bullet 1 root cause |
| 98-113 | Housekeeping, scratch/claim files, files kept/not touched | local scratch/claim existence cannot be checked from this clone; kept/touched lists match commits |
| 114-119 | Next exact step | break 4 (stale landing wait; landing already at `24f5a30fa`) |

**Break summary for fix round.** Four wrong claims in the source page: wrong landing base, stale
dev preview ceiling/spare (also repeated in both README rows and the old wire entry), false landing
record claim, and stale `Next exact step`. The source page, code and READMEs were not edited here.
