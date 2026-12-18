SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — M4 C5 (`HubImportsPanel.tsx` render suite)

## PART 1 — FOR HUMANS

Row M4 C5 of `workorder-coverage-repo-sweep-3` is done with no source change. A new render suite
drives the real imports panel: a panel with no importable file, every hidden file door, the
large-restore warning for a SQLite file and an archive, the SQLite-unavailable reason, the encrypted
archive prompt, the encrypted dry-run inspector, the OCR scanner staging, and a completed external
import whose hub line names its counts. The file moved from 86.56/92.06/73.07/86.36 to
100.00/97.61/100.00/100.00, and no statement stays dark.

## PART 2 — FOR AI / DEVELOPERS

## The row

- **Chat and plan:** chat `cf55a4a` (`freebuff/f55a4a8a3a2087e1786f3ffb`), plan
  `workorder-coverage-repo-sweep-3` in `AskKim/A3-5`.
- **What is done:** new `src/components/__tests__/hubImportsPanel.states.render.test.tsx` (9 tests)
  renders `HubImportsPanel` directly with real props; the module is never mocked and the stand-ins
  sit at its child-panel edges (`PedigreeOcrScannerPanel`, `ExternalImporterPanel`) and host
  callbacks. It covers: the panel with `importerPanelEnabled: false` and `ocrScannerEnabled: false`
  (no 2B block); the Merge, Replace, SQLite and Herd Roster CSV door clicks with an empty file list
  (each handler receives `undefined` and nothing is imported); the SQLite and archive large-restore
  Proceed paths; the SQLite-unavailable paragraph, disabled button and `aria-describedby`; the
  encrypted passphrase prompt's error, typed update and Cancel; the encrypted dry-run inspector
  with all five feed-row counts; the OCR stage callback storing the preview and scrolling to the
  external importer; and a harness where `onExternalImportCommitted` writes
  `describeImportApplied(summary)` into `importFeedback` and the status line names
  `5 animals, 2 weights and 1 record`. `src/components/__tests__/hubImportsPanel.render.test.tsx`
  adds one test (10 total) for a chosen `not-a-backup.json` that fails validation: the refusal
  alert appears and receives focus.
- **Measured pair:** `npx vitest run src/components/__tests__ --coverage --coverage.include=src/components/hub/HubImportsPanel.tsx`
  (with `--coverage.reportOnFailure=true`; the first before run hit one unrelated flaky
  `animalEditor.render.test.tsx` focus assertion, and the recorded before run passed 231 files /
  2,678 tests). Before: statements 86.56 (58/67), branches 92.06 (116/126), functions 73.07
  (19/26), lines 86.36. After (232 files / 2,688 tests): statements 100.00 (67/67), branches 97.61
  (123/126), functions 100.00 (26/26), lines 100.00.
- **Unreachable/backlog:** no dark statements remain. Three branch arms stay dark and are recorded
  with reasons in `docs/agent/rules/COVERAGE.md`: 293 (`pending.mode || 'replace'` archive
  fallback), 477 (`: null` passphrase updater arm), 734 (missing `document` arm).
- **Checks:** focused suites PASS (19 tests across the two files); `npx tsc --noEmit` exits 0.
- **Landed:** merged fresh `origin/main` and queued the branch through the Merge Train.
- **Files touched:** `src/components/__tests__/hubImportsPanel.states.render.test.tsx`,
  `src/components/__tests__/hubImportsPanel.render.test.tsx`,
  `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`,
  `docs/README.md`, `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md`, this state
  page.
- **Next exact step:** wait for the Merge Train to land the queued commit; no source change to
  re-verify.
- **Housekeeping:** plan claim released, dev server not started, no `/tmp` worktree created.

## Judgement calls

- The row's three shapes were covered through the real panel and its edge stand-ins rather than
  through the whole `ImportExportHubScreen`: the OCR scanner module is hidden in the shipped build,
  so only a direct prop can turn its callback on honestly.
- The row's stale figure (67.9/86.4/63.2, 9 dark) was re-measured first; on fresh `origin/main` the
  file already read 86.56/92.06/73.07/86.36 with 9 dark statements, and the recorded pair is the
  fresh measurement.
