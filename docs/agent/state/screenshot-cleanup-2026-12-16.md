SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — screenshot cleanup (2026-12-16)

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

Kim asked for the unreferenced screenshots to be cleaned up, with a backup branch cut before any
deletion. This page records the backup, the counts and the folders.

- **Backup branch and commit.** `backup/screenshots-before-cleanup-2026-12-16` at
  `a2bed0189cd2ec8a38f7f032ddbb933c55a43291`, pushed from the fresh `origin/main` tip before any
  file was deleted. Any dropped file can be restored by name with
  `git checkout backup/screenshots-before-cleanup-2026-12-16 -- <path>`.
- **Before.** `1,948` tracked images (`1,947` PNG, `1` JPG) on fresh `origin/main` `a2bed0189`:
  `1,509` referenced by path or file name in repo text, `439` referenced nowhere.
- **After.** `1,511` tracked images remain (`1,509` referenced plus `2` restored because a check
  requires them), `437` deleted. `verify:android` failed after the first deletion because
  `fastlane/metadata/android/en-US/images/phoneScreenshots` held 0 PNGs and Play wants 1-8, so
  `1_en-US.png` and `2_en-US.png` were restored from the backup branch.
- **Rules kept.** Only images were deleted. No referenced file was deleted. Nothing under `export/`,
  `import/`, `upload/` or `old/` was touched, and no existing `.gitkeep` or README was removed. Five
  folders emptied by the deletion keep a new `.gitkeep`.
- **Full drop list.** The commit message lists all `437` dropped paths, one per line, so any file
  can be restored from the backup branch by its path.
- **Folders (deleted files per folder):**

| Deleted | Folder |
| ---: | --- |
| 69 | `docs/screenshots/tag-walk-2026-12-14` |
| 54 | `docs/screenshots/release-walk-2026-12-14` |
| 33 | `docs/agent/state/reports-economics-walk-2026-12-15` |
| 28 | `docs/agent/state/walk-backup-2026-12-15` |
| 24 | `docs/agent/state/first-animal-doors-2026-12-15` |
| 24 | `docs/agent/state/one-animal-among-2000-2026-12-16` |
| 24 | `docs/agent/state/sample-remove-proof-2026-12-15` |
| 23 | `docs/agent/state/import-preview-clarity-2026-12-15` (kept with `.gitkeep`) |
| 20 | `proof` |
| 19 | `docs/screenshots/lost-and-found` (kept with `.gitkeep`) |
| 16 | `docs/agent/state/one-thing-two-names-2026-12-15` |
| 15 | `docs/screenshots/explore-more-chooser-2026-12-15` |
| 12 | `docs/screenshots/release-walk-at-tip-2026-12-15` |
| 12 | `out` |
| 11 | `docs/screenshots/regression-2026-12-11` (kept with `.gitkeep`) |
| 8 | `docs/screenshots/regression-walk-2026-12-14` |
| 7 | `docs/agent/state/job-13-qr-handoff-2026-12-16` |
| 5 | `docs/agent/state` |
| 5 | `docs/agent/state/tap-and-contrast-2026-12-15` |
| 4 | `docs/agent/state/bcs-schema-upgrade-2026-12-15` |
| 3 | `docs/agent/state/device-check-plain-2026-12-15` |
| 3 | `docs/screenshots/calendar-import` |
| 3 | `docs/screenshots/header-offline-1024-2026-12-15` |
| 3 | `docs/screenshots/row-fix-2026-12-14` |
| 2 | `docs/agent/state/stud-fee-breeding-2026-12-15` (kept with `.gitkeep`) |
| 2 | `docs/agent/state/v3-bar-reproof-2026-12-15` |
| 2 | `docs/screenshots` |
| 2 | `docs/screenshots/fix-offline-words-2026-12-14` |
| 2 | `docs/screenshots/json-ld` (kept with `.gitkeep`) |
| 1 | `docs/screenshots/row-fix-h-2026-12-14` |
| 1 | `public` |
| **437** | **Total** |

## PART 2 — FOR AI / DEVELOPERS

**Branch.** `chore/screenshot-cleanup-2026-12-16`, cut from fresh `origin/main`
`a2bed0189cd2ec8a38f7f032ddbb933c55a43291`. No plan file or claim owns this cleanup.

**Recount method.** On that tip, `git ls-files` listed `1,948` image paths (`*.png`, `*.jpg`,
`*.jpeg`, `*.webp`, `*.gif`). Each image path was marked referenced when its full path or its file
name appeared in the text of any other tracked file (docs, code, tests, workflows,
`KNOWLEDGE_BASE.md`, `decisions.json`, the data dictionary, gates and READMEs). Binary files were
skipped as text sources. The commit message holds all `437` dropped paths. The two restored files
`fastlane/metadata/android/en-US/images/phoneScreenshots/1_en-US.png` and `2_en-US.png` stay on the
branch because `verify:android` requires 1-8 phone screenshots there.

**Kept folders.** These folders held only unreferenced images and now hold `.gitkeep`:
`docs/agent/state/import-preview-clarity-2026-12-15`,
`docs/agent/state/stud-fee-breeding-2026-12-15`, `docs/screenshots/json-ld`,
`docs/screenshots/lost-and-found` and `docs/screenshots/regression-2026-12-11`.

**Files changed.** The `437` deleted image paths, five new `.gitkeep` files, this page, the
`docs/README.md` row for it, one `bo` wire entry and the rebuilt `docs/agent/team/wire/INDEX.md`.
No code, test, prompt, scorecard, deploy file, budget, ceiling, keep-off list or `AskKim/Pedigree`
file changed, and no doc was moved or restructured.

**Checks.** See the `bo` wire entry for the results of `verify:agent-doc-links`,
`audit:docs -- --check`, `verify:gates`, `verify:knowledge-base`, `verify:decisions`,
`verify:test-baseline -- --results coverage/vitest-report.json`, `npx tsc --noEmit`,
`verify:bundle-budget`, `wire:index` and `verify:wire-index`.
