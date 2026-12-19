SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Findings reference moves — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Casey's findings retirement sweep (`AskKim/staging`, `staging/findings-retirement-sweep-2026-12-18/REPORT.md`, section REFERENCE) named 7 pages under `docs/agent/findings/` as living reference or survey pages, not findings reports. They were moved, not retired. All 7 are reference or survey pages and none is rule-shaped, so all 7 now live in `docs/agent/state/` with the same file name. The move is commit `cdffc3346` (parent `be33c34c0`), merged to main in `c6f81b037`; at fresh `origin/main` `b517e2b49` all 7 exist in `docs/agent/state/` and none in `docs/agent/findings/`.

| Old path | New path | Why state/ |
| --- | --- | --- |
| `docs/agent/findings/EVANS_XPEDX_FORMAT.md` | `docs/agent/state/EVANS_XPEDX_FORMAT.md` | Living reference: the Evans `.XPEDX` flat-file shape measured from 111 real exports. |
| `docs/agent/findings/ONE_OWNER_STORE.md` | `docs/agent/state/ONE_OWNER_STORE.md` | Living reference: the one-owner store readings at 20,000 rows. |
| `docs/agent/findings/DEVICE_CLOCK_AND_ZONE.md` | `docs/agent/state/DEVICE_CLOCK_AND_ZONE.md` | Living reference: which dates move when a phone's clock or time zone changes. |
| `docs/agent/findings/DATA_DICTIONARY_2026-12-16.md` | `docs/agent/state/DATA_DICTIONARY_2026-12-16.md` | Living reference: the accepted 2026-12-16 field map; it replaces an older same-name state draft. |
| `docs/agent/findings/MEMORY_MAP.md` | `docs/agent/state/MEMORY_MAP.md` | Reference measurement: what the app holds in memory; its data set stays in `docs/agent/memory-map/`. |
| `docs/agent/findings/SITE_FIELD_GUIDE.md` | `docs/agent/state/SITE_FIELD_GUIDE.md` | Dated survey: every route and screen, re-check before quoting. |
| `docs/agent/findings/V4_ENGINE_SHAPE_SURVEY.md` | `docs/agent/state/V4_ENGINE_SHAPE_SURVEY.md` | Dated survey: how much of the V4 engine shape holds, and where it drifts. |

### The data dictionary collision

