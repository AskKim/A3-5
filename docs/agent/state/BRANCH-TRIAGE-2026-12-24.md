SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Remote branch triage — 2026-12-24

**Last-Edited Timestamp:** 2026-12-24

## PART 1 — FOR HUMANS

Read-only triage of every remote branch of `AskKim/A3-5` except `main`, from a fresh clone of `origin/main` after `git fetch origin --prune` on 2026-12-24 (07:21 UTC). `origin/main` is `3604b410a51d8affe5c076124b07574025dfa635`; 470 remote branches exist besides `main`. No branch and no tag is deleted. Groups here can be used to decide what can go: MERGED and LANDED-EQUIVALENT hold nothing `main` lacks.

| Class | Branches |
| --- | --- |
| MERGED | 215 |
| LANDED-EQUIVALENT | 81 |
| OPEN WORK | 174 |
| STALE | 0 |
| **Total** | **470** |

- **Can go now (MERGED + LANDED-EQUIVALENT):** 296 branches.
- **Keep until a person looks (OPEN WORK):** 174 branches. Each has commits `main` does not have (patch difference and no named carrying commit on `main`), and each tip is under 30 days old.
- **STALE:** 0 branches. The 30-day cutoff is 2026-11-24T07:21:28Z. The oldest remote branch tip is `freebuff/41d21ccbfb9ee80d0ea913e7` at 2026-12-02 (22 days old), so no branch is older than 30 days and the full STALE list is empty.

### Full STALE list

None. No remote branch has a tip older than 30 days on 2026-12-24.

### Largest groups that still hold work main lacks (OPEN WORK)

These are not older than 30 days; they are the largest groups of the 174 OPEN WORK branches.

| Group | OPEN WORK branches |
| --- | --- |
| `failed-*` | 142 |
| `other` | 10 |
| `freebuff/*` | 8 |
| `spaghetti/*` | 6 |
| `queue-*` | 4 |
| `tmp-*` | 2 |
| `backup/*` | 1 |
| `dependabot/*` | 1 |

