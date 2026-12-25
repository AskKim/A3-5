SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Landed plans on main — read-only check (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25
**Base:** `AskKim/A3-5` `origin/main` `2286c435b`.
**Plans read from:** `AskKim/staging` `plans/completed/` at staging `main` `a66a2bcd` (2026-12-25 16:10 UTC).

## PART 1 — FOR HUMANS

The folder held 132 entries: 131 plan files and `README.md`. The cap is 60 plan files, so this page uses
the 60 most recent plan files by last commit date in `AskKim/staging`. The oldest file kept was
`workorder-docs-image-weight.yaml` (2026-12-22 23:33 UTC); the next file, not read, was
`workorder-two-tab-overwrite-walk.yaml` (2026-12-23 05:01 UTC). So 71 plan files older than the cut were
not read or checked.

53 of the 60 plan files carry a `landed:` line or a commit id. The other 7 carry neither. No plan was edited.

For each of the 53 plans, every commit id the plan names was tested with
`git merge-base --is-ancestor <sha> origin/main` against fresh `AskKim/A3-5` `origin/main` `2286c435b`.
All A3-5 commits named in the 53 plans are on `main`.

**Plans that say they landed but whose commit is not on `main`: 0 of 53.**

Three plans also name commits in another repository. No other repository was fetched for the A3-5 check,
so those commits are **cannot tell**:

- `handoff-v4-engine-extraction.yaml`: "`C2` (`AskKim/offline-pwa-engine` at `84b4146`)" and C5 starter repo `5d569e1`; the charter move line names `AskKim/buffy` `0fb50a2`.
- `workorder-state-build-lines.yaml`: "# (AskKim/buffy c933373). Nothing merges until she signs off; a work chat does the merge."
- `workorder-whole-plan-claims.yaml`: "# Facts checked on AskKim/A3-5 main at f781753c5 and staging main at 31fa6af, 2026-12-22." (`31fa6af` exists on `AskKim/staging` `main` in the read-only clone; it is not an A3-5 landing claim.)

### Plans checked (53)

| Plan file | Commit or merge it names | Present on `main` | Where checked |
| --- | --- | --- | --- |
| `handoff-v4-engine-extraction.yaml` | `86121ae3`, `11869808`, `88ac35b9`, `80db5194`, `d0986b154`, `6c7e3c739`, `e9e45b0e8`, `9a44bd1901`, `fff96e2969`, `df565b21e`; other repo: `0fb50a2 (AskKim/buffy)`, `84b4146 (AskKim/offline-pwa-engine)`, `5d569e1 (AskKim/offline-pwa-starter)` | yes for A3-5 commits; cannot tell for other-repo commits | `origin/main` `2286c435b`, `git merge-base --is-ancestor`; other-repo commits not checked |
| `workorder-storage-full-banner-stale-1.yaml` | `c83531eb2`, `a61179bc1`, `887f4d4ac`, `8565af04` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-spaghetti-dups-1.yml` | `16b804a3c`, `4cc7aaa4d`, `e3c35c509` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-shape43-offline-fixes.yml` | `aca7105cd`, `048218f6d`, `e3c35c509`, `a74a3747a` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-ci-fix-6.yml` | `099b034d8`, `e3c35c509`, `41376e52f`, `2473393a8` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-print-date-local-day-1.yml` | `b0318586d`, `dd4216542`, `29271c1ee` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-data-quota-double-save.yml` | `7cdacee07`, `0cd43f1b8`, `dd4216542` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-train-red-main-self-fix.md` | `fdb04e7de`, `9e24876ae`, `dd4216542`, `bb2fecf15` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-shape7-first-run-defects.yml` | `744b6ee4b`, `196c84ca2`, `6ff837e2b`, `21f5e0d6d`, `51c6360d` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-pedigree-card-fit-1.yml` | `403c5a66a` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-narrow-dense-fix-1.yml` | `403c5a66a` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-empty-states-words-1.yml` | `7f4057b48` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-platform-rules-bytes-1.yml` | `91f3a6dde` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-ci-fix-7.yml` | `dbbf42859`, `87ad5d907`, `71f99ea07`, `3604b410a`, `1e21c0f3c` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-dev-preview-precache-room.yaml` | `16e8af50e`, `4b2afafe8`, `b57cf19ac`, `9e87413d8`, `92cbf637b`, `43e92fa3d` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-network-hiccup-stuck-offline.yaml` | `f7074c957`, `d7223b7b3`, `cf79e79db`, `3b51e4d`, `62cae46e1`, `4b2afafe8` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-herd-cap-sentence.yaml` | `50e1c097e`, `28c814000` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-settings-memo-one-word.yaml` | `29874fe2e` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `ROW-CLOSED-A11Y-TARGET-FLOOR-1.md` | `ad5241fd8`, `a908483`, `1b7b82dc8`, `52278fc88`, `21d8b30a9`, `c5296ad0b`, `29874fe2e` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-corrupt-backup-words.yaml` | `f13259e30`, `3d60de1df`, `4736abd14` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-old-file-words.yaml` | `21d8b30a9` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-a11y-target-floor-1.yaml` | `ad5241fd8`, `f7ef0c5fc`, `66a7aa65e` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-backup-interrupt-notice.yaml` | `15b6f38eecf03311d44d6c5972b101bdd996726b`, `b9d9060d3`, `c7e8fb953` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-storage-full-backup-silent.yaml` | `fe3fbc6fd`, `c47abe170`, `d8c8cd3bc`, `b9d9060d3`, `2e1d6672b`, `c7e8fb953`, `d15e4f5de`, `21c8d690f`, `705b3d570`, `b92e3ab14`, `f16aa9da8` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-backup-partial-file.yaml` | `69e367108`, `c47abe170`, `17f3c8b81`, `b60594b81`, `eecf4efd6` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-migration-preupgrade-once.yaml` | `e5191ede3`, `bb2774709`, `8bd324ac4`, `69e367108` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-update-mid-backup-write.yaml` | `1b8ccb565`, `6322e483c`, `705b3d570` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-offline-build-coverage.yaml` | `6328c9abfd0bb3053b7c7448211251b38f5ef97e` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-whole-plan-claims.yaml` | `f781753c5`; other repo: `31fa6af (AskKim/staging)` | yes for A3-5 commit; cannot tell for other-repo commit | `origin/main` `2286c435b`, `git merge-base --is-ancestor`; staging commit checked in staging clone only |
| `workorder-sec-fix-restore-caps.yaml` | `889e0150b` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-sec-audit-page-sync.yaml` | `626699ea8` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-sec-fix-sqlite-ident.yaml` | `889e0150b` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-sec-fix-pbkdf2-floor.yaml` | `889e0150b` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-manual-offline-proof.yaml` | `f781753c5` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-sec-fix-photo-ics.yaml` | `d35f060b2`, `c1337ac26`, `6a8e7ec78`, `7ff41ffab` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-manual-offline-clicks.yaml` | `f781753c5` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-photo-persist-once.yaml` | `fad90eea4`, `9cd434d88`, `c8228ca9f` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-state-build-lines.yaml` | `25cdafe42`, `959983416`, `1c05cc5cd`, `58dc51172`, `275da9d96`, `d323d2865`; other repo: `c933373 (AskKim/buffy)` | yes for A3-5 commits; cannot tell for other-repo commit | `origin/main` `2286c435b`, `git merge-base --is-ancestor`; other-repo commit not checked |
| `workorder-weight-entry-show.yaml` | `3b4ebf5e6`, `7a137d522`, `8fdb450ac` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-main-red-startup-probe.yaml` | `25cdafe42`, `729dc05ba` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-tasks-saved-banner-in-view.yaml` | `58dc51172`, `159e45738`, `4429af76b`, `e2862949f`, `45ab1f093` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-import-row-fold-conflict-words.yaml` | `1c05cc5cd`, `58dc51172`, `959983416`, `5d6afff28`, `44f7ab7ed` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-two-tab-fields-page-truth.yaml` | `d456e7fc3`, `73fff8bae`, `e533c9690`, `c2ab3326`, `786690827`, `420450679`, `19c131398` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-offline-sw-page-truth.yaml` | `46841e24f`, `e533c9690`, `420450679`, `4e8042493` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-two-tab-overwrite-fields-2.yaml` | `c2ab33261`, `c331a2191`, `19c131398`, `94422da08`, `786690827` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-two-tab-overwrite-gap.yaml` | `94422da08`, `e153ce52f`, `786690827`, `12531bcd6`, `a9988bb90`, `a117584e4` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-offline-note-stale.yaml` | `0fd0574e4`, `c9d0639ea` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-coverage-area-names.yaml` | `f2ccc830a` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-coverage-per-area.yaml` | `f2ccc830a` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-doc-claims-stale.yaml` | `29c996d259`, `b4d91495d`, `4ce12685c`, `440c9b76c` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-offline-sw-precache.yaml` | `a10c3c0c6`, `95c6f2435` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-script-gate-map.yaml` | `61392c026`, `f2ccc830a` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |
| `workorder-docs-image-weight.yaml` | `1b576cb7b`, `2fca94190` | yes | `origin/main` `2286c435b`, `git merge-base --is-ancestor` |

## PART 2 — FOR AI / DEVELOPERS

- **What was read:** `AskKim/staging` `plans/completed/` in a read-only clone at staging `main` `a66a2bcd`. 132 entries = 131 plan files + `README.md`. Sorted by last commit date (`git log -1 --format=%ct -- plans/completed/<file>`); the 60 most recent were used and 71 older plan files were not read.
- **In scope:** 53 files matched `^\s*(?:-\s*)?landed\s*:` or a 7–40 hex commit id in the body. The 7 files with neither: `workorder-shape22-sire-search.yml`, `workorder-backup-copy-restore-1.yaml`, `workorder-security-pass-db-input.yaml`, `workorder-decision-index.yaml`, `workorder-bundle-room.yaml`, `workorder-engine-stranger-route.yaml`, `workorder-knowledge-summary.yaml`.
- **Check:** `git fetch origin main` gave `2286c435b`; `git cat-file -t` separated commits from chat ids, CI run ids and queue timestamps; every commit was tested with `git merge-base --is-ancestor <sha> origin/main`. Non-commit tokens were ignored.
- **Other repos, not fetched:** `84b4146` (`AskKim/offline-pwa-engine`), `5d569e1` (`AskKim/offline-pwa-starter`), `0fb50a2` (`AskKim/buffy`), `c933373` (`AskKim/buffy`) are cannot tell on `AskKim/A3-5`. `31fa6af` (`AskKim/staging`) was checked only in the staging clone, where it is on staging `main`.
- **Not done:** no plan edited; no app code, test, gate, prompt, workflow or `AGENTS.md` change; no deploy workflow read; no other repo fetched; no fixes.
- **Index rows:** `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`.
