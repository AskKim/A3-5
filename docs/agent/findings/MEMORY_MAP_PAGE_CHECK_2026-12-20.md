SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Memory map page check — 2026-12-20

**Last-Edited Timestamp:** 2026-12-21
**Base:** fresh `origin/main` `0887baa05` before landing; initial read on `d403a01f2`. During the read another chat landed `10ea1c524 docs(state): fresh-eyes read of MEMORY_MAP`; the table and breaks below re-check the merged tree at `0887baa05`. `AskKim/buffy` main checked at `7f627c49d` (GitHub tree API at the same read).
**Job:** fresh-eyes read of [`docs/agent/state/MEMORY_MAP.md`](../state/MEMORY_MAP.md). Docs only. The target page was not fixed in this round; no source, test, rule, workflow, deploy, ceiling or bundle file changed. `docs/repo/README.md`, `docs/agent/state/REMAINING_WORK.md` and `docs/plans/` were not touched.

**State today (2026-12-21):** B1–B5 are fixed by `8ee3c193e` (on `main`): the pedigree script, hand-built seed and `/tmp` raw output are named; the ten-photo numbers are marked not re-runnable; the commit line is `95592fcea`; browser setup is added; `MEASURING.md` and `backup-write-cost.ts` are named; SPDX lines are added; and the `seed-backup.ts` default-path warning is added. `d011dc24d` also marks the seed backup absent from the tree. `8ee3c193e` added the `MEASURING.md` pointer beside the commands, but no gate checks that the update rule or stated reader is enforced, so **B6 remains open**. Docs-only fixes; no test pins them; `npm run audit:docs -- --check` and `npm run check:doc-claims` pass on this tip. Line numbers below stay on the base `0887baa05`.

## PART 1 — FOR HUMANS

The memory map's numbers, data files and named paths hold up. During this read another chat's landing (`10ea1c524`) fixed the false five-generation floor, added `npm run build` to the commands, corrected the generator count to four CSVs, fixed the reading settle and CDP range, corrected the seed byte count and added a Last-Edited Timestamp. Those are not breaks on the merged tree.

What remained at this read: the "After the first pass" numbers could not be re-run from the page, the commit/base pair was wrong, the "Two reductions" intro did not match its three outcomes, a clean-checkout claim left out the browser install, the page lacked the SPDX lines, and the page's update rule had no check. **On 2026-12-21, `8ee3c193e` fixes B1–B5** (reproducibility, commit pair, intro, browser setup and SPDX); B6's gate gap remains open.

The worst break at this read was reproducibility: the 8-generation and 7-generation table and the ten-photo reading named no script, command, seed or raw output. `8ee3c193e` now names `measure-pedigree-cap.mjs`, the hand-built `/tmp/mm-ped-390-before` profile and the `/tmp/ped2-before-*.json` output, and marks the ten-photo numbers not re-runnable. A cold agent can re-run the eight-step map (now the command includes `npm run build`) and can follow the named script and seed for the pedigree table.

### The five checks