Largest four: failed-* 142, other 10, freebuff/* 8, spaghetti/* 6.

## PART 2 — FOR AI / DEVELOPERS

Method: cloned `https://github.com/AskKim/A3-5.git` fresh with `--no-checkout`, ran `git fetch origin --prune`, read every `refs/remotes/origin/*` head with `git for-each-ref` (tip SHA, committer date in UTC, author, subject), and computed each branch's commits `origin/main` lacks with `git rev-list --no-merges origin/main..origin/<branch>`. The shared workspace repo was not used for the branch list because it held stale remote-tracking refs (1171) against 470 real heads.

Classes:
- **MERGED** — `git merge-base --is-ancestor` is true (`git branch -r --merged origin/main`), or the branch has no non-merge commits `origin/main` lacks (merge-only tip).
- **LANDED-EQUIVALENT** — tip is not an ancestor of `origin/main`, but every commit `origin/main` lacks is carried on `main`. Two tests, both requiring a named main commit: (1) the commit's `git patch-id --stable` equals a main commit's patch id; or (2) a main commit has the same exact subject, covers at least 80% of the branch commit's changed files, and covers at least 90% of its added lines (for a pure-deletion commit, 90% of removed lines). The carrying main commit is named in the table.
- **OPEN WORK** — tip is not an ancestor, at least one commit `origin/main` lacks fails both carrier tests, and the tip is under 30 days old (after 2026-11-24T07:21:28Z).
- **STALE** — same as OPEN WORK, but the tip is older than 30 days and no main commit looks like the change. None exist on this date.

The 470 branches, newest first in each class:

### MERGED (215)

| Branch | Tip SHA | Tip date (UTC) | Author | Commits main lacks | On main / note |
| --- | --- | --- | --- | --- | --- |
| `walk/keeper-390-dark-2026-12-24` | `ba497270c90c` | 2026-12-24 | Buffy | 0 | ancestor of main |
| `spaghetti/dead-type-exports-2026-12-24` | `517a5d5e96fa` | 2026-12-24 | Buffy B | 0 | ancestor of main |
| `docs/scoped-globs-fix-2026-12-24` | `d18e6f265fc2` | 2026-12-24 | Buffy B | 0 | ancestor of main |
| `failed-1798091961366-dcf1b7810` | `dcf1b7810c05` | 2026-12-24 | Buffy | 0 | ancestor of main |
| `failed-1798092336091-dcf1b7810` | `dcf1b7810c05` | 2026-12-24 | Buffy | 0 | ancestor of main |
| `docs/engine-alias-split-2026-12-23` | `aec26214530d` | 2026-12-24 | Buffy | 0 | ancestor of main |
| `failed-1798088540674-41599ff1b` | `41599ff1bba6` | 2026-12-24 | Freebuff | 0 | ancestor of main |
| `failed-1798088499032-806410fac` | `806410faccdd` | 2026-12-24 | Freebuff | 0 | ancestor of main |
| `failed-1798082710316-e8438df` | `e8438df0e79b` | 2026-12-24 | Buffy | 0 | ancestor of main |
| `failed-1798075759620-2145f43` | `2145f43f7f01` | 2026-12-24 | Freebuff | 0 | ancestor of main |
| `failed-1798069300000-41de0b117` | `41de0b1177c2` | 2026-12-24 | AskKim | 0 | ancestor of main |
| `failed-1798068730346-2d23681f3` | `2d23681f39c5` | 2026-12-23 | Buffy | 0 | ancestor of main |
| `failed-1798044516931-6885a18` | `6885a1860520` | 2026-12-23 | Buffy | 0 | ancestor of main |
| `failed-1798040349289-054bbe4` | `054bbe4370da` | 2026-12-23 | Buffy | 0 | ancestor of main |
| `failed-1798028904677-8a28be1` | `8a28be1aa775` | 2026-12-23 | Buffy | 0 | ancestor of main |
| `failed-1798028220388-1cf5912` | `1cf5912e625a` | 2026-12-23 | Buffy | 0 | ancestor of main |
| `failed-1798025205169-aedafe9` | `00ecdf85b86d` | 2026-12-23 | Buffy | 0 | ancestor of main |
| `failed-1798026224733-307bcf7f8` | `307bcf7f8065` | 2026-12-23 | AskKim | 0 | ancestor of main |
| `failed-1798027741670-307bcf7f8` | `307bcf7f8065` | 2026-12-23 | AskKim | 0 | ancestor of main |
| `failed-1798025980300-e045ee1` | `e045ee110499` | 2026-12-23 | Bo | 0 | ancestor of main |
| `failed-1798025866534-32cf05aac` | `32cf05aac4ea` | 2026-12-23 | Buffy | 0 | ancestor of main |
| `failed-1798022216300-fa1ce73` | `fa1ce739a71e` | 2026-12-23 | Bo | 0 | ancestor of main |
| `failed-1798022116635-ee86ebd` | `ee86ebd56378` | 2026-12-23 | Bo | 0 | ancestor of main |
| `failed-1798015081889-4805b09` | `4805b09895ff` | 2026-12-23 | Buffy | 0 | ancestor of main |
| `failed-1798011977123-690bd52` | `690bd52b34dc` | 2026-12-23 | Buffy | 0 | ancestor of main |
| `failed-1798008145709-52fb76b` | `52fb76b59f59` | 2026-12-23 | Buffy | 0 | ancestor of main |
| `nora-state-build-lines-1` | `dc8721e4a189` | 2026-12-22 | Buffy | 0 | ancestor of main |
| `dana-weight-entry-show-1` | `f0c2177a3dd7` | 2026-12-22 | AskKim | 0 | ancestor of main |
| `photo-persist-pending` | `c5fec9dddb5f` | 2026-12-23 | Freebuff | 0 | ancestor of main |
| `dana-script-gate-map-1` | `33895271b4d8` | 2026-12-22 | AskKim | 0 | ancestor of main |
| `freebuff/recovery-warning-order-1` | `064c6b546984` | 2026-12-22 | dana | 0 | ancestor of main |
| `nora-doc-verdict-index-1` | `bf86ad5bd2e5` | 2026-12-22 | AskKim | 0 | ancestor of main |
| `freebuff/decision-index-rewrite-2` | `c402cdb7dab0` | 2026-12-22 | dana | 0 | ancestor of main |
| `freebuff/decision-index-repair-1` | `c0d876a24bed` | 2026-12-22 | dana | 0 | ancestor of main |
| `freebuff/pointer-shift-rule-1` | `9b7fd87d1673` | 2026-12-22 | dana | 0 | ancestor of main |
| `freebuff/bc46d79ffddda1f9a9b81b5b` | `0f49eef07303` | 2026-12-21 | Buffy | 0 | ancestor of main |
| `freebuff/b044035a89351c7633cc92b6` | `01854c6debb7` | 2026-12-21 | github-actions[bot] | 0 | ancestor of main |
| `test-weight-cut-prep-1` | `29e89576c311` | 2026-12-21 | Buffy | 0 | ancestor of main |
| `freebuff/885684d4305b8e32b3162db5` | `91d9c7ee87f6` | 2026-12-21 | Buffy | 0 | ancestor of main |
| `queue-1797851437-r8rows789b` | `58b57fe97983` | 2026-12-21 | Buffy | 0 | ancestor of main |
| `queue-!0-3e4d21d9c` | `3e4d21d9cb2e` | 2026-12-21 | Buffy B | 0 | ancestor of main |
| `freebuff/3a05a46c14f9e09251d03a87` | `8fa36b530cba` | 2026-12-21 | Buffy B | 0 | ancestor of main |
| `freebuff/875917f4fe7d7ee285880293` | `81ac4100e4b0` | 2026-12-21 | Buffy | 0 | ancestor of main |
| `freebuff/b30bc983814f6055639082dd` | `ffe42fe072d0` | 2026-12-21 | Buffy | 0 | ancestor of main |
| `freebuff/dddf215902f0d9584c69d225` | `67c6152cc15e` | 2026-12-21 | Buffy | 0 | ancestor of main |
| `backup/pre-promote-main-20261221-051411Z` | `c430d88c72f6` | 2026-12-21 | askkim-merge-train[bot] | 0 | ancestor of main |
| `freebuff/site-field-guide-read-2026-12-20` | `1419398822d7` | 2026-12-21 | Buffy | 0 | ancestor of main |
| `freebuff/fix-eight-tests` | `9c72a9900092` | 2026-12-20 | Codebuff | 0 | ancestor of main |
| `freebuff/nora-team-seat` | `82b7034db467` | 2026-12-20 | Codebuff | 0 | ancestor of main |
| `freebuff/t2-zero-behavior-cuts` | `4ce074dd3aab` | 2026-12-20 | Codebuff | 0 | ancestor of main |
| `freebuff/t2-scripts-lib-fresh` | `a5e7909f3575` | 2026-12-20 | Codebuff | 0 | ancestor of main |
| `freebuff/08b3b8e42e78ef9fa24f09f5` | `a1defa69cc7f` | 2026-12-20 | Buffy | 0 | ancestor of main |
| `freebuff/a1205c721a1f0efcbb32e81e` | `9b04f2efb72e` | 2026-12-20 | bo | 0 | ancestor of main |
| `freebuff/c5b9fcf3dcd0c36bdc0d78ff` | `ce014ecdcf3d` | 2026-12-20 | Freebuff | 0 | ancestor of main |
| `freebuff/a95666745263605b7690dd6b` | `83d83bfa7fe2` | 2026-12-19 | bo | 0 | ancestor of main |
| `freebuff/8cf9b5ede951a48b50443728` | `e97b7066ccd4` | 2026-12-19 | Buffy B | 0 | ancestor of main |
| `freebuff/a3e6711558b8a776e1735568` | `f3fe033f2c3a` | 2026-12-19 | Buffy B | 0 | ancestor of main |
| `freebuff/b04dc56fff7214a86da69c9a` | `852bc45458dc` | 2026-12-18 | AskKim | 0 | ancestor of main |
| `freebuff/m8-a3-animal-csv-config` | `e809ba042c9a` | 2026-12-18 | AskKim | 0 | ancestor of main |
| `freebuff/6e17cdf2217a771b9c599c6b` | `56ea1304261b` | 2026-12-18 | Buffy | 0 | ancestor of main |
| `freebuff/b099ec94230427a8a1395e30` | `4d443af2e294` | 2026-12-18 | Buffy | 0 | ancestor of main |
| `freebuff/30083b3fbfdd3bbb08ade591` | `03b2d76b7a53` | 2026-12-18 | Bo | 0 | ancestor of main |
| `freebuff/ed3411b087e9e735a0d625c9` | `f3f9ca879b28` | 2026-12-18 | Bo | 0 | ancestor of main |
| `freebuff/c13c4a6c7ce963389a881ae3` | `e43f20cb2a06` | 2026-12-18 | Buffy B | 0 | ancestor of main |
| `freebuff/936944802a14be451558ab1c` | `49b9987be952` | 2026-12-18 | Bo | 0 | ancestor of main |
| `freebuff/6e6556792824666586a4026e` | `9b3fb3294796` | 2026-12-18 | Buffy B | 0 | ancestor of main |
| `freebuff/0a323531fb4b84ba2a42b938` | `15579810ecda` | 2026-12-18 | Buffy B | 0 | ancestor of main |
| `freebuff/f3b969fbe2989909e8c9be57` | `0ce2b7f41335` | 2026-12-18 | Buffy | 0 | ancestor of main |
| `freebuff/cf1e8f13bf03a4db7a74e98a` | `80c5940532a4` | 2026-12-18 | Bo | 0 | ancestor of main |
| `freebuff/c77667a905c6825311be4cb5` | `736f9fcab916` | 2026-12-18 | Buffy B | 0 | ancestor of main |
| `feat/admin-quick-add-1` | `4e055956441b` | 2026-12-18 | Buffy | 0 | ancestor of main |
| `freebuff/6c41a22de95cc7748aebb01a` | `fa95139b38f3` | 2026-12-17 | Bo | 0 | ancestor of main |
| `wo/f14-external-importer-parse-signal` | `641497c0ea8f` | 2026-12-17 | Buffy | 0 | ancestor of main |
| `freebuff/3b5533a631abf80f32dca4f3` | `3037348dda10` | 2026-12-17 | Bo | 0 | ancestor of main |
| `freebuff/8f304e48099e7fbd027afa81` | `fd68300d6584` | 2026-12-17 | Buffy | 0 | ancestor of main |
| `fix/queue-retrigger-on-online-2026-12-17` | `a08b54135c7e` | 2026-12-17 | Buffy | 0 | ancestor of main |
| `job-46-network-cut-mid-save` | `f4570ae557cc` | 2026-12-17 | Bo | 0 | ancestor of main |
| `freebuff/aaa2bb257e276733df65b7c7` | `f54933750dab` | 2026-12-17 | AskKim | 0 | ancestor of main |
| `ci/doc-index-check-2026-12-17` | `91f143fc37d3` | 2026-12-17 | Bo | 0 | ancestor of main |
| `ci/weekly-doc-sweep-2026-12-17` | `370bab4acaed` | 2026-12-17 | Buffy B | 0 | ancestor of main |
| `docs/failed-branch-rescue-2026-12-16` | `4e9cebe55715` | 2026-12-17 | Buffy B | 0 | ancestor of main |
| `freebuff/4effa6a4f8f0f4203f608929` | `1ed8428c6442` | 2026-12-16 | Buffy | 0 | ancestor of main |
| `docs/quarantine-branch-pile-2026-12-16` | `8a8f766b6321` | 2026-12-16 | Buffy B | 0 | ancestor of main |
| `freebuff/da5983e813b39022c5d693cc` | `11d881607a17` | 2026-12-16 | Buffy | 0 | ancestor of main |
| `docs/tag-readiness-size-reading-2026-12-16` | `6be17e661759` | 2026-12-16 | Buffy | 0 | ancestor of main |
| `docs/stale-proof-flags-2026-12-16` | `b595d1e94966` | 2026-12-16 | Buffy | 0 | ancestor of main |
| `ci/nightly-upkeep-2026-12-16` | `a6babd21eaf8` | 2026-12-16 | Buffy | 0 | ancestor of main |
| `docs/daily-model-limit-2026-12-16` | `8940c42253a7` | 2026-12-16 | Buffy | 0 | ancestor of main |
| `docs/rules-from-casey-2026-12-16` | `f46ae990983e` | 2026-12-16 | Buffy | 0 | ancestor of main |
| `docs/scratch-todo-and-idle-pages-2026-12-16` | `43a5b8ddc971` | 2026-12-16 | bo | 0 | ancestor of main |
| `docs/point-to-docs-repo-2026-12-16` | `d5f02332a3d1` | 2026-12-16 | Buffy B | 0 | ancestor of main |
| `docs/recovery-logs-2026-12-16` | `62daf77e3ec2` | 2026-12-16 | AskKim | 0 | ancestor of main |
| `chore/screenshot-cleanup-2026-12-16` | `da33cca6a603` | 2026-12-16 | Buffy | 0 | ancestor of main |
| `backup/screenshots-before-cleanup-2026-12-16` | `a2bed0189cd2` | 2026-12-16 | askkim-merge-train[bot] | 0 | ancestor of main |
| `docs/lesson-11-poll-files-2026-12-16` | `eb91dcb0af20` | 2026-12-16 | AskKim | 0 | ancestor of main |
| `freebuff/d3111cc142fa1318e337b90e` | `714e9727c84d` | 2026-12-16 | Buffy | 0 | ancestor of main |
| `walk/module-seams-2026-12-16` | `f196fcd8d61d` | 2026-12-16 | Buffy | 0 | ancestor of main |
| `docs/data-dictionary-2026-12-16` | `a587effa0cde` | 2026-12-16 | Bo | 0 | ancestor of main |
| `job-13-qr-handoff` | `bcc6b3f6f081` | 2026-12-16 | Bo | 0 | ancestor of main |
| `fix/share-card-qr-words` | `dbf4bba85073` | 2026-12-16 | Bo | 0 | ancestor of main |
| `job-10-delete-restore-counts` | `0af19f8e5115` | 2026-12-16 | Buffy | 0 | ancestor of main |
| `fix/slow-save-loaded-store` | `d7ca5a2cc62c` | 2026-12-16 | Bo | 0 | ancestor of main |
| `job-15-check-cost` | `79d7d5c51c6d` | 2026-12-16 | Buffy | 0 | ancestor of main |
| `job-8-network-and-full-storage` | `55d1537f5a0c` | 2026-12-16 | Bo | 0 | ancestor of main |
| `job-16-cheap-check` | `c9f0aee27956` | 2026-12-16 | Buffy | 0 | ancestor of main |
| `job-23-one-thing-two-names` | `a3760a732a89` | 2026-12-16 | AskKim | 0 | ancestor of main |
| `docs/windows-order-rebuild-2026-12-16` | `8118b6c94cb3` | 2026-12-16 | Bo | 0 | ancestor of main |
| `docs/misc-bridge-2026-12-16` | `d3b243d3b84c` | 2026-12-16 | Bo | 0 | ancestor of main |
| `docs/release-walk-at-tip-2026-12-15` | `aac08853b097` | 2026-12-16 | Casey | 0 | ancestor of main |
| `docs/tag-readiness-truth-2026-12-15` | `1d66a57cfa25` | 2026-12-16 | Casey | 0 | ancestor of main |
| `fix/audit-tail-2026-12-15` | `d180297d95ee` | 2026-12-16 | Casey | 0 | ancestor of main |
| `docs/low-end-onboarding-2026-12-15` | `fcde6d38c12e` | 2026-12-16 | Casey | 0 | ancestor of main |
| `fix/evans-stale-claims-2026-12-15` | `876f5bdde5a5` | 2026-12-15 | Casey | 0 | ancestor of main |
| `fix/device-words-and-memo-2026-12-15` | `9179a27d092a` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/backup-banner-direction-2026-12-15` | `fd046b44aecd` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/update-check-stale-2026-12-15` | `4fe1efd18806` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/admin-button-in-header-2026-12-15` | `52559300eb11` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/stud-fee-anchored-to-breeding-2026-12-15` | `d517309dc2d8` | 2026-12-15 | Casey | 0 | ancestor of main |
| `fix/about-in-plain-words-2026-12-15` | `399d835c09ee` | 2026-12-15 | Casey | 0 | ancestor of main |
| `fix/first-run-holds-everywhere-2026-12-15` | `297c7e1faa31` | 2026-12-15 | Casey | 0 | ancestor of main |
| `fix/notice-never-covers-header-2026-12-15` | `a72d4a4358de` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/device-check-plain-2026-12-15` | `e98036318090` | 2026-12-15 | Casey | 0 | ancestor of main |
| `fix/import-preview-clarity-2026-12-15` | `a98f882a01c6` | 2026-12-15 | Casey | 0 | ancestor of main |
| `fix/clock-warning-words-2026-12-15` | `926bada4f020` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/contrast-misses-2026-12-15` | `1937816cf847` | 2026-12-15 | Casey | 0 | ancestor of main |
| `fix/empty-state-fails-2026-12-15` | `d3e68e89c8ae` | 2026-12-15 | Casey | 0 | ancestor of main |
| `docs/two-tab-real-windows-2026-12-15` | `3262fe449372` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `docs/sample-remove-proof-2026-12-15` | `b856ec808453` | 2026-12-15 | Casey | 0 | ancestor of main |
| `wire/casey-install-hint-2026-12-15` | `2fe84a72278f` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `docs/record-sample-chooser-2026-12-15` | `7758251ffce4` | 2026-12-15 | Casey | 0 | ancestor of main |
| `fix/explore-more-chooser` | `de51563ea7ac` | 2026-12-15 | Casey | 0 | ancestor of main |
| `test/inbreeding-phone-2026-12-15` | `8e62ef192d2c` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `wire/casey-2026-12-15` | `560f13ad174c` | 2026-12-15 | Casey | 0 | ancestor of main |
| `fix/header-offline-1024` | `dda0552ca12c` | 2026-12-15 | Casey | 0 | ancestor of main |
| `fix/next-open-row-i` | `c6dc2ec5fa2f` | 2026-12-15 | Casey | 0 | ancestor of main |
| `fix/parent-missing-wording-2026-12-14` | `ed0dffceb451` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/next-open-row-h` | `2d6d26dae635` | 2026-12-15 | Casey | 0 | ancestor of main |
| `v3-bar-recheck-2026-12-14` | `f5c4eff50fa8` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/two-tab-photos` | `bee160912505` | 2026-12-15 | Casey | 0 | ancestor of main |
| `docs/close-tonight-2026-12-14` | `501c1e0caf26` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/next-open-row-g` | `ca3c10f00f7d` | 2026-12-15 | Casey | 0 | ancestor of main |
| `fix/next-open-row-f` | `293b5d6816a5` | 2026-12-15 | Casey | 0 | ancestor of main |
| `freebuff/548c9e2e944c9a1d4d3a336a` | `4fe747632fdc` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `freebuff/1cbba776c6b896609b4b30cf` | `97ccfffcc127` | 2026-12-15 | Buffy B | 0 | ancestor of main |
| `freebuff/9eff2abc985d475c6cf47d7e` | `9b870f745b49` | 2026-12-15 | Bo | 0 | merge-only tip |
| `freebuff/8ba98f9bc7f28e7f75061f15` | `d0ac9a27791f` | 2026-12-15 | AskKim | 0 | ancestor of main |
| `freebuff/d22dbb5a3ea1db88b1d9cc19` | `dfe7729d9971` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `freebuff/922d914d0edc9d6a80470fa3` | `6fb3d3b4d2fe` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `freebuff/3925724e33a83eda60dc0db7` | `9a354ef805e3` | 2026-12-15 | Buffy B | 0 | ancestor of main |
| `freebuff/a9fa99fbf7c69711b36fce4f` | `791f2d092a35` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `freebuff/35bd0958b8409838d6857fde` | `af15ee5573a3` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `freebuff/6b38ffd1b0270708fe55e783` | `2690689c2ff6` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `freebuff/64196dfe54b34dbd10fe0201` | `71ffc9f13b71` | 2026-12-15 | Bo | 0 | ancestor of main |
| `freebuff/f605b31a7dbca16af0c44f17` | `a0c857a2aeae` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `freebuff/24f845e9c2bb266b34a7ce70` | `df09747182b4` | 2026-12-15 | AskKim | 0 | ancestor of main |
| `fix/next-open-row-e` | `025f0adfcf27` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/next-open-row-d` | `4a7d63747e08` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/two-tab-notice` | `fcc300d84d97` | 2026-12-15 | Codebuff | 0 | ancestor of main |
| `fix/next-open-row` | `89bdae7524fc` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `docs/close-c20-2026-12-14` | `1fe85e4cdd97` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/next-open-row-c` | `f57495f1a578` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/next-open-row-b` | `796e18f76958` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `regression-walk-desktop-2026-12-14` | `9c0a1b4d825c` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `docs/close-stale-rows-2026-12-14` | `ba2bdb15a6f3` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/wizard-scroll-spacing` | `5a8ebc474861` | 2026-12-15 | Codebuff | 0 | ancestor of main |
| `regression-walk-2026-12-14` | `fb85bd7c273f` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/breed-warning-form` | `3f00c82b3199` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `docs/reregister-2026-12-14` | `78a6a9889986` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/pedigree-phone-order` | `d6fda2db4c37` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/pedigree-phone-fit` | `533a4e076cf0` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `freebuff/8b75ddd35f83d1f07dbc1a3c` | `993a33c67824` | 2026-12-15 | AskKim | 0 | ancestor of main |
| `fix/explore-more-one-species` | `f76d354a3f90` | 2026-12-15 | Codebuff | 0 | ancestor of main |
| `fix/wire-append-ref` | `c2f2fe70eea6` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/backup-directions-refusals` | `c4fddf8cb542` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `docs/tag-readiness-2026-12-14` | `96e4d32667dc` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `freebuff/1c19e3a6bef12560cf92fe73` | `066cadb51c0e` | 2026-12-15 | Buffy B | 0 | ancestor of main |
| `finding-storage-cleared` | `b4dcd264805c` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/archived-empty-words` | `0f81ea932044` | 2026-12-15 | Codebuff | 0 | ancestor of main |
| `docs/decisions-2026-12-14` | `b689d1f84792` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `perf/entry-chunk-room-372` | `4bf9dd3590c9` | 2026-12-15 | Freebuff | 0 | ancestor of main |
| `fix/kit-double-count` | `3e1d763ee160` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `tag-walk-2026-12-14` | `22054b9fc026` | 2026-12-15 | Buffy | 0 | ancestor of main |
| `fix/import-counts-true` | `e5d7195e74c9` | 2026-12-14 | Buffy | 0 | ancestor of main |
| `audit-sweep-2026-12-14` | `1ab7c930b530` | 2026-12-14 | Buffy | 0 | ancestor of main |
| `freebuff/b3e8d40e8eb690ad93302099` | `ea9403756bf2` | 2026-12-14 | AskKim | 0 | ancestor of main |
| `finding-import-receipt-words` | `25e6f0a738bc` | 2026-12-14 | Buffy | 0 | ancestor of main |
| `measure/keeper-build-2026-12-14` | `0aaabedf10e3` | 2026-12-14 | Buffy | 0 | ancestor of main |
| `release-walk-2026-12-14` | `1beac618c8a8` | 2026-12-14 | Codebuff | 0 | ancestor of main |
| `fix/sample-count-gap` | `acf61fbb99f0` | 2026-12-14 | Buffy | 0 | ancestor of main |
| `fix/f10-5-pedigree-counts` | `b019c7c63209` | 2026-12-14 | Codebuff | 0 | ancestor of main |
| `fix/f10-4-breed-default` | `f557953db290` | 2026-12-14 | Buffy | 0 | ancestor of main |
| `measure/sample-row-counts` | `480bec80269b` | 2026-12-14 | Buffy | 0 | ancestor of main |
| `freebuff/f10-7-import-counts` | `6279d84bd6d7` | 2026-12-14 | Buffy | 0 | ancestor of main |
| `fix/f10-2-share-htm` | `ef77befffe90` | 2026-12-14 | Codebuff | 0 | ancestor of main |
| `fix/f10-3-settings-section-name` | `33929b6a9834` | 2026-12-14 | Buffy | 0 | ancestor of main |
| `freebuff/8a9de0a57801455a709cde40` | `60e95028dd59` | 2026-12-14 | Codebuff | 0 | ancestor of main |
| `freebuff/bd5e3cc098e2cd80baf888fc` | `362b199ba25c` | 2026-12-14 | Buffy | 0 | ancestor of main |
| `freebuff/f95d167b79fdef589d0128da` | `84ea0dfdc7f6` | 2026-12-14 | AskKim | 0 | ancestor of main |
| `freebuff/802aa3797a2fa136339e78f0` | `4ddeb1214d15` | 2026-12-14 | Buffy | 0 | ancestor of main |
| `freebuff/0b498950ca2290b2438afa9d` | `d4e9fce66f2a` | 2026-12-14 | AskKim | 0 | ancestor of main |
| `docs/keeper-error-messages` | `f8da05d4b407` | 2026-12-14 | Freebuff Agent | 0 | ancestor of main |
| `job4-empty-states-2026-12-14` | `36166f74b102` | 2026-12-14 | Buffy | 0 | ancestor of main |
| `freebuff/offline-readiness-2026-12-14` | `1366a755c0d5` | 2026-12-14 | Buffy | 0 | ancestor of main |
| `freebuff/9cf7cf9805c01d1965093f9b` | `c2b1ed250441` | 2026-12-14 | AskKim | 0 | ancestor of main |
| `freebuff/6a3fffc4dc0f7de3c81ce988` | `ef4d297150c4` | 2026-12-13 | AskKim | 0 | ancestor of main |
| `freebuff/80cd5dbe2c4d09391aa966e5` | `82131c7bce4c` | 2026-12-12 | AskKim | 0 | ancestor of main |
| `freebuff/4eb2af66f8630c3c33951087` | `9e915ba18c2b` | 2026-12-12 | github-actions[bot] | 0 | ancestor of main |
| `freebuff/d3fa31dd308ebacd5a5e7d8c` | `720d7e2d91b4` | 2026-12-11 | AskKim | 0 | ancestor of main |
| `freebuff/b0eff1fc8f80527de81211e3` | `4420518c36ae` | 2026-12-11 | AskKim | 0 | ancestor of main |
| `freebuff/314fb836f8f0b8ff14e75cba` | `9a8a1b93cddc` | 2026-12-11 | AskKim | 0 | ancestor of main |
| `freebuff/aa50237efd0741dc93c418c6` | `22f2dd303b9d` | 2026-12-11 | AskKim | 0 | ancestor of main |
| `freebuff/05576909022f61b09ed15d2a` | `33d06254bdc8` | 2026-12-11 | AskKim | 0 | ancestor of main |
| `freebuff/5ad2aa1483a6c9f258a904ba` | `4c9b47d74167` | 2026-12-11 | AskKim | 0 | ancestor of main |
| `freebuff/57610749981f785306caf637` | `a790e93358b8` | 2026-12-10 | AskKim | 0 | ancestor of main |
| `freebuff/41d21ccbfb9ee80d0ea913e7` | `80f2019064a6` | 2026-12-02 | AskKim | 0 | ancestor of main |

### LANDED-EQUIVALENT (81)

| Branch | Tip SHA | Tip date (UTC) | Author | Commits main lacks | Carrying main commit |
| --- | --- | --- | --- | --- | --- |
| `failed-1798055666045-9a705bc79` | `9a705bc79d74` | 2026-12-23 | Bo | 1 | `5616933ac` fix(settings): give checkboxes a 44 px hit area and make jump labels m |
| `failed-1798030097483-d0dad11` | `d0dad112b166` | 2026-12-23 | Bo | 1 | `9965e1f3c` docs(calendar-walk): add Calendar screen look job at 390 and 1280 (CAL |
| `failed-1798027009027-4322e3a` | `4322e3aa9365` | 2026-12-23 | Bo | 1 | `9965e1f3c` docs(calendar-walk): add Calendar screen look job at 390 and 1280 (CAL |
| `failed-1798026823981-7ef62f7` | `7ef62f7e841b` | 2026-12-23 | Buffy | 1 | `be94e33d7` docs(shape-36): backup mid-stress walk on 9e4082854 |
| `failed-1798018762365-6cebf79` | `6cebf7923bc2` | 2026-12-23 | Buffy | 1 | `ac1470be6` docs(shape-34): add time-zone walk page, screenshots and index rows |
| `failed-1798009051234-70e32b5` | `70e32b55bae9` | 2026-12-23 | Freebuff | 1 | `1b7b82dc8` fix(a11y): keep min-w target floors in the high-zoom reset (A11Y-TARGE |
| `failed-1797981855728-be8ece03d` | `be8ece03dd00` | 2026-12-22 | Buffy | 1 | `a10c3c0c6` Gate service worker precache install on Manual Offline Mode |
| `dependabot/github_actions/actions/checkout-7` | `277a4af09ee4` | 2026-12-22 | dependabot[bot] | 1 | `39cd4fb43` chore(deps): bump actions/checkout from 4 to 7 |
| `failed-1797962829138-1bcc870ce` | `1bcc870ce805` | 2026-12-22 | AskKim | 1 | `2db96e589` SHAPE-41-FIRE-DRILL-1: backup, wipe, restore fire drill state page |
| `failed-1797962413403-085ce34f6` | `085ce34f60f7` | 2026-12-22 | AskKim | 1 | `2db96e589` SHAPE-41-FIRE-DRILL-1: backup, wipe, restore fire drill state page |
| `failed-1797929642313-394fa70` | `394fa7094179` | 2026-12-22 | Buffy | 1 | `77421fcea` docs(rules): align four AGENTS.md rule conflicts to the rule pages |
| `failed-1797927577135-1dd557a97` | `1dd557a97bce` | 2026-12-22 | Bo | 1 | `86d8dfcaf` docs(findings): record WALK-TASKS-1 keeper walk, fixes and screenshots |
| `failed-1797899862206-e39b251` | `e39b2515f7a6` | 2026-12-22 | Buffy | 1 | `7f812cde3` refactor(imports): B3 sweep relative engine and feature imports |
| `failed-1797898430253-ee71365d3` | `ee71365d3a42` | 2026-12-22 | Buffy | 1 | `95a972642` perf(boot): lazy-load calendar export in boot |
| `queue-halfwrite-fix` | `6d4213de3c50` | 2026-12-21 | Buffy | 1 | `94113ca66` docs(state): name sweepOrphanedOpfsTmpOnBoot as the OPFS log emitter |
| `failed-1797872252046-0ce9dee` | `0ce9dee60efd` | 2026-12-21 | dana | 1 | `a6a2760b7` fix(a11y): arrow keys move through the sample-data removal menu |
| `freebuff/7bfe398231596693a90e7d1b` | `3c21abc6581b` | 2026-12-21 | Buffy | 2 | `a13bf9a6c` docs(restore): record merged-tree keeper boot bytes on state page; `21251d1d9` fix(restore): keep restore verification line visible beside failure ba |
| `failed-1797868385404-34a61e8` | `34a61e837fd8` | 2026-12-21 | AskKim | 1 | `3df9e687f` Drop 12 done or no-longer-needed owner queue rows (HUMAN-QUEUE-TIDY-1  |
| `failed-1797868256722-b5a6c40` | `b5a6c40c5530` | 2026-12-21 | AskKim | 1 | `3df9e687f` Drop 12 done or no-longer-needed owner queue rows (HUMAN-QUEUE-TIDY-1  |
| `failed-1797858796721-6d9173c` | `6d9173c8826b` | 2026-12-21 | Buffy | 1 | `992a968e0` Docs: record ZIP and SQLite restore round trips for Rabbit and Sheep |
| `failed-1797853553687-e398b27` | `e398b277a4eb` | 2026-12-21 | Buffy | 1 | `992a968e0` Docs: record ZIP and SQLite restore round trips for Rabbit and Sheep |
| `failed-1797836799225-c7e2857` | `c7e28570ba4a` | 2026-12-21 | Buffy | 1 | `a43d78947` Hold offline leak (1): no fetch for OCR engine while manual offline |
| `failed-1797824659653-21548eb` | `21548eb333cc` | 2026-12-21 | github-actions[bot] | 1 | `7887f7b9e` feat(import-export): move schema registry footer to Developer screen;  |
| `failed-1797821700000-d7ca844` | `d7ca8448e806` | 2026-12-21 | Buffy | 1 | `23a5c3426` refactor(types): named restore-state and PreviewDocument types |
| `failed-1797822400000-d7ca844` | `d7ca8448e806` | 2026-12-21 | Buffy | 1 | `23a5c3426` refactor(types): named restore-state and PreviewDocument types |
| `failed-1797817669555-b92247f4d` | `b92247f4d919` | 2026-12-21 | AskKim | 1 | `0928ba33e` fix(hub): use plain keeper words on restore inspection card (IMPORT-EX |
| `failed-1797812460657-5963952` | `59639524e906` | 2026-12-21 | Dana (Buffy D) | 1 | `e9fde26ad` refactor: keep R1 duplicate helpers in one shared home and guard them |
| `failed-1797809950343-97589a925` | `97589a925b3e` | 2026-12-20 | AskKim | 1 | `6608b8148` fix(growth): give chart points 44 px touch targets without moving dots |
| `failed-1797786730913-e55f80c` | `e55f80cf10de` | 2026-12-20 | Buffy | 1 | `6a569da87` feat(gates): add verify:done-plan-paths check for [DONE] plan paths (I |
| `failed-1797786362235-82cdb0bd8` | `82cdb0bd821a` | 2026-12-20 | Buffy | 1 | `f123c72b2` docs: add app and shell R7 code review findings page |
| `failed-1797785816663-2a5de44` | `2a5de441214f` | 2026-12-20 | Dana (Buffy D) | 1 | `8078c5876` fix(a11y): keep visible labels on task and care-entry fields |
| `failed-1797782306865-705df77` | `705df77cba84` | 2026-12-20 | Buffy | 1 | `160af4516` fix(health): match wiki species tags by whole name or alias |
| `failed-1797757116998-33208b2` | `c1b8c2a7e761` | 2026-12-20 | Buffy | 3 | `bd716bcd2` docs: add health reference species walk findings; `160af4516` fix(health): match wiki species tags by whole name or alias |
| `failed-1797761333890-55d303560` | `55d3035609b8` | 2026-12-20 | Buffy | 1 | `dc05bba6e` Verify the landing merge itself instead of scanning all history |
| `failed-1797755971699-a04fa304c` | `a04fa304c697` | 2026-12-20 | bo | 1 | `bd716bcd2` docs: add health reference species walk findings |
| `failed-!0-72f7bce9f` | `72f7bce9fbc9` | 2026-12-20 | Buffy B | 1 | `f90eef771` docs(register): add Windows EXE, No breed phone check and Dependabot b |
| `failed-1797749211894-e9ed7426f` | `72f7bce9fbc9` | 2026-12-20 | Buffy B | 1 | `f90eef771` docs(register): add Windows EXE, No breed phone check and Dependabot b |
| `failed-1797705683881-488e1ac` | `488e1ac3b632` | 2026-12-19 | bo | 1 | `3da239027` refactor(plans): read plans from one shared root |
| `failed-1797692190372-172557f` | `172557f831ec` | 2026-12-19 | Buffy | 1 | `bff4fb8d3` docs(findings): add data dictionary fresh-eyes read on 7287f24aa |
| `failed-1797686330356-96695c14b` | `96695c14be3b` | 2026-12-19 | bo | 1 | `969bdc7d9` feat(ci): add monitor-only check for stale generated files |
| `failed-1797612385000-04ae037b7` | `04ae037b7a2f` | 2026-12-18 | AskKim | 1 | `2368906f1` docs(audit): add code evaluation findings |
| `failed-1797612878000-04ae037b7` | `04ae037b7a2f` | 2026-12-18 | AskKim | 1 | `2368906f1` docs(audit): add code evaluation findings |
| `failed-1797612344105-11404e263` | `11404e263b46` | 2026-12-18 | Buffy B | 1 | `378170c03` test(domain): cover backupStatus coverage arms |
| `failed-1797610753000-e013225` | `e0132251159b` | 2026-12-18 | Antigravity | 1 | `2368906f1` docs(audit): add code evaluation findings |
| `failed-1797575283132-2330d7e14` | `22fe8ee451f4` | 2026-12-18 | Buffy | 1 | `8f0e5c4b9` fix(storage): encode native bridge scoped keys for Windows key rule |
| `failed-1797574747303-700b8ac1b` | `56bcd2f6f1b3` | 2026-12-18 | Buffy | 1 | `8f0e5c4b9` fix(storage): encode native bridge scoped keys for Windows key rule |
| `failed-1797568716539-66dc58078` | `077b6c3ceeab` | 2026-12-18 | Buffy | 2 | `c31ed7cba` docs(onboarding): record NEW-USER-ONBOARDING-TIDY-1 findings, state, w |
| `failed-1797567297442-47a52e1f6` | `b57aeb396285` | 2026-12-18 | Buffy | 2 | `c31ed7cba` docs(onboarding): record NEW-USER-ONBOARDING-TIDY-1 findings, state, w; `1f921f318` fix(onboarding): tidy first-run header, labels and shell doors |
| `failed-1797556545115-3c44ea0` | `3c44ea0dfbd7` | 2026-12-18 | Buffy | 1 | `cb2dcc6c1` docs(findings): add herd walk fresh-eyes read |
| `failed-1797550588900-b8ad8fb` | `b8ad8fb9632a` | 2026-12-17 | Buffy | 1 | `d62d60c7f` docs(findings): add kb-refresh fresh-eyes read |
| `failed-1797513218177-d1858b9` | `d1858b9a3c90` | 2026-12-17 | Buffy | 1 | `c6bc23792` Add real tests for app, utils branch and component statement coverage |
| `failed-1797511707187-8f6a2a6` | `8f6a2a68e394` | 2026-12-17 | Buffy | 1 | `c6bc23792` Add real tests for app, utils branch and component statement coverage |
| `failed-1797511978353-8f6a2a6` | `8f6a2a68e394` | 2026-12-17 | Buffy | 1 | `c6bc23792` Add real tests for app, utils branch and component statement coverage |
| `failed-1797510960478-ead403e` | `ead403edf359` | 2026-12-17 | Buffy | 1 | `c6bc23792` Add real tests for app, utils branch and component statement coverage |
| `failed-1797491050493-5875cc7a4` | `5875cc7a4f40` | 2026-12-17 | Buffy | 1 | `6f928951d` docs(findings): add team README fresh-eyes read |
| `failed-1797487703458-caea70237` | `caea7023750c` | 2026-12-17 | Buffy | 1 | `e96d3745d` docs(findings): fresh-eyes read of PLAN_LIFECYCLE |
| `failed-1797468022606-af3a8ed` | `af3a8ed9ff55` | 2026-12-17 | AskKim | 5 | `8b062dbe5` docs(windows-shell): record WIN-PRINT-BOOTS-APP-1, WIN-SAVE-CANCEL-1, ; `533076e3a` fix(windows-shell): CSP, one version source and workflow checks (WIN-C; `a2f8ebee4` fix(windows-shell): Save dialog cancel is a quiet no-op (WIN-SAVE-CANC; `84c5320a4` fix(windows-shell): print window loads a static page and closes (WIN-P |
| `failed-1797367089861-1f0f5dd` | `1f0f5dd26cc1` | 2026-12-15 | Codebuff | 2 | `090c8e731` docs: record the welcome-back door proof and findings; `c49f0b36e` feat: add the welcome-back door to Getting Started |
| `fix/offline-notice-words` | `3313aa47b135` | 2026-12-15 | Buffy | 1 | `357da2c63` fix(offline): say Manual Offline the same way in the pill and the bar |
| `perf/entry-chunk-room-final` | `cbf96516c26d` | 2026-12-15 | Freebuff | 1 | `4bf9dd359` perf(chunks): find 1,251 B for the entry chunk and put both ceilings b |
| `fix/f10-6-doors` | `124098d3cec8` | 2026-12-15 | Buffy | 1 | `27a21fc59` fix(print-preview): name the four export doors for what they do (F10-6 |
| `failed-1797234804244-6379a85` | `6379a85a32a4` | 2026-12-14 | Buffy | 1 | `a8af37a17` docs(red-tests): say which reds are real, which are the machine, and w |
| `failed-1797235452598-6379a85` | `6379a85a32a4` | 2026-12-14 | Buffy | 1 | `a8af37a17` docs(red-tests): say which reds are real, which are the machine, and w |
| `failed-1797173867173-b76d123` | `b76d12319816` | 2026-12-13 | Buffy | 1 | `f5775404a` fix(gate): decide the page exclusions from the build, not the config t |
| `failed-1797173386933-5af885d` | `5af885dcd7f9` | 2026-12-13 | Buffy | 1 | `f5775404a` fix(gate): decide the page exclusions from the build, not the config t |
| `failed-1797156770805-dde575f` | `dde575f18ee1` | 2026-12-13 | AskKim | 1 | `6b7e779c5` fix(herd): refuse a weigh-in with no readable number |
| `failed-1797113785-645d8fd6` | `645d8fd692fd` | 2026-12-12 | Buff | 1 | `18ec15adb` Bring the kindling CSV back in, and make the import speak |
| `failed-1797103517000-279aa35f` | `279aa35fccfb` | 2026-12-12 | AskKim | 1 | `9ad53c574` feat(engine): draft the framework package and guard its exports |
| `failed-1797099897-e2479ef4` | `e2479ef42d56` | 2026-12-12 | AskKim | 1 | `5d0e8423f` Keep a copy of a database the app cannot read |
| `failed-1797098156-23dd5fd1` | `23dd5fd1351d` | 2026-12-12 | AskKim | 1 | `5f36ae33b` Read a workflow id from the hash and name an unknown one |
| `failed-1797092433-1fa08b17` | `1fa08b17795e` | 2026-12-12 | AskKim | 1 | `e5b1f570a` Ask for the weather forecast once and name the kindling units |
| `failed-1797073976176-4f3516b` | `4f3516beab8c` | 2026-12-12 | AskKim | 1 | `f2cac8c7a` feat(pdf): save the pet Birth Certificate as a real .PDF |
| `failed-1797016914000-679b993` | `679b993a37c2` | 2026-12-11 | AskKim | 1 | `0b90d1353` Fold same-day breeding due pills, count every calendar pill once, gate |
| `failed-1796945926109-4fae0e7` | `4fae0e7cb153` | 2026-12-10 | AskKim | 1 | `88ac35b9e` feat(shows): finish the show, leg and calendar split |
| `failed-1796945428143-3d0537f` | `3d0537fc1b0c` | 2026-12-10 | AskKim | 1 | `88ac35b9e` feat(shows): finish the show, leg and calendar split |
| `failed-1796945353862-cd0861b` | `cd0861b7955a` | 2026-12-10 | AskKim | 1 | `88ac35b9e` feat(shows): finish the show, leg and calendar split |
| `failed-1796890053445-2605a30` | `2605a307c7bd` | 2026-12-10 | AskKim | 1 | `e7fe3a3c7` test(components): close the async error toast coverage row |
| `failed-1796889775055-8700bed` | `8700bed1909d` | 2026-12-10 | AskKim | 1 | `0b3e29f4f` test(utils): close the lazy route boundary coverage row |
| `failed-1796889677656-fe2a310` | `fe2a3108f8a4` | 2026-12-10 | AskKim | 1 | `0b3e29f4f` test(utils): close the lazy route boundary coverage row |
| `failed-1796884255253-99af2d6` | `99af2d68ccb6` | 2026-12-10 | AskKim | 1 | `79e9e14f2` test(storage): close the opfsNamespaceAndCanary coverage row |
| `failed-1796879838358-faaeb35` | `faaeb35448a5` | 2026-12-10 | AskKim | 1 | `390995371` test(hooks): exercise every species selector on two species |

### OPEN WORK (174)

| Branch | Tip SHA | Tip date (UTC) | Author | Commits main lacks | Tip subject |
| --- | --- | --- | --- | --- | --- |
| `freebuff/91263f0aa3b962e2f8bfd190` | `05566ba74d9a` | 2026-12-24 | AskKim | 1 | docs(preflight): regression-audit run 4 — flag one HIGH red-main Clear All test  |
| `queue-1798097393829-05566ba` | `05566ba74d9a` | 2026-12-24 | AskKim | 1 | docs(preflight): regression-audit run 4 — flag one HIGH red-main Clear All test  |
| `queue-1798097372649-84ddeeb` | `84ddeeb7c9cd` | 2026-12-24 | Buffy | 1 | refactor(domain): reuse engine formatUtcStamp in calendar export |
| `failed-1798096687868-52be0ad` | `52be0addadcf` | 2026-12-24 | Freebuff | 1 | test(suggestions): confirm Clear All in the two older captured-ideas tests |
| `spaghetti/shared-modal-footer-2026-12-24` | `98fa6d5edbe2` | 2026-12-24 | Bo | 3 | refactor(ui): extract shared RecordField for record form fields |
| `spaghetti/breeding-bindings-split-2026-12-24` | `0f9be28b064d` | 2026-12-24 | Buffy | 2 | fix(tests): repair stale unit tests and re-pin the boot lock |
| `failed-1798095474001-5953a85` | `5953a85ab556` | 2026-12-24 | Buffy | 1 | refactor(domain): reuse engine formatUtcStamp in calendar export |
| `spaghetti/workspace-store-split-2026-12-24` | `f6355914fb5f` | 2026-12-24 | Buffy | 1 | refactor(store): split useWorkspaceStore into job modules |
| `spaghetti/settings-sync-split-2026-12-24` | `a339d27e239b` | 2026-12-24 | Buffy | 1 | Merge remote-tracking branch 'origin/main' into spaghetti/settings-sync-split-20 |
| `spaghetti/merge-duplicate-helpers-2026-12-24` | `749a19e30000` | 2026-12-24 | Buffy B | 1 | refactor: merge identical duplicate helpers into shared homes |
| `failed-1798094313504-ecf18df` | `ecf18dfde7ef` | 2026-12-24 | Freebuff | 2 | Merge remote-tracking branch 'origin/main' into freebuff/5b191143934b3b196c58d92 |
| `spaghetti/type-only-cycles-2026-12-24` | `bf43588ed1e8` | 2026-12-24 | Buffy | 1 | refactor(hooks): move shared breeding types into a leaf module |
| `failed-1798088726155-e9781c89c` | `e9781c89cf23` | 2026-12-24 | Bo | 1 | refactor(ui): extract shared DialogFooter for eight modal footers |
| `failed-1798072630076-c7afb462b` | `c7afb462b233` | 2026-12-24 | AskKim | 3 | chore: regenerate KNOWLEDGE_BASE after merging main |
| `backup/nightly-upkeep-state` | `db7404b1f5d9` | 2026-12-23 | github-actions[bot] | 1 | chore(nightly-upkeep): state for 2026-12-23 |
| `failed-1798040189965-9584a7e` | `9584a7ec68ef` | 2026-12-23 | Buffy | 1 | BACKUP-COPY-RESTORE-1 copy: avoid vault word in keeper copy |
| `failed-1798036946367-a624231` | `a6242316c4a2` | 2026-12-23 | Buffy | 1 | BACKUP-COPY-RESTORE-1 row 1: open a downloaded Backup Copy from Local Backups |
| `failed-1798036819003-9aeef45` | `9aeef454c1bd` | 2026-12-23 | Buffy | 1 | BACKUP-COPY-RESTORE-1 row 1: open a downloaded Backup Copy from Local Backups |
| `failed-1798031578982-ef2e5eb` | `ef2e5ebfd8ce` | 2026-12-23 | Buffy | 1 | docs(owner-register): add 64 open calls from 2026-12-23 page |
| `failed-1798016608833-2703a91` | `2703a91fea2a` | 2026-12-23 | Buffy | 1 | fix(storage): one pre-upgrade backup per old DB and clear stale swap on readable |
| `failed-1798012659855-01956db` | `01956db05f17` | 2026-12-23 | Buffy | 1 | fix(backup): hold app update while a backup write is in flight |
| `dependabot/npm_and_yarn/dev-dependencies-1dd2d6f479` | `4d01c009505e` | 2026-12-22 | dependabot[bot] | 1 | chore(deps): bump the dev-dependencies group across 1 directory with 9 updates |
| `failed-1797954495682-8882250` | `88822505e37b` | 2026-12-22 | Buffy | 1 | Merge remote-tracking branch 'origin/main' |
| `failed-1797954328522-4ee8a26` | `4ee8a26af774` | 2026-12-22 | Buffy | 1 | fix(backup-check): name the health issues in the restore preview (HEALTH-ISSUE-N |
| `failed-1797934974962-e15d2cc` | `e15d2cc332ff` | 2026-12-22 | Buffy | 1 | chore(gates): remove verify:import-copy (GATE-WEIGHT-1) |
| `failed-1797934847540-ec68e0d` | `ec68e0d79279` | 2026-12-22 | Buffy | 1 | chore(gates): remove verify:import-copy (GATE-WEIGHT-1) |
| `failed-1797933827917-c1f4e97e0` | `c1f4e97e053b` | 2026-12-22 | Buffy D | 1 | fix(copy): plain keeper error messages for ERROR-MESSAGES-FIX-2 |
| `failed-1797933145539-e7eca1b5d` | `e7eca1b5d55c` | 2026-12-22 | Buffy D | 1 | fix(copy): plain keeper error messages for ERROR-MESSAGES-FIX-2 |
| `failed-1797929914791-237cc5bb3` | `237cc5bb37fa` | 2026-12-22 | Bo | 1 | docs(agent): fix landing authority and live wake route |
| `freebuff/b3c6b27ae53bdf5af06a258c` | `4cc913d644d7` | 2026-12-22 | Buffy | 1 | docs(budget): record dev preview precache at 133 entries |
| `queue-tidy-resubmit2` | `0a83509f707d` | 2026-12-21 | Buffy | 1 | chore(register): tidy owner queue — split decisions into topic groups, merge sea |
| `queue-tidy-resubmit` | `77bc14c5d45d` | 2026-12-21 | Buffy | 1 | chore(register): tidy owner queue — split decisions into topic groups, merge sea |
| `failed-1797864252156-7e24bebae` | `69930b0b5944` | 2026-12-21 | Buffy | 2 | chore(register): tidy owner queue — split decisions into topic groups, merge sea |
| `failed-1797870018160-29fae7c` | `29fae7cae98a` | 2026-12-21 | AskKim | 1 | feat(evans): register the Evans XML import entry (EVANS-READER-1 part 2 row 1) |
| `failed-1797868083684-512410e` | `512410e3fd43` | 2026-12-21 | AskKim | 1 | Drop 12 done or no-longer-needed owner queue rows (HUMAN-QUEUE-TIDY-1 H1) |
| `failed-1797867860213-5a66fd8` | `5a66fd86cf3c` | 2026-12-21 | AskKim | 1 | Drop 12 done or no-longer-needed owner queue rows (HUMAN-QUEUE-TIDY-1 H1) |
| `failed-1797863986919-6060d6fdb` | `6060d6fdb47f` | 2026-12-21 | Buffy | 1 | docs(fresh-eyes): half-write tab-close walk read (10 hold, 1 break) |
| `failed-1797863152668-45800ada8` | `45800ada8349` | 2026-12-21 | Buffy | 1 | docs(fresh-eyes): half-write tab-close walk read (10 hold, 1 break) |
| `failed-1797860097847-481a68b` | `481a68b532c2` | 2026-12-21 | Buffy | 1 | test(r8): share Google Calendar jsonResponse helper (row 23) |
| `failed-1797853677569-26daeb4` | `26daeb4a6934` | 2026-12-21 | Buffy | 1 | Merge remote-tracking branch 'origin/main' into HEAD |
| `failed-1797853393636-2a6beb0` | `2a6beb0ded9b` | 2026-12-21 | Buffy | 1 | fix(wire): WIRE-DO-NOT-REPEAT-FIX-1 — correction entry for merged 05:10 dana ent |
| `failed-1797851268019-3b419c0` | `3b419c0fc53c` | 2026-12-21 | Dana (Buffy D) | 1 | docs(wire): record W1-P7-CLOSE-1 re-check on cde112892 |
| `freebuff/half-write-notice-1` | `902985778d6f` | 2026-12-21 | Buffy | 1 | feat(store): add cut-off save, import and backup notices |
| `failed-1797847947765-5da6e80f1` | `5da6e80f1264` | 2026-12-21 | Buffy | 1 | Merge remote-tracking branch 'origin/main' into queue-1797845246681-aa8fd5408 |
| `failed-1797846468484-89f27b77d` | `89f27b77dd29` | 2026-12-21 | Buffy | 1 | refactor(native): share engine toUint8Array and record R8 rows 12 and 26 |
| `failed-1797845831610-8cc2b5e87` | `8cc2b5e87819` | 2026-12-21 | Buffy | 1 | Merge remote-tracking branch 'origin/main' into queue-1797845246681-aa8fd5408 |
| `failed-1797845246681-aa8fd5408` | `aa8fd5408f41` | 2026-12-21 | Buffy | 1 | Merge remote-tracking branch 'origin/main' into queue-1797844985949-ca97ab275 |
| `failed-1797844985949-ca97ab275` | `ca97ab275f0f` | 2026-12-21 | Buffy | 1 | Merge remote-tracking branch 'origin/main' into queue-1797844218211-1b8c2d7d0 |
| `failed-1797844218211-1b8c2d7d0` | `1b8c2d7d02c8` | 2026-12-21 | Buffy | 1 | Merge R8 duplicate rows 7, 8 and 9 |
| `failed-1797843968297-1ff9d97e2` | `1ff9d97e2cd4` | 2026-12-21 | Buffy | 1 | Merge remote-tracking branch 'origin/main' into queue-1797843796597-f075b7581 |
| `failed-1797843240643-456cdabb9` | `f075b7581e41` | 2026-12-21 | Buffy | 1 | Merge remote-tracking branch 'origin/main' into queue-1797843120801-08fe79129 |
| `failed-1797843796597-f075b7581` | `f075b7581e41` | 2026-12-21 | Buffy | 1 | Merge remote-tracking branch 'origin/main' into queue-1797843120801-08fe79129 |
| `failed-1797842935237-f4955f470` | `75d67a47b453` | 2026-12-21 | Buffy | 1 | Merge remote-tracking branch 'origin/main' into queue-1797842733833-215954b3c |
| `failed-1797842733833-215954b3c` | `f4955f47030f` | 2026-12-21 | Buffy | 1 | Merge remote-tracking branch 'origin/main' into queue-1797842733833-215954b3c |
| `failed-1797833367398-1478bfb` | `1478bfbd3a5b` | 2026-12-21 | Buffy | 1 | docs(wire): record W1 merge-hash correction (W1-MERGE-HASH-WIRE-1) |
| `failed-1797830000000-d6bf4fa` | `d6bf4fa60e5f` | 2026-12-21 | Buffy | 2 | fix(merge): add merge=ours for REMAINING_WORK.md |
| `failed-1797823200000-f948136` | `f948136663ce` | 2026-12-21 | Buffy | 1 | feat(features): close section 4 feature barrel gaps |
| `failed-1797823250000-f948136` | `f948136663ce` | 2026-12-21 | Buffy | 1 | feat(features): close section 4 feature barrel gaps |
| `failed-1797823300000-f948136` | `f948136663ce` | 2026-12-21 | Buffy | 1 | feat(features): close section 4 feature barrel gaps |
| `failed-1797824000000-f948136` | `f948136663ce` | 2026-12-21 | Buffy | 1 | feat(features): close section 4 feature barrel gaps |
| `failed-1797823830381-a52fc177a` | `a52fc177ac75` | 2026-12-21 | AskKim | 1 | fix(hub): move schema registry to Developer screen and name matched photos on me |
| `failed-1797823403922-84dc829` | `84dc829972ca` | 2026-12-21 | Buffy | 1 | fix(imports): name PDF, Excel and Word files at the CSV reader |
| `failed-1797822982702-653ae1203` | `653ae1203a71` | 2026-12-21 | AskKim | 1 | fix(hub): move schema registry to Developer screen and name matched photos on me |
| `failed-1797813551440-235e0ea` | `235e0ea8926e` | 2026-12-21 | Dana (Buffy D) | 1 | refactor: keep R1 duplicate helpers in one shared home and guard them |
| `failed-1797805549841-777c9676e` | `777c9676ef43` | 2026-12-20 | Codebuff | 1 | fix(tests): fix the eight red tests after offline and zoom changes |
| `failed-1797805048302-42319d679` | `42319d679c1b` | 2026-12-20 | Codebuff | 1 | fix(tests): fix the eight red tests after offline and zoom changes |
| `failed-1797790415183-220edde7f` | `220edde7f5fa` | 2026-12-20 | Buffy | 1 | docs(findings): rescue R2, R3 and R4 review pages from failed branches |
| `failed-1797785538359-b5b9118` | `b5b91180322d` | 2026-12-20 | Dana (Buffy D) | 1 | fix(a11y): give task, care and birth-date fields visible labels |
| `failed-1797785144264-f22ca9b` | `f22ca9bbf49b` | 2026-12-20 | Dana (Buffy D) | 1 | Merge remote-tracking branch 'origin/main' into queue-kindling-chore |
| `failed-1797784464948-4a181fe` | `4a181fe1e30b` | 2026-12-20 | Dana (Buffy D) | 1 | fix(tasks): close expected kindling chore when a litter is saved |
| `failed-1797700000000-43a921281` | `43a92128198a` | 2026-12-20 | Dana (Buffy D) | 1 | docs(prompt): replace master prompt Plan Lifecycle bullet |
| `failed-1797775449304-d634b8ab0` | `d634b8ab0bb1` | 2026-12-20 | github-actions[bot] | 1 | fix(merge-train): run extraction check for its helper files |
| `tmp-merge-train-pairs-2` | `0c958fff239b` | 2026-12-20 | test | 1 | tmp: pair drain with status-catch and owner hold |
| `tmp-merge-train-pairs-bccb8746e` | `2ef0a8d9461a` | 2026-12-20 | test | 1 | tmp: pair drain with owner hold on queue- and protected paths |
| `failed-1797740254916-fc0e845` | `957e2c13681e` | 2026-12-20 | Freebuff | 3 | chore(bundle): raise dev preview precache ceiling 1 KiB for lazy kindling closer |
| `failed-1797741986319-fc0e845-2` | `957e2c13681e` | 2026-12-20 | Freebuff | 3 | chore(bundle): raise dev preview precache ceiling 1 KiB for lazy kindling closer |
| `failed-1797742398173-fc0e845-3` | `957e2c13681e` | 2026-12-20 | Freebuff | 3 | chore(bundle): raise dev preview precache ceiling 1 KiB for lazy kindling closer |
| `hold/plan-lifecycle-2026-12-20` | `f91fdbe945de` | 2026-12-20 | Dana (Buffy D) | 1 | docs(prompt): replace master prompt Plan Lifecycle bullet |
| `failed-1797761946498-2f054209b` | `2f054209b2ec` | 2026-12-20 | Buffy | 23 | test: extend duplicate-code source check to groups 11-18 |
| `failed-1797761669077-edef170` | `edef1709d3c0` | 2026-12-20 | Buffy | 1 | docs(state): fresh-eyes read of nightly upkeep (NIGHTLY-UPKEEP-READ-1) |
| `failed-1797760858175-ef24de3c9` | `ef24de3c920f` | 2026-12-20 | Codebuff | 3 | merge: include the earlier storage review page commit before landing |
| `failed-1797760514332-d67bd56` | `d67bd563efb8` | 2026-12-20 | Buffy | 1 | docs: add R3 hooks test review findings |
| `failed-1797759261701-3c30c97` | `3c30c975f79d` | 2026-12-20 | Codebuff | 1 | docs(findings): add R2 storage chunk optimization review |
| `failed-1797759285854-0cf0cd34a` | `0cf0cd34abfe` | 2026-12-20 | Buffy | 13 | test: extend duplicate-code guard through groups six to ten |
| `failed-1797759174863-db3b44c` | `db3b44cb83f5` | 2026-12-20 | Buffy | 2 | Update R4 screen-tests findings page with the 23-file deletion table |
| `failed-1797757574426-bad3bf144` | `bad3bf1448d5` | 2026-12-20 | Buffy | 6 | test: guard the five R1 duplicate-code singletons |
| `failed-1797756519502-53f94caad` | `53f94caad303` | 2026-12-20 | Buffy | 1 | docs: add R4 screen-tests review findings |
| `failed-1797755136191-98f0d71a3` | `98f0d71a3056` | 2026-12-20 | Buffy | 1 | Merge remote-tracking branch 'origin/main' into freebuff/cd9a7581a83ee2a49e1c239 |
| `failed-1797752783498-628c574` | `628c5740c9d8` | 2026-12-20 | Dana (Buffy D) | 1 | docs(prompt): rewrite master prompt plan lifecycle line (MASTER-PROMPT-LINE-32-1 |
| `failed-1797752255649-e83e845` | `e83e84582b26` | 2026-12-20 | Dana (Buffy D) | 1 | docs(prompt): rewrite master prompt plan lifecycle line (MASTER-PROMPT-LINE-32-1 |
| `failed-!0-4fb8be2a1` | `4fb8be2a14ab` | 2026-12-20 | Dana (Buffy D) | 1 | docs(prompt): rewrite master prompt plan lifecycle line (MASTER-PROMPT-LINE-32-1 |
| `failed-!0-fc94ce18e` | `fc94ce18ef62` | 2026-12-20 | Dana (Buffy D) | 1 | docs(prompt): rewrite master prompt plan lifecycle line (MASTER-PROMPT-LINE-32-1 |
| `failed-!0-0458d0f22` | `0458d0f2244e` | 2026-12-20 | Dana (Buffy D) | 3 | docs(wire): record MASTER-PROMPT-LINE-32-1 after merge |
| `failed-1797749863135-5a330f759` | `5a330f759b66` | 2026-12-20 | Buffy | 2 | fix(a11y): keep visible labels on task and care-entry fields |
| `failed-!c3eb44092` | `c3eb440929c9` | 2026-12-20 | Dana (Buffy D) | 1 | docs(prompt): rewrite master prompt plan lifecycle line (MASTER-PROMPT-LINE-32-1 |
| `failed-1000000000000-c3eb44092` | `c3eb440929c9` | 2026-12-20 | Dana (Buffy D) | 1 | docs(prompt): rewrite master prompt plan lifecycle line (MASTER-PROMPT-LINE-32-1 |
| `failed-1797740308758-a66301060` | `a66301060d0d` | 2026-12-20 | Buffy | 1 | docs(state): fresh-eyes read of job 13 QR handoff (JOB-13-QR-HANDOFF-READ-1) |
| `failed-1797739849375-0fb26a67d` | `0fb26a67dc87` | 2026-12-20 | Buffy | 1 | fix(a11y): give task, care and birth-date fields visible labels |
| `failed-1797739624365-562508384` | `5625083843b7` | 2026-12-20 | Buffy | 1 | docs(state): fresh-eyes read of job 13 QR handoff (JOB-13-QR-HANDOFF-READ-1) |
| `failed-1797737865971-bbeca6ce9` | `bbeca6ce9a7f` | 2026-12-20 | Buffy | 1 | docs(state): fresh-eyes read of job 13 QR handoff (JOB-13-QR-HANDOFF-READ-1) |
| `failed-1797736156137-f27b84a57` | `f27b84a57c77` | 2026-12-20 | Buffy | 1 | docs(state): fix ARCHIVE and doc-index-check facts (ARCHIVE-READ-1) |
| `failed-1797733304232-41206474e` | `41206474ee56` | 2026-12-20 | Buffy | 1 | fix(plans): keep committed queue renders on an empty plans root |
| `failed-1797703321087-bc9db99` | `bc9db994ac4c` | 2026-12-19 | Buffy | 1 | docs: move 45 no-reader pages from A3-5 to buffy (Batch 5) |
| `failed-1797695133961-0c60ee9f9` | `0c60ee9f9d39` | 2026-12-19 | github-actions[bot] | 1 | Merge remote-tracking branch 'origin/main' into queue-1797693811712-81450dd08 |
| `freebuff/8dd42d2a26ddaf95a69dd87a` | `2f7adcc30bec` | 2026-12-19 | Buffy B | 1 | docs(reading-cycle): add fresh-assistant walkthrough state page |
| `failed-1797615146642-e419995` | `e4199957bbd8` | 2026-12-18 | github-actions[bot] | 1 | fix(build): keep release build keeper when DEV_PAGES_REPO is set |
| `failed-1797613867626-cc18c4edb` | `cc18c4edb8ff` | 2026-12-18 | AskKim | 1 | Merge origin/main into freebuff/3c311924696e0d47a12fc350 |
| `failed-1797612012182-76316e9d6` | `76316e9d6456` | 2026-12-18 | AskKim | 1 | Merge origin/main into freebuff/3c311924696e0d47a12fc350 |
| `failed-1797611344841-79ce55163` | `79ce55163b16` | 2026-12-18 | AskKim | 1 | test(domain): cover healthReference backlog edges |
| `freebuff/4e018c9c8363387a4deca2c6` | `d4c463ee8c04` | 2026-12-18 | bo | 2 | chore(plans): release M7 X5 claim |
| `failed-1797561356608-c6a3ec026` | `c6a3ec0261ce` | 2026-12-18 | AskKim | 1 | Calm the Home stack: one merged sample notice, compact backup row, collapsed tie |
| `failed-1797560803614-ba0c63a63` | `ba0c63a636e6` | 2026-12-18 | github-actions[bot] | 2 | Merge remote-tracking branch 'origin/main' into freebuff/3d56f59e483bf1b57191b50 |
| `failed-1797559222331-901c3f1cc` | `901c3f1cc09a` | 2026-12-18 | github-actions[bot] | 1 | feat(admin): add Admin Quick Add on the Add Rabbit Record screen |
| `failed-1797555254357-8f2038c` | `8f2038c0aae1` | 2026-12-18 | Buffy | 1 | Merge remote-tracking branch 'origin/main' into freebuff/76ea3e02d5a6ef96ebe8319 |
| `failed-1797527697826-f4840e9bf` | `f4840e9bffb7` | 2026-12-17 | AskKim | 2 | Merge remote-tracking branch 'origin/main' into freebuff/ae8af607f6c4bbf3fbea2f2 |
| `failed-1797526946390-1fbb42549` | `1fbb42549e7a` | 2026-12-17 | AskKim | 1 | Merge remote-tracking branch 'origin/main' into freebuff/ae8af607f6c4bbf3fbea2f2 |
| `freebuff/322d9227a579a1482bb63702` | `b49f18ff00ca` | 2026-12-17 | github-actions[bot] | 1 | docs(wire): record Gradle 8.14.9 bump and CI evidence |
| `failed-1797525320018-99be4244f` | `99be4244f149` | 2026-12-17 | AskKim | 1 | Merge remote-tracking branch 'origin/main' into freebuff/ae8af607f6c4bbf3fbea2f2 |
| `failed-1797524286873-2d02cff2a` | `2d02cff2a20a` | 2026-12-17 | AskKim | 1 | Merge remote-tracking branch 'origin/main' into freebuff/ae8af607f6c4bbf3fbea2f2 |
| `failed-1797523526671-3d4bbb035` | `3d4bbb0358e5` | 2026-12-17 | AskKim | 1 | Keep the stale-update refresh notice and its words offline |
| `failed-1797518590255-2ef613e` | `2ef613e9b63f` | 2026-12-17 | AskKim | 1 | Merge remote-tracking branch 'origin/main' into docs/staging-rename-2026-12-17 |
| `failed-1797518163259-be0f816` | `be0f816a21d3` | 2026-12-17 | AskKim | 1 | Merge remote-tracking branch 'origin/main' into docs/staging-rename-2026-12-17 |
| `failed-1797489154244-4eb3f8235` | `4eb3f823541f` | 2026-12-17 | Buffy | 1 | docs(findings): fresh-eyes read of WIRE_HOWTO |
| `freebuff/0b7b38448c6638cd3bd5a21d` | `f20594cc7015` | 2026-12-16 | AskKim | 2 | Merge branch 'main' of https://github.com/AskKim/A3-5 into freebuff/0b7b38448c66 |
| `freebuff/b6331b9bc16907b3592bbfae` | `7730ac0eea5b` | 2026-12-16 | AskKim | 1 | docs(lessons): add lesson 10 on the power to look and the bo wire entry |
| `failed-1797425408934-022acf1` | `022acf12d249` | 2026-12-16 | Buffy B | 1 | docs: log lesson 8 recovery-keys decision row |
| `walk/messy-data-2026-12-16` | `8c0096d87f18` | 2026-12-16 | Buffy B | 2 | docs(import): record MESSY-1 fix |
| `check/untested-area-2026-12-16` | `0da777745bf0` | 2026-12-16 | Bo | 2 | docs: record idle job 18 half-backup worker check and wire entry |
| `failed-1797356690189-5eb25f8` | `5eb25f8ed445` | 2026-12-15 | Codebuff | 3 | docs(wire): record BREED-CHORES-MISSING-1 proof and regression test |
| `failed-1797356336034-73cc156` | `73cc156aa68e` | 2026-12-15 | Codebuff | 1 | docs(wire): record BREED-CHORES-MISSING-1 proof and regression test |
| `failed-1797345631077-5b2756b` | `5b2756bf33bc` | 2026-12-15 | Bo | 1 | chore(landing): record bo wire entry and LANDED line for shows fixes |
| `docs/assistant-round-2026-12-15` | `0841b9ce2e9f` | 2026-12-15 | Casey | 1 | docs(rules): add the assistant-round rule page (AR: short close, WO: reply) |
| `fix/merge-button-weights` | `10c2cebec081` | 2026-12-15 | Buffy | 1 | docs(import): record why the merge button names no weights |
| `perf/entry-chunk-room` | `06bdb77dcaf4` | 2026-12-15 | Freebuff | 1 | perf(chunks): take 1,251 B out of the entry chunk, not out of the ceiling |
| `failed-1797248792945-1b464c7` | `1b464c7e5060` | 2026-12-14 | AskKim | 1 | ask: Bea rules forgetPhoto may sit on HerdScreenStore |
| `failed-1797237252837-bb175b0` | `bb175b0e87a3` | 2026-12-14 | AskKim | 1 | wire(bea): rule the heap seed as a restored .JSON, not a visible importer |
| `failed-1797236923603-2ac15e1` | `2ac15e10cee1` | 2026-12-14 | AskKim | 1 | wire(bea): rule the heap seed as a restored .JSON, not a visible importer |
| `failed-1797218912096-ddaaf4d` | `ddaaf4d667b6` | 2026-12-14 | AskKim | 1 | Give the controllerchange test a page that booted under a worker |
| `failed-1797217669387-5ff6ad8` | `5ff6ad855ec0` | 2026-12-14 | AskKim | 1 | Point the pedigree tests at the five-generation floor |
| `bo-capabilities` | `85bac6f05ad7` | 2026-12-13 | AskKim | 1 | docs(agent): what Buffy can do without spending an agent hour |
| `failed-1797185538119-7bfdafa` | `7bfdafafe2a9` | 2026-12-13 | Freebuff agent | 1 | merge origin/main and keep the pedigree wire entry on top |
| `failed-1797185550603-a19e47a` | `a19e47a6aefb` | 2026-12-13 | Buffy | 2 | Merge commit '09b25aa88206ca23e683518a938a0643351ae619' into docs/walk-kit |
| `failed-1797185202449-c83dc12` | `c83dc12bb94d` | 2026-12-13 | Freebuff agent | 1 | knowledge: regenerate after the merge |
| `failed-1797174786868-2df7169` | `2df71695fa55` | 2026-12-13 | AskKim | 1 | feat(gates): add the hands-off list so two chats never lose work on one file |
| `failed-1797156386586-9045ee1` | `9045ee12ba84` | 2026-12-13 | AskKim | 1 | fix(herd): refuse a weigh-in with no readable number |
| `failed-1797155995939-9dd1528` | `9dd152847a7a` | 2026-12-13 | AskKim | 2 | Merge branch 'main' of https://github.com/AskKim/A3-5 into freebuff/5ba94021548c |
| `failed-1797155489714-d7193ae` | `d7193ae49da8` | 2026-12-13 | AskKim | 2 | Merge branch 'main' of https://github.com/AskKim/A3-5 into freebuff/5ba94021548c |
| `failed-1797154823716-ed24e09` | `ed24e09b06d4` | 2026-12-13 | AskKim | 1 | Merge branch 'main' of https://github.com/AskKim/A3-5 into freebuff/5ba94021548c |
| `failed-1797153769659-bca31f3` | `bca31f335ba7` | 2026-12-13 | Freebuff agent | 3 | chore(merge): rebuild the renders the landing merge left stale |
| `failed-1797154069477-bca31f3` | `bca31f335ba7` | 2026-12-13 | Freebuff agent | 3 | chore(merge): rebuild the renders the landing merge left stale |
| `docs/handoff-and-titles` | `f28eb4ce23c1` | 2026-12-13 | AskKim | 5 | fix(agent): match a deferred-split name as a whole phrase |
| `team/state-of-play` | `0c0f25a04fdd` | 2026-12-12 | AskKim | 1 | Add the team folder: state of play for teammates and their agents |
| `failed-1797117766000-a75228519` | `c8caf912310a` | 2026-12-12 | AskKim | 3 | Record the ultrasound due-date sentence at both widths |
| `failed-1797117374000-a75228519` | `a75228519259` | 2026-12-12 | AskKim | 2 | Record the kindling dialog stays open and the fields my run could not reach |
| `failed-1797117143000-baf844964` | `baf844964f81` | 2026-12-12 | AskKim | 1 | One shared check for every due date |
| `failed-1797111495-f1dcaa1b` | `f1dcaa1b94a5` | 2026-12-12 | AskKim | 1 | Put the precache ceiling back and fit the kindling card under it |
| `failed-1797110972-c0022744` | `c00227445626` | 2026-12-12 | AskKim | 1 | Put the precache ceiling back and fit the kindling card under it |
| `failed-1797109592-13418159` | `1341815983cd` | 2026-12-12 | AskKim | 1 | Let the kindling history leave the app as a spreadsheet |
| `failed-1797102078-359e70c7` | `359e70c74c99` | 2026-12-12 | AskKim | 1 | Merge remote-tracking branch 'origin/main' into freebuff/8cceda3c4e9ac06fbb7d44f |
| `failed-1797101262000-d43a4994` | `d43a4994cc42` | 2026-12-12 | t | 1 | docs(plans): survey which flags every animal count honours |
| `failed-1797100847-82458abf` | `82458abfd1f3` | 2026-12-12 | AskKim | 1 | chore(plans): close the dogfood survey and free the storage order |
| `failed-1797100247-286b9811` | `286b98116ad3` | 2026-12-12 | AskKim | 1 | Say what a Junior Kit is under the offspring list |
| `failed-1797098843-76f5125c` | `76f5125c6d24` | 2026-12-12 | AskKim | 1 | Remove the phone header drop-down that covered every screen |
| `failed-1797096328-8a605164` | `8a605164b1ec` | 2026-12-12 | AskKim | 3 | Give back bytes and drop a keyboard trap from the tab pass |
| `failed-1797096109-411cb74f` | `411cb74f80fe` | 2026-12-12 | AskKim | 2 | Give the Admin page a real anchor target |
| `failed-1797095858-1abb00af` | `1abb00afd257` | 2026-12-12 | AskKim | 1 | Fold the backlog audit note behind one readable line |
| `failed-1797026520000-5918cfc3` | `5918cfc3f141` | 2026-12-11 | AskKim | 1 | Merge branch 'main' of https://github.com/AskKim/A3-5 into freebuff/b1bd829b6220 |
| `failed-1797026000000-ff7e4add` | `ff7e4add20a6` | 2026-12-11 | AskKim | 1 | test(coverage): repair the six stale breeding tests and record the floor on main |
| `failed-1797012475681-379b89b` | `379b89b9a7b7` | 2026-12-11 | AskKim | 1 | test(bench): follow the queue the screen builds, not a pinned five |
| `failed-1796948075751-170453d` | `170453d68b86` | 2026-12-11 | AskKim | 1 | Merge main: the dev-repo preflight already landed there |
| `failed-1796947821476-c5a0443` | `c5a04437ab92` | 2026-12-11 | AskKim | 1 | Check dev-repo push permission before the copy |
| `failed-1796914215225-b9e0c6c` | `b9e0c6c95365` | 2026-12-10 | AskKim | 1 | chore(plans): release the quiet coverage storage claim |
| `AskKim-patch-1` | `51c8be6af812` | 2026-12-09 | AskKim | 1 | Add workflow to clean up failed branches |
| `failed-1796791294452-cec8a49` | `cec8a4944ee1` | 2026-12-09 | AskKim | 1 | Cut pre-V3 Vitest overhead and decouple routine slices from coverage |

### STALE (0)

None.