`docs/agent/state/DATA_DICTIONARY_2026-12-16.md` already existed before this move: an older, shorter draft added in `2da6df9dd` (1020 lines, 6 orphan fields flagged), which became 1028 lines with 7 flagged fields after the `bef7417ba` refresh (schema v18). The findings copy was the newer accepted dictionary (`a963f38af`, plus Kim's decisions in `f75ac7fdc` and the restore fixes in `714e9727c` and `c2bf73b88`, 1057 lines, 628 field rows plus 24 browser-store keys). The move keeps the accepted dictionary at the same state path and removes the superseded draft, so no two dictionaries share a name. The two README rows for the data dictionary became one state row.

### Counts and checks

- REFERENCE files moved: 7 (all 7 exist on fresh main; none was deleted before this job).
- Findings files deleted or edited other than the 7 moves: 0. The 151 files removed by the retirement landing were not touched.
- Code, workflows and plans: unchanged by the move commit `cdffc3346`; the follow-up job `75f022e4f` changed `docs/plans/handoff-v4-engine-extraction.yaml` and 3 source comments only (`scripts/measure.ts:120`, `src/components/AnimalPhotoGallery.tsx:78`, `src/domain/__tests__/ddRestore1.test.ts:6`). Workflows: not edited.
- Inbound Markdown links updated in 11 pages; 9 decision `where` paths and one `why` path in `docs/decisions/decisions.json` updated so the decision gate still finds the dictionary.
- Checks on the final tree: `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:gates`, `git diff --check`.

### Left open

- Fixed in the follow-up job: `docs/plans/handoff-v4-engine-extraction.yaml:17` and the source comments in `src/domain/__tests__/ddRestore1.test.ts:6`, `src/components/AnimalPhotoGallery.tsx:78` and `scripts/measure.ts:120` now use the `docs/agent/state/...` paths.
- Old path strings in historical records (wire entries, `LANDED.md`, ask files, the retirement landing page and older state pages' historical text) stay as written; they are history, not links.
- The `MEMORY_MAP.md` `../memory-map/RESTORE_RETAINERS.md` link, the `SITE_FIELD_GUIDE.md` `../rules/BROWSER_EVIDENCE.md` link and the `DATA_DICTIONARY_2026-12-16.md` `../state/dd-restore-1-2026-12-16.md` link still resolve from `state/` (same folder depth); the two `../state/` siblings were shortened to local paths.

## PART 2 — FOR AI / DEVELOPERS

**Moved with `git mv` (findings → state):** `EVANS_XPEDX_FORMAT.md`, `ONE_OWNER_STORE.md`, `DEVICE_CLOCK_AND_ZONE.md`, `MEMORY_MAP.md`, `SITE_FIELD_GUIDE.md`, `V4_ENGINE_SHAPE_SURVEY.md` (renames). `DATA_DICTIONARY_2026-12-16.md`: `2da6df9dd` added the old `state/` draft (1020 lines); the move commit `cdffc3346` replaced it, with `docs/agent/state/DATA_DICTIONARY_2026-12-16.md` modified and `docs/agent/findings/DATA_DICTIONARY_2026-12-16.md` deleted. The findings copy was written in `a963f38af`, `f75ac7fdc`, `714e9727c` and `c2bf73b88` while it lived under `docs/agent/findings/`. The move commits are `cdffc3346` and follow-up `75f022e4f`, landed by merges `c6f81b037` and `629ddbf38`. All file contents are unchanged except link normalization below.

**Own links inside moved files:** `DEVICE_CLOCK_AND_ZONE.md` links to `update-check-stale-2026-12-15.md` (2) and `device-words-and-memo-2026-12-15.md` (1) changed from `../state/...` to local sibling paths. `DATA_DICTIONARY_2026-12-16.md` links to `dd-restore-1-2026-12-16.md` changed from `../state/...` to local sibling. `MEMORY_MAP.md` keeps `../memory-map/RESTORE_RETAINERS.md`; `SITE_FIELD_GUIDE.md` keeps `../rules/BROWSER_EVIDENCE.md`; both still resolve from `state/` because findings/ and state/ are at the same depth.

**READMEs.** `docs/agent/README.md`: added the record row and 6 moved rows at the top of the `### state/` table; replaced the old state data-dictionary row description with the findings row and removed the findings row; removed all 7 rows from the `### findings/` table; updated the `dd-restore-1` row text to the state dictionary path. `docs/README.md`: added the record row at the top of "Read this first"; changed 6 table rows (5 moved pages + the accepted dictionary) to `agent/state/`; `ONE_OWNER_STORE` was a findings bullet before and stays a state bullet, never a table row; removed the old duplicate state dictionary row; moved the 6 findings bullets out of the `#### findings/` list into the top of the `#### state/` list with state links and removed them from findings; added the record bullet.

**Inbound links fixed (11 pages):** `docs/agent/TAG_READINESS_2026-12-14.md` (2 links to `state/MEMORY_MAP.md`), `docs/agent/V3_TAG.md` (2 links to `state/ONE_OWNER_STORE.md`), `AskKim/buffy` `agent/memory-map/README.md` (2 links to `../state/MEMORY_MAP.md`, one with the seed anchor), `docs/agent/state/herd-list-search-keystroke.md` (local `MEMORY_MAP.md`), `docs/agent/state/dd-restore-1-2026-12-16.md` (local dictionary link and state path text), `docs/agent/rules/ARCHITECTURE_PASS.md` (`../state/SITE_FIELD_GUIDE.md`), `docs/agent/team/STATE_OF_PLAY.md` (`../state/EVANS_XPEDX_FORMAT.md`), `docs/fixtures/import-samples/README.md` (`../../agent/state/EVANS_XPEDX_FORMAT.md`). In rule reading pointers, only the path token changed: `docs/agent/rules/MEASURING.md:163`, `START_AS_A_NEW_ASSISTANT.md:130`, `START_FAST.md:79` now name `docs/agent/state/MEMORY_MAP.md` (lines at `b517e2b49`). `docs/decisions/decisions.json`: all 10 `docs/agent/findings/DATA_DICTIONARY_2026-12-16.md` strings (9 `where` fields and 1 `why` sentence) changed to `docs/agent/state/DATA_DICTIONARY_2026-12-16.md`.

**Counts.** At the move commit `cdffc3346`, `docs/agent/findings/` has 51 Markdown files (58 before, 7 moved out) and `docs/agent/state/` has 394 (387 before: minus the old dictionary draft, plus 7 moved pages, plus this record). At `b517e2b49` the counts are 63 findings and 400 state Markdown files; this fix adds no file. No other findings file changed.

**Not changed:** the sweep report's RETIRE/CARRIED deletions (151 files stay deleted), the 9 register-evidence findings files, the 28 KEEP findings files, and workflows. The 4 rule pages changed in `cdffc3346` got path-token edits only; code and the plan changed only in the follow-up job `75f022e4f` (path text in 3 source comments and `docs/plans/handoff-v4-engine-extraction.yaml`). After the follow-up job, only historical records (older state pages, wire entries, `LANDED.md` and ask files) still carry old findings paths as text; this record's move table names the old paths as history.
