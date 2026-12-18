SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Findings reference moves — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Casey's findings retirement sweep (`AskKim/staging`, `staging/findings-retirement-sweep-2026-12-18/REPORT.md`, section REFERENCE) named 7 pages under `docs/agent/findings/` as living reference or survey pages, not findings reports. They were moved, not retired. All 7 are reference or survey pages and none is rule-shaped, so all 7 now live in `docs/agent/state/` with the same file name on fresh `origin/main` `be33c34c0`.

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

`docs/agent/state/DATA_DICTIONARY_2026-12-16.md` already existed before this move: an older, shorter draft added in `2da6df9dd` (1028 lines, 7 orphan fields flagged). The findings copy was the newer accepted dictionary (`a963f38af`, plus Kim's decisions in `f75ac7fdc` and the restore fixes in `714e9727c` and `c2bf73b88`, 1057 lines, 628 field rows plus 24 browser-store keys). The move keeps the accepted dictionary at the same state path and removes the superseded draft, so no two dictionaries share a name. The two README rows for the data dictionary became one state row.

### Counts and checks

- REFERENCE files moved: 7 (all 7 exist on fresh main; none was deleted before this job).
- Findings files deleted or edited other than the 7 moves: 0. The 151 files removed by the retirement landing were not touched.
- Code, workflows and plans: not edited.
- Inbound Markdown links updated in 11 pages; 9 decision `where` paths and one `why` path in `docs/decisions/decisions.json` updated so the decision gate still finds the dictionary.
- Checks on the final tree: `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:gates`, `git diff --check`.

### Left open

- `docs/plans/handoff-v4-engine-extraction.yaml:17` still names `docs/agent/findings/V4_ENGINE_SHAPE_SURVEY.md`; plans were not edited in this job.
- Source comments in `src/domain/__tests__/ddRestore1.test.ts:6`, `src/components/AnimalPhotoGallery.tsx:78` and `scripts/measure.ts:120` name old findings paths; code was not edited.
- Old path strings in historical records (wire entries, `LANDED.md`, ask files, the retirement landing page and older state pages' historical text) stay as written; they are history, not links.
- The `MEMORY_MAP.md` `../memory-map/RESTORE_RETAINERS.md` link, the `SITE_FIELD_GUIDE.md` `../rules/BROWSER_EVIDENCE.md` link and the `DATA_DICTIONARY_2026-12-16.md` `../state/dd-restore-1-2026-12-16.md` link still resolve from `state/` (same folder depth); the two `../state/` siblings were shortened to local paths.

## PART 2 — FOR AI / DEVELOPERS

**Moved with `git mv` (findings → state):** `EVANS_XPEDX_FORMAT.md`, `ONE_OWNER_STORE.md`, `DEVICE_CLOCK_AND_ZONE.md`, `MEMORY_MAP.md`, `SITE_FIELD_GUIDE.md`, `V4_ENGINE_SHAPE_SURVEY.md` (renames). `DATA_DICTIONARY_2026-12-16.md`: the old `state/` draft was removed (`git rm`, commit `2da6df9dd`) and the findings copy moved into `state/DATA_DICTIONARY_2026-12-16.md` (commits `a963f38af`, `f75ac7fdc`, `714e9727c`, `c2bf73b88`). All file contents are unchanged except link normalization below.

**Own links inside moved files:** `DEVICE_CLOCK_AND_ZONE.md` links to `update-check-stale-2026-12-15.md` (2) and `device-words-and-memo-2026-12-15.md` (1) changed from `../state/...` to local sibling paths. `DATA_DICTIONARY_2026-12-16.md` links to `dd-restore-1-2026-12-16.md` changed from `../state/...` to local sibling. `MEMORY_MAP.md` keeps `../memory-map/RESTORE_RETAINERS.md`; `SITE_FIELD_GUIDE.md` keeps `../rules/BROWSER_EVIDENCE.md`; both still resolve from `state/` because findings/ and state/ are at the same depth.

**READMEs.** `docs/agent/README.md`: added the record row and 6 moved rows at the top of the `### state/` table; replaced the old state data-dictionary row description with the findings row and removed the findings row; removed all 7 rows from the `### findings/` table; updated the `dd-restore-1` row text to the state dictionary path. `docs/README.md`: added the record row at the top of "Read this first"; changed the 7 table rows (6 moved pages + the accepted dictionary) to `agent/state/`; removed the old duplicate state dictionary row; moved the 6 findings bullets out of the `#### findings/` list into the top of the `#### state/` list with state links and removed them from findings; added the record bullet.

**Inbound links fixed (11 pages):** `docs/agent/TAG_READINESS_2026-12-14.md` (2 links to `state/MEMORY_MAP.md`), `docs/agent/V3_TAG.md` (2 links to `state/ONE_OWNER_STORE.md`), `docs/agent/memory-map/README.md` (2 links to `../state/MEMORY_MAP.md`, one with the seed anchor), `docs/agent/state/herd-list-search-keystroke.md` (local `MEMORY_MAP.md`), `docs/agent/state/dd-restore-1-2026-12-16.md` (local dictionary link and state path text), `docs/agent/rules/ARCHITECTURE_PASS.md` (`../state/SITE_FIELD_GUIDE.md`), `docs/agent/team/STATE_OF_PLAY.md` (`../state/EVANS_XPEDX_FORMAT.md`), `docs/fixtures/import-samples/README.md` (`../../agent/state/EVANS_XPEDX_FORMAT.md`). In rule reading pointers, only the path token changed: `docs/agent/rules/MEASURING.md:163`, `START_AS_A_NEW_ASSISTANT.md:126`, `START_FAST.md:77` now name `docs/agent/state/MEMORY_MAP.md`. `docs/decisions/decisions.json`: all 10 `docs/agent/findings/DATA_DICTIONARY_2026-12-16.md` strings (9 `where` fields and 1 `why` sentence) changed to `docs/agent/state/DATA_DICTIONARY_2026-12-16.md`.

**Counts.** `docs/agent/findings/` has 51 Markdown files after the move (58 before, 7 moved out); `docs/agent/state/` has 394 after (387 before: minus the old dictionary draft, plus 7 moved pages, plus this record). No other findings file changed.

**Not changed:** the sweep report's RETIRE/CARRIED deletions (151 files stay deleted), the 9 register-evidence findings files, the 28 KEEP findings files, rule text, code, workflows and plans. `docs/plans/handoff-v4-engine-extraction.yaml:17`, the source comments in `src/domain/__tests__/ddRestore1.test.ts:6`, `src/components/AnimalPhotoGallery.tsx:78` and `scripts/measure.ts:120`, and historical state pages still carry old findings paths as text.