| # | Check | What the tree says | Break? |
| --- | --- | --- | --- |
| 1 | Every path the page names exists on main or in `AskKim/buffy`. | All 14 named local paths exist on main at `0887baa05`: `docs/agent/memory-map/measure.mjs`, `measure-390.json`, `measure-1280.json`, `generate.mjs`, `seed.mjs`, `seed-backup.ts`, `herd-large-427.csv`, `herd-deep-127.csv`, `import-100.csv`, `herd-deep8-511.csv`, `photo.jpg` (1,772,528 B), `src/components/AnimalPhotoGallery.tsx` (`MAX_DECODED_GALLERY_PHOTOS = 3` at line 82), `docs/agent/rules/MEASURING.md` and `scripts/measure.ts`. The buffy link `memory-map/RESTORE_RETAINERS.md` resolves at `AskKim/buffy` `agent/memory-map/RESTORE_RETAINERS.md` (HTTP 200). Both commit hashes named (`1a93771e8`, `e3d204ed6`) exist, but their stated relation is wrong (break B2). | **No dead path.** |
| 2 | Every claim about where the state and findings pages live is true today. | The page makes no claim about where the `state/` or `findings/` pages live, so no false home claim. Its only cross-repo page pointer is the `RESTORE_RETAINERS.md` link above, which lives in `AskKim/buffy` `agent/memory-map/` and resolves. Today on `origin/main` at `0887baa05`: `docs/agent/state/` holds 14 `.md` pages (this target included) among 1,234 tracked files (1,220 proof/screenshot files); `docs/agent/findings/` holds the 8 earlier `.md` pages (9 with this page) among 215 earlier tracked files. `AskKim/buffy` `agent/archive/state/` holds 432 `.md` pages and `agent/archive/findings/` holds 100 `.md` pages (GitHub tree API, `truncated: false`). | **No false claim.** |
| 3 | Every pointer to a rule, check or script names something that still exists and still reads this page. | Incoming reader: `docs/agent/rules/MEASURING.md` still names `docs/agent/state/MEMORY_MAP.md` (lines 51, 155-163) and `docs/agent/LIVE_DOCS.txt:87` says "rule: docs/agent/rules/MEASURING.md names it". `scripts/measure.ts:115-120` holds the heap row and its note names this page, but `scripts/verify-live-docs.ts` puts `scripts/measure.ts` in `NON_READER_FILES`, so the rule is the only reader found. The rule's heap row "Lands in" names only `measure-390.json, measure-1280.json`; the page is named in the rule's prose at line 163. Outgoing scripts named by the page exist: `measure.mjs` writes `measure-<width>.json`; `generate.mjs` writes **four** CSVs (lines 133-134, 165-166), matching page line 99. The after-first-pass pedigree readings (page lines 167-179) name no script or command; the script that produced them, `docs/agent/memory-map/measure-pedigree-cap.mjs`, is not named on the page and needs a hand-built `/tmp/mm-ped-390-before` profile that the page never describes, and writes only `/tmp/ped2-<label>-<width>.json`. The ten-photo reading (lines 190-192) names no script or output. The clean-state commands (lines 67, 188-189, 239) now include `npm run build`. | **Break:** second-pass numbers have no named script, seed, command or raw output. |
| 4 | Anything the page says a reader must do that no check enforces. | Page lines 70-71: "Re-reading the numbers on a later tree means updating this page on purpose, not overwriting `measure-*.json` quietly." No check compares `measure-390.json` / `measure-1280.json` with the page or fails when they change without the page. The `scripts/measure.ts` note says to update the page in the same change, but no gate reads that note. Page lines 111-113: `generate.mjs` rebuilds all four CSVs byte for byte today (copied to `/tmp` and compared: all four SAME), but no check keeps them in sync. The gallery cap at page lines 143-146 and 195-197 **is** enforced by the test `AnimalPhotoGallery — decoded photo cap` in `src/components/__tests__/animalPhotoGalleryEdges.render.test.tsx` (five photos, two revoked before unmount, all five after). The pedigree floor claim now matches code: `MIN_DRAWN_PEDIGREE_GENERATIONS = 3` (`src/components/pedigree/usePedigreeScreenBindings.tsx:83`), document floor 4 (`src/domain/pedigreeDepthRules.ts:42`), blank write-in 3 (line 51); the screen-floor tests at `pedigreeExplorer.render.test.tsx:243-248` and `pedigreeScreenResiduals.render.test.tsx:342-349` pass. | **Break:** the page-update rule is unenforced. |
| 5 | Anything a cold agent needs that the page leaves out. | (a) Line 70 says "after `npm run build`, a clean checkout needs nothing else prepared by hand"; on a clean rootless host `measure.mjs` / `seed.mjs` still need Playwright's Chromium and its libraries (`npx playwright install chromium` and `sh scripts/setup-browser-libs.sh`, `docs/agent/rules/BROWSER_EVIDENCE.md:86-87, 330-331`). (b) No mention of `docs/agent/memory-map/measure-pedigree-cap.mjs`, its `/tmp/mm-ped-390-before` seed, or its `/tmp` output file; no command, script or raw files for the pedigree table (lines 167-179) or the ten-photo reading (lines 190-192). (c) No pointer to the rule that owns the page and the command (`docs/agent/rules/MEASURING.md`), or to the `scripts/measure.ts` heap row. (d) No SPDX license lines: `MEMORY_MAP.md` starts with `# Memory map...` (line 1) and has a `**Last-Edited Timestamp:** 2026-12-19` (line 3) but no SPDX; 12 of 14 `docs/agent/state/*.md` pages carry SPDX (`SITE_FIELD_GUIDE.md` also lacks it) and 13 of 14 carry the timestamp (`REMAINING_WORK.md` lacks it). (e) The folder also holds `backup-write-cost.ts` (used for backup-writer timing) and `measure-pedigree-cap.mjs`, both unnamed on the page. (f) Running `npx tsx docs/agent/memory-map/seed-backup.ts` with no argument writes `docs/agent/memory-map/seed-backup.json` inside the repo, not `/tmp/mm-seed/seed-backup.json`; only `seed.mjs` passes the `/tmp` target. | **Break.** |

### Breaks, worst first (for a fix round)

B1–B5 are fixed by `8ee3c193e`; B6 remains open on this tip. Rows and line numbers stay on the base `0887baa05`.

| # | Where | What is wrong, proved | Suggested fix |
| --- | --- | --- | --- |
| B1 | `MEMORY_MAP.md` lines 167-179, 190-192 | "After the first pass" pedigree readings and the ten-photo reading name no command, script, seed or raw output. `measure-pedigree-cap.mjs` exists but is unnamed, needs `/tmp/mm-ped-390-before` (prepared by merging `herd-deep8-511.csv` once through the hub), and writes `/tmp/ped2-<label>-<width>.json` only. The six-step rule in `MEASURING.md` says every number needs one command, base, direction and file. | Name `measure-pedigree-cap.mjs`, give the seed and run commands, and say where the raw readings land (or commit them under `docs/agent/memory-map/`). Name the ten-photo run's script/output or mark it unrepeatable. |
| B2 | `MEMORY_MAP.md` line 57 | "Commit: `1a93771e8` (docs only over `main` `e3d204ed6`)" is false. `1a93771e8` is 2026-12-14 08:27:07 UTC with parent `903757af8` (08:23:14) and touches only `docs/agent/team/ask/bo.md` and `ask/INDEX.md`; `e3d204ed6` is a merge at 08:48:37 UTC that **contains** `1a93771e8` (`git merge-base --is-ancestor 1a93771e8 e3d204ed6` true). | Put the real measured tree/base or drop the pair; do not call `1a93771e8` docs-only over a commit made after it. |
| B3 | `MEMORY_MAP.md` line 161 | "Two reductions were taken from this map. One is now reverted; the other turned out not to exist." Then three outcomes follow: pedigree cap (reverted, lines 163-179), restore payload (not shipped, lines 181-184), decoded photos (shipped, lines 186-197). | Reword the intro to match the three subsections (two changes measured; one reverted, one no-op, one shipped with no heap move). |
| B4 | `MEMORY_MAP.md` line 70 | "after `npm run build`, a clean checkout needs nothing else prepared by hand" leaves out the browser. `measure.mjs` / `seed.mjs` launch Playwright Chromium; a clean rootless host needs `npx playwright install chromium` and `sh scripts/setup-browser-libs.sh` (`docs/agent/rules/BROWSER_EVIDENCE.md:86-87, 330-331`). | Say the two browser setup commands beside `npm run build`. |
| B5 | `MEMORY_MAP.md` lines 1-3 | No SPDX license lines (`SPDX-FileCopyrightText`, `SPDX-License-Identifier`); 12 of 14 state `.md` pages carry them. The Last-Edited Timestamp is present (2026-12-19). No gate enforces SPDX. | Add the standard two SPDX lines above the title. |
| B6 | `MEMORY_MAP.md` lines 70-71 and `docs/agent/LIVE_DOCS.txt:87` | "Update this page, not just the JSON" has no gate. `verify:live-docs` does not check that a listed page's stated reason is still true (`checkLiveDocs` skips listed pages before looking at readers), so the LIVE_DOCS "rule: MEASURING.md names it" line would stay green even if the rule dropped the mention. No test reads MEMORY_MAP content. | For the page-fix round: point to `MEASURING.md` beside the commands. For a check owner: have `verify:live-docs` verify the stated reader for a listed page, or add a small check that the heap row's page mention and JSON dates match. |

### Changed while this read was open (fixed by `10ea1c524`, not by this landing)

The target changed between the initial read (`d403a01f2`) and the merge base (`0887baa05`): `10ea1c524 docs(state): fresh-eyes read of MEMORY_MAP` fixed these findings, so they are not listed as open breaks above.

- False five-generation floor: lines 135 and 166 now say a request below three draws three, because three is the floor (matches `MIN_DRAWN_PEDIGREE_GENERATIONS = 3`).
- Clean-state command: `npm run build` added at lines 67, 188-189 and 239 (matches `MEASURING.md:51` and `scripts/measure.ts:115`).
- "writes three CSVs" -> "writes four CSVs" (line 99; generator lines 133-134, 165-166).
- Reading settle 700 ms -> 800 ms (line 61) and CDP gap 1.6-3.5 -> 2.2-3.6 MB (line 63); both match `measure.mjs` and the committed JSONs (computed diffs: min 2.2, max 3.6 across both widths).
- Seed byte count 534,072 -> 534,143 B (lines 214-215); running `seed-backup.ts` produced a 534,143-byte file (the default-path output it wrote into `docs/agent/memory-map/` was removed; see row 5 (f)).
- Added `**Last-Edited Timestamp:** 2026-12-19` (line 3) and the dev-preview build command wording (lines 249-251).
- The initial read's other findings: wrong commit/base pair (B2), "two reductions" intro (B3), unnamed second-pass script/seed/raw output (B1), missing browser setup (B4), missing SPDX (B5) — all fixed by `8ee3c193e`; update rule unenforced (B6) remains open, though the `MEASURING.md` pointer beside the commands is now added.

### What was checked and what was not

- Checked against the tree at `0887baa05`: every named path on main; buffy `agent/memory-map/RESTORE_RETAINERS.md` HTTP status and buffy tree counts; git commit dates, parents and ancestry; `generate.mjs` output compared byte for byte against all four committed CSVs (run from a `/tmp` copy; tree unchanged); gallery and pedigree code/tests; rule, README rows, LIVE_DOCS and `verify-live-docs` source; both measure JSON files' heap-minus-CDP gaps; `seed-backup.ts` byte count.
- Not run: `measure.mjs` / `measure-pedigree-cap.mjs` browser runs (they need a keeper build and Chromium); the page's heap numbers were not re-measured. The page's numbers match `measure-390.json` / `measure-1280.json` as committed (spot-checked: 8.7, 9.6, 9.8, 11.6, 11.3, 12.5, 13.4, 10.4 at 390).

## PART 2 — FOR AI / DEVELOPERS

### Files changed in this landing

- `docs/agent/findings/MEMORY_MAP_PAGE_CHECK_2026-12-20.md` — this page.
- `docs/agent/README.md` and `docs/README.md` — this findings row in the findings table/list.
- `docs/agent/LIVE_DOCS.txt` — live-reader line for this findings page.
- Wire entry in `docs/agent/team/wire/chats.md` and the rebuilt `wire/INDEX.md`.

No change to `docs/agent/state/MEMORY_MAP.md` (the changes on the merged base are `10ea1c524`, not this landing), `docs/repo/README.md`, `docs/agent/state/REMAINING_WORK.md`, `docs/plans/`, source, tests, rules, gates, workflows, deploy files, ceilings or bundle values.

### Evidence commands used

- `git log -1 --format='%H %P %ad %s' --date=iso 1a93771e8` (parent `903757af8`, 08:27:07 UTC) and `git log -1 --format='%H %P %ad %s' --date=iso e3d204ed6` (merge, 08:48:37 UTC); `git merge-base --is-ancestor 1a93771e8 e3d204ed6` -> true.
- `curl -sS -o /dev/null -w '%{http_code}' https://raw.githubusercontent.com/AskKim/buffy/main/agent/memory-map/RESTORE_RETAINERS.md` -> 200.
- GitHub tree API for `AskKim/buffy` main -> 736 entries, `truncated: false`; 432 `.md` under `agent/archive/state/`, 100 `.md` under `agent/archive/findings/`.
- `git ls-tree -r --name-only HEAD docs/agent/state | wc -l` -> 1,234 (14 `.md`); `docs/agent/findings` -> 215 (8 `.md`) before this page.
- `generate.mjs` copied to `/tmp/mmgen-check/`, run, then `cmp` -> SAME for all four CSVs.
- `docs/agent/rules/MEASURING.md:51,155-163`; `scripts/measure.ts:115-120`; `docs/agent/LIVE_DOCS.txt:87`; `scripts/verify-live-docs.ts` (`NON_READER_FILES` includes `scripts/measure.ts`; `checkLiveDocs` does not validate the reason of a listed page).
- Code/tests: `src/components/pedigree/usePedigreeScreenBindings.tsx:77,83`; `src/domain/pedigreeDepthRules.ts:39,42,45,51`; `src/components/__tests__/pedigreeExplorer.render.test.tsx:243-248`; `src/components/__tests__/pedigreeScreenResiduals.render.test.tsx:342-349`; `src/components/__tests__/animalPhotoGalleryEdges.render.test.tsx` (`AnimalPhotoGallery — decoded photo cap`); `src/components/AnimalPhotoGallery.tsx:78,82`.
- `python3` over `docs/agent/memory-map/measure-390.json` and `measure-1280.json`: heap minus CDP min 2.2, max 3.6.
- `npx tsx docs/agent/memory-map/seed-backup.ts` -> 534,143 B; output at its default repo path removed before committing.
- `git diff d403a01f2..0887baa05 -- docs/agent/state/MEMORY_MAP.md` and `git log ... -- docs/agent/state/MEMORY_MAP.md` -> concurrent `10ea1c524`.

### Checks for this landing

`npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:live-docs`, `npm run verify:agent-index`, `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:decisions`, `npm run verify:gates`, `git diff --check`.
