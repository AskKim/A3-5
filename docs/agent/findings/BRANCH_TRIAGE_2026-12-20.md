SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Remote branch triage — 2026-12-20

**Last-Edited Timestamp:** 2026-12-20
**Job:** report-only triage of the remote branches of `AskKim/A3-5` for deletion decisions. Report only: no branch deleted, renamed or pushed; no source, test, gate, ceiling, budget, master prompt or deploy file changed.
**Base:** fresh `origin/main` from `AskKim/A3-5`, `8603d41d8d8111e93a66ffeddabc450303a64b42` (`8603d41d8`), fetched 2026-12-20 19:17 UTC.
**Rule:** nobody deletes a branch without Kim's word. This page gives the evidence; it is not a deletion list.

## PART 1 — FOR HUMANS

There were **340 remote branch refs** under `refs/remotes/origin/*` right after the fetch, including `main`; that is 339 branches other than `main`. The snapshot was taken on 2026-12-20 at about 19:17 UTC. The 7-day line is 2026-12-13 19:22 UTC.

| Group | Count | What it means |
| --- | ---: | --- |
| Merged into `main` already | 170 non-main branches | No commit that `main` does not have. This total is 103 other branches (table below) plus 67 landed leftovers (their own group below). |
| Landed leftovers (`queue-*`, `freebuff/*`, `failed-*`) | 67 | These refs are already in `main`; 66 distinct commits, with one pair of refs on the same commit. |
| Stale with unique work older than 7 days | 53 | Has commits `main` does not have; the newest of them is before 2026-12-13 19:22 UTC. |
| Unique work newer than 7 days | 116 | Has commits `main` does not have; the newest of them is on or after 2026-12-13 19:22 UTC. |
| Refs that cannot be handled normally | 7 named odd refs + main + duplicates (21 refs in total) | No ref is over GitHub's 255-byte length limit today. The odd ones are `main` (protected, cannot be deleted), 5 names with `!`, 2 malformed `failed-` ids, 4 merge-only tips and duplicate refs that share one commit. |

### Commands run

```bash
git fetch origin '+refs/heads/*:refs/remotes/origin/*' --prune
git for-each-ref --format='%(refname:short) %(objectname) %(committerdate:unix) %(committerdate:iso-strict) %(subject)' refs/remotes/origin
git merge-base --is-ancestor <ref-sha> origin/main        # merged check
git log --format=%ct%x09%H%x09%P%x09%s origin/main..<ref-sha>  # newest unique commit
git diff --name-only $(git merge-base origin/main <ref-sha>) <ref-sha>  # files the branch changes
git check-ref-format --branch <name>
```

The count is taken from the fetched `refs/remotes/origin/*` refs. A live check with `git ls-remote --heads origin` a few minutes later showed 339 heads: the temporary `queue-1797794488034-420028e` branch, created and deleted by the Merge Train during the measurement, was still in the fetch snapshot. It appears in the newer-than-7-days table because it was present at the time of measurement.

## PART 2 — FOR AI / DEVELOPERS

### Group 1 — Merged into `main` already (103 branches; 170 merged non-main branches with group 2)

Every branch below has no commit that `main` (`8603d41d8`) does not have (`git merge-base --is-ancestor` exits 0). The 67 `queue-*`, `freebuff/*` and `failed-*` merged refs are listed in group 2 and are not repeated here.

| Branch | Tip commit | Tip commit date (UTC) |
| --- | --- | --- |
| `audit-sweep-2026-12-14` | `1ab7c930b5306eaca1ab4635a28f557076c5ec2c` | 2026-12-14 |
| `backup/screenshots-before-cleanup-2026-12-16` | `a2bed0189cd2ec8a38f7f032ddbb933c55a43291` | 2026-12-16 |
| `chore/screenshot-cleanup-2026-12-16` | `da33cca6a603a6a1ef53027ea47582d47e1c5826` | 2026-12-16 |
| `ci/doc-index-check-2026-12-17` | `91f143fc37d392880047aa6ae5aed498ab9b9acc` | 2026-12-17 |
| `ci/nightly-upkeep-2026-12-16` | `a6babd21eaf827f454c813503e7146fb807fd575` | 2026-12-16 |
| `ci/weekly-doc-sweep-2026-12-17` | `370bab4acaed1977440c64afd0ba626727f11b87` | 2026-12-17 |
| `docs/close-c20-2026-12-14` | `1fe85e4cdd978ebf82fed3fbdbd2209f0ba67a7c` | 2026-12-15 |
| `docs/close-stale-rows-2026-12-14` | `ba2bdb15a6f3665a394722c825f4c520a067063d` | 2026-12-15 |
| `docs/close-tonight-2026-12-14` | `501c1e0caf26ba027abf9d55d0c311b4defa55a3` | 2026-12-15 |
| `docs/daily-model-limit-2026-12-16` | `8940c42253a7f5ab09347df2b61ee3e5ae21ccc7` | 2026-12-16 |
| `docs/data-dictionary-2026-12-16` | `a587effa0cdeb749f7c5e7f6dd55c2e85dbae466` | 2026-12-16 |
| `docs/decisions-2026-12-14` | `b689d1f8479261367c7babbb636e22b8cf315e68` | 2026-12-15 |
| `docs/failed-branch-rescue-2026-12-16` | `4e9cebe557155df68f2001db0e1891f00fb21bf7` | 2026-12-17 |
| `docs/keeper-error-messages` | `f8da05d4b407489c46de2a82cd5d7ff38c1ce534` | 2026-12-14 |
| `docs/lesson-11-poll-files-2026-12-16` | `eb91dcb0af208069ad8e51c44377a55f5f65e10d` | 2026-12-16 |
| `docs/low-end-onboarding-2026-12-15` | `fcde6d38c12e5850fb7843d1d28b39b7ad137466` | 2026-12-16 |
| `docs/misc-bridge-2026-12-16` | `d3b243d3b84c8e93d31f3649558303ef4e28c305` | 2026-12-16 |
| `docs/point-to-docs-repo-2026-12-16` | `d5f02332a3d129ee2db7d536103d90821a77697d` | 2026-12-16 |
| `docs/quarantine-branch-pile-2026-12-16` | `8a8f766b6321d3548b9bee4b1a463a32670d14b3` | 2026-12-16 |
| `docs/record-sample-chooser-2026-12-15` | `7758251ffce4e5c485aa278b8873613743e911d1` | 2026-12-15 |
| `docs/recovery-logs-2026-12-16` | `62daf77e3ec226c1200a1dd87e8633f803cd13ed` | 2026-12-16 |
| `docs/release-walk-at-tip-2026-12-15` | `aac08853b097d091a74f5297b4ac74bddc1fe625` | 2026-12-16 |
| `docs/reregister-2026-12-14` | `78a6a9889986bd40824b65314e696dac722255ab` | 2026-12-15 |
| `docs/rules-from-casey-2026-12-16` | `f46ae990983e36d5f65b6e1fc2e41aa982ef415d` | 2026-12-16 |
| `docs/sample-remove-proof-2026-12-15` | `b856ec8084539dd6ed99d602c7f8ff36faadd487` | 2026-12-15 |
| `docs/scratch-todo-and-idle-pages-2026-12-16` | `43a5b8ddc97116fca78913c38e8b4707cc2a3b39` | 2026-12-16 |
| `docs/stale-proof-flags-2026-12-16` | `b595d1e94966bd24ccf1ef4e235e94638fba96af` | 2026-12-16 |
| `docs/tag-readiness-2026-12-14` | `96e4d32667dc33c0456e996c730043eb94e0db76` | 2026-12-15 |
| `docs/tag-readiness-size-reading-2026-12-16` | `6be17e66175949be98df4d2cdfda16422da5fc7b` | 2026-12-16 |
| `docs/tag-readiness-truth-2026-12-15` | `1d66a57cfa256da5f63d9840f731b1cc6857b166` | 2026-12-16 |
| `docs/two-tab-real-windows-2026-12-15` | `3262fe4493725ee2657b92e24a769263479cfa09` | 2026-12-15 |
| `docs/windows-order-rebuild-2026-12-16` | `8118b6c94cb3bde88202a5d188c96899fc5ad1c1` | 2026-12-16 |
| `feat/admin-quick-add-1` | `4e055956441b058ecd6475ff5008ad6266e9cd34` | 2026-12-18 |
| `finding-import-receipt-words` | `25e6f0a738bcb2dc9cecb2a5c84c9538fa945e21` | 2026-12-14 |
| `finding-storage-cleared` | `b4dcd264805cde241c15233b5bbc1536ed16861a` | 2026-12-15 |
| `fix/about-in-plain-words-2026-12-15` | `399d835c09ee009319ab6619e5759f8bf87053e7` | 2026-12-15 |
| `fix/admin-button-in-header-2026-12-15` | `52559300eb1123a38bf4bf6d17cb1be93d16356a` | 2026-12-15 |
| `fix/archived-empty-words` | `0f81ea932044a87dda41e46eed25014d18c32f86` | 2026-12-15 |
| `fix/audit-tail-2026-12-15` | `d180297d95ee5720ca48432f62127639d72146b9` | 2026-12-16 |
| `fix/backup-banner-direction-2026-12-15` | `fd046b44aecd581da102132e3f48540caf083c15` | 2026-12-15 |
| `fix/backup-directions-refusals` | `c4fddf8cb542e3a8b71a264db93a037e624ace8e` | 2026-12-15 |
| `fix/breed-warning-form` | `3f00c82b3199261d366ee6a583d3dc80410ca929` | 2026-12-15 |
| `fix/clock-warning-words-2026-12-15` | `926bada4f020925c56541895af6ddf141e15c62b` | 2026-12-15 |
| `fix/contrast-misses-2026-12-15` | `1937816cf84752a8910c7d4f82a02c6eb45638b7` | 2026-12-15 |
| `fix/device-check-plain-2026-12-15` | `e980363180905a40b22a24446d3366100d7c115d` | 2026-12-15 |
| `fix/device-words-and-memo-2026-12-15` | `9179a27d092a9ac79cacc8cfd0a9f5d15c6df6e5` | 2026-12-15 |
| `fix/empty-state-fails-2026-12-15` | `d3e68e89c8ae3b25ab63e2477f6f60d052285ed2` | 2026-12-15 |
| `fix/evans-stale-claims-2026-12-15` | `876f5bdde5a564a91c474ff3fb073e29dfb9df5a` | 2026-12-15 |
| `fix/explore-more-chooser` | `de51563ea7ac463d1c8efbe128e607b6304a4555` | 2026-12-15 |
| `fix/explore-more-one-species` | `f76d354a3f90e1b0479b1f8f49754f01afd08512` | 2026-12-15 |
| `fix/f10-2-share-htm` | `ef77befffe90280cce158ccd8555b051cd73281a` | 2026-12-14 |
| `fix/f10-3-settings-section-name` | `33929b6a98342b63f010c0d8fe09698762229eea` | 2026-12-14 |
| `fix/f10-4-breed-default` | `f557953db290158d0496776d09a8808aaef831f2` | 2026-12-14 |
| `fix/f10-5-pedigree-counts` | `b019c7c63209115708bffce097dd0f14231a0dad` | 2026-12-14 |
| `fix/first-run-holds-everywhere-2026-12-15` | `297c7e1faa3107ff064da35a00b3425c9b4765af` | 2026-12-15 |
| `fix/header-offline-1024` | `dda0552ca12c969623abc8c766b9a724220e67fc` | 2026-12-15 |
| `fix/import-counts-true` | `e5d7195e74c942281ac155cba886374887a0b5cd` | 2026-12-14 |
| `fix/import-preview-clarity-2026-12-15` | `a98f882a01c6212d94c53c3bb22b87aa4ffe83d6` | 2026-12-15 |
| `fix/kit-double-count` | `3e1d763ee1601e2f55330280bb7269cfe79d1948` | 2026-12-15 |
| `fix/next-open-row` | `89bdae7524fc21dddcf139d3234a06206b46aabf` | 2026-12-15 |
| `fix/next-open-row-b` | `796e18f769589d851c858b9ed388654e667cfcb2` | 2026-12-15 |
| `fix/next-open-row-c` | `f57495f1a578325d1d6d73635f8ab6ce7e999391` | 2026-12-15 |
| `fix/next-open-row-d` | `4a7d63747e081d33e12485afe9cdd31b592a3fc4` | 2026-12-15 |
| `fix/next-open-row-e` | `025f0adfcf27d98a7684be083d6d5b429080bbc0` | 2026-12-15 |
| `fix/next-open-row-f` | `293b5d6816a57edf9ce01672af3c9390e2453947` | 2026-12-15 |
| `fix/next-open-row-g` | `ca3c10f00f7d1cce48fef8d17833f93f9231fdd8` | 2026-12-15 |
| `fix/next-open-row-h` | `2d6d26dae63500784600f589af8ddcef801d80c4` | 2026-12-15 |
| `fix/next-open-row-i` | `c6dc2ec5fa2f3f5d359b6bb6fe8d1bb1e37d058c` | 2026-12-15 |
| `fix/notice-never-covers-header-2026-12-15` | `a72d4a4358de27bcb2417f4ab89ef7a4d93854ba` | 2026-12-15 |
| `fix/parent-missing-wording-2026-12-14` | `ed0dffceb45124d88b5b9563012aa1cfe9b43b38` | 2026-12-15 |
| `fix/pedigree-phone-fit` | `533a4e076cf0d65f26fe41ce8ca864ced8c3525e` | 2026-12-15 |
| `fix/pedigree-phone-order` | `d6fda2db4c37d24449d6bcfe4061a9772874990d` | 2026-12-15 |
| `fix/queue-retrigger-on-online-2026-12-17` | `a08b54135c7efe126f9956770804c2330929b3d8` | 2026-12-17 |
| `fix/sample-count-gap` | `acf61fbb99f0076f5906fe78046688f32fe4929d` | 2026-12-14 |
| `fix/share-card-qr-words` | `dbf4bba85073ff4974221155f67fc582a87bbe1b` | 2026-12-16 |
| `fix/slow-save-loaded-store` | `d7ca5a2cc62ce782ff9f2a5e463fdf5a8c3611c0` | 2026-12-16 |
| `fix/stud-fee-anchored-to-breeding-2026-12-15` | `d517309dc2d8c8fa51bf235911b99ecb736ff642` | 2026-12-15 |
| `fix/two-tab-notice` | `fcc300d84d97c55f56ef6ee228cf8dc4d392a818` | 2026-12-15 |
| `fix/two-tab-photos` | `bee16091250591bb29288b561ecde0be46f49f73` | 2026-12-15 |
| `fix/update-check-stale-2026-12-15` | `4fe1efd188067ef914a76365a63bbfd19f385162` | 2026-12-15 |
| `fix/wire-append-ref` | `c2f2fe70eea6d9b64bf99b94ea21569e5ecc115e` | 2026-12-15 |
| `fix/wizard-scroll-spacing` | `5a8ebc47486106223061b8b5c8dc6ee9fa865729` | 2026-12-15 |
| `job-10-delete-restore-counts` | `0af19f8e51159f4928dbd7e09d2c5667c35eb8fc` | 2026-12-16 |
| `job-13-qr-handoff` | `bcc6b3f6f081fac0ae6414d57ccb93b8d7d08316` | 2026-12-16 |
| `job-15-check-cost` | `79d7d5c51c6d6868705d560c93ea1d90f47f6855` | 2026-12-16 |
| `job-16-cheap-check` | `c9f0aee279560cac7dc178910a3b667ca451fe85` | 2026-12-16 |
| `job-23-one-thing-two-names` | `a3760a732a893ec75fa36d5ba597cfdcfa1583af` | 2026-12-16 |
| `job-46-network-cut-mid-save` | `f4570ae557cc1476974c0b5448b0da798350ca3a` | 2026-12-17 |
| `job-8-network-and-full-storage` | `55d1537f5a0c8c1f0799ffd57544cbd5129fe5f0` | 2026-12-16 |
| `job4-empty-states-2026-12-14` | `36166f74b10225ef855ea80dde6224e42466584c` | 2026-12-14 |
| `measure/keeper-build-2026-12-14` | `0aaabedf10e3c6f4053a5c3b98ee687daf8b7938` | 2026-12-14 |
| `measure/sample-row-counts` | `480bec80269b5aed1e777ab856dea1731155c76b` | 2026-12-14 |
| `perf/entry-chunk-room-372` | `4bf9dd3590c99d5f7dbed2eb6e4710c5d8747eb6` | 2026-12-15 |
| `regression-walk-2026-12-14` | `fb85bd7c273f21be8bb710c366f488919333160b` | 2026-12-15 |
| `regression-walk-desktop-2026-12-14` | `9c0a1b4d825c9b505efa067e5e13136bf79e8477` | 2026-12-15 |
| `release-walk-2026-12-14` | `1beac618c8a8bde5b8bf26b21c4d43c70da278af` | 2026-12-14 |
| `tag-walk-2026-12-14` | `22054b9fc026cca400c91aa6b03fd3a0a2bae034` | 2026-12-15 |
| `test/inbreeding-phone-2026-12-15` | `8e62ef192d2c3e07e8d3f483eb0b355c5693d102` | 2026-12-15 |
| `v3-bar-recheck-2026-12-14` | `f5c4eff50fa8d8c803b5dc20dc29681746de29a4` | 2026-12-15 |
| `walk/module-seams-2026-12-16` | `f196fcd8d61d22009eb0ae452b030b493dbac3f1` | 2026-12-16 |
| `wire/casey-2026-12-15` | `560f13ad174caeca1102bfdb3f3e0d6c18eede28` | 2026-12-15 |
| `wire/casey-install-hint-2026-12-15` | `2fe84a72278fcfa39c70ac5d8926a5fbf9247732` | 2026-12-15 |
| `wo/f14-external-importer-parse-signal` | `641497c0ea8fe3b432c8385902e9de276865b592` | 2026-12-17 |

### Group 2 — Landed leftovers (67 refs: 66 distinct commits)

These are `queue-*`, `freebuff/*` or `failed-*` refs whose commits are all in `main`. One pair shares a commit: `failed-0-9458dbc` and `failed-1797753038858-9458dbc` both point at `9458dbc75c11836f96727e47845df8c8315cc796`. Several other refs outside this group also share one commit; see group 5.

| Ref | Commit | Newest commit date (UTC) |
| --- | --- | --- |
| `failed-0-9458dbc` | `9458dbc75c11836f96727e47845df8c8315cc796` | 2026-12-20 |
| `failed-1797739265077-2f5ca505c` | `2f5ca505cd1be09db021edf781314f79e8699a4b` | 2026-12-20 |
| `failed-1797739950000-923acac` | `923acac3b9f93e1c0e472491b46da42aad1e34a8` | 2026-12-20 |
| `failed-1797753038858-9458dbc` | `9458dbc75c11836f96727e47845df8c8315cc796` | 2026-12-20 |
| `failed-1797753752073-fe6cba2` | `fe6cba2bced8308f573267c68187d5d6ffa188ee` | 2026-12-20 |
| `failed-1797777307245-ca155d2c5` | `ca155d2c5ff4f851d031681085d7515e1279a6d4` | 2026-12-20 |
| `failed-1797777701639-daaa4945e` | `daaa4945e195c488978257812f39082f96f1348f` | 2026-12-20 |
| `freebuff/05576909022f61b09ed15d2a` | `33d06254bdc86b33ed259a7773749ef9eecbc019` | 2026-12-11 |
| `freebuff/08b3b8e42e78ef9fa24f09f5` | `a1defa69cc7fbd8b3bab16f03e2a7df255685eb1` | 2026-12-20 |
| `freebuff/0a323531fb4b84ba2a42b938` | `15579810ecda10d56035bb76566d057f39449d4c` | 2026-12-18 |
| `freebuff/0b498950ca2290b2438afa9d` | `d4e9fce66f2ad82985cfc8e09979fdaf968f1bee` | 2026-12-14 |
| `freebuff/1c19e3a6bef12560cf92fe73` | `066cadb51c0ec585b4102f3a5c4e7f3fba9e854c` | 2026-12-15 |
| `freebuff/1cbba776c6b896609b4b30cf` | `97ccfffcc1273e500285091e4f66340ec1c5c8e6` | 2026-12-15 |
| `freebuff/24f845e9c2bb266b34a7ce70` | `df09747182b40488d112ad1e0dbcb6dcbb2e943c` | 2026-12-15 |
| `freebuff/30083b3fbfdd3bbb08ade591` | `03b2d76b7a535ba72083c34c8615ef21743033da` | 2026-12-18 |
| `freebuff/314fb836f8f0b8ff14e75cba` | `9a8a1b93cddc5486bb4dcf39808e50087e32fb27` | 2026-12-11 |
| `freebuff/35bd0958b8409838d6857fde` | `af15ee5573a3f9e053f35a8a1a5576fc9fee22dd` | 2026-12-15 |
| `freebuff/3925724e33a83eda60dc0db7` | `9a354ef805e3c64ab501a4f896675b6b0b4acb74` | 2026-12-15 |
| `freebuff/3b5533a631abf80f32dca4f3` | `3037348dda108cb1fa4afcc84ad6c21dd3305824` | 2026-12-17 |
| `freebuff/41d21ccbfb9ee80d0ea913e7` | `80f2019064a64e3bfda5c280af74a0fa6560df4d` | 2026-12-02 |
| `freebuff/4eb2af66f8630c3c33951087` | `9e915ba18c2b60de5e423f367b7d38df84c018a5` | 2026-12-12 |
| `freebuff/4effa6a4f8f0f4203f608929` | `1ed8428c644246197d42a2a1e52bd52a58b0ecd4` | 2026-12-16 |
| `freebuff/548c9e2e944c9a1d4d3a336a` | `4fe747632fdc4ca30c123baa1d1f51790c214afc` | 2026-12-15 |
| `freebuff/57610749981f785306caf637` | `a790e93358b8c2efccc72cc07dd08afe0c3a0eb7` | 2026-12-10 |
| `freebuff/5ad2aa1483a6c9f258a904ba` | `4c9b47d74167fbab84222ae11ae68e486eb272bc` | 2026-12-11 |
| `freebuff/64196dfe54b34dbd10fe0201` | `71ffc9f13b71fad447fd18c8acf4a763c9d8764f` | 2026-12-15 |
| `freebuff/6a3fffc4dc0f7de3c81ce988` | `ef4d297150c4cb8860ed82a6cafb91daae4fd1da` | 2026-12-13 |
| `freebuff/6b38ffd1b0270708fe55e783` | `2690689c2ff6c4b8ffbe100755bd00a3df49f236` | 2026-12-15 |
| `freebuff/6c41a22de95cc7748aebb01a` | `fa95139b38f3a21997bd73df94620a16b0bee4f8` | 2026-12-17 |
| `freebuff/6e17cdf2217a771b9c599c6b` | `56ea1304261b7cb7fd0a128125e999e4b1ed5578` | 2026-12-18 |
| `freebuff/6e6556792824666586a4026e` | `9b3fb3294796876dad5172a4f58a994c5c7e77b4` | 2026-12-18 |
| `freebuff/802aa3797a2fa136339e78f0` | `4ddeb1214d15fcdba18f78575b21d77e1b7fc756` | 2026-12-14 |
| `freebuff/80cd5dbe2c4d09391aa966e5` | `82131c7bce4c9010c7f240fe122c897dd4ca73ff` | 2026-12-12 |
| `freebuff/8a9de0a57801455a709cde40` | `60e95028dd59fc43f2e84807f1c83c60d0150660` | 2026-12-14 |
| `freebuff/8b75ddd35f83d1f07dbc1a3c` | `993a33c678240025ca2060a6ed68c5092a37c687` | 2026-12-15 |
| `freebuff/8ba98f9bc7f28e7f75061f15` | `d0ac9a27791f8697abc874c3cc1fc0db58421c67` | 2026-12-15 |
| `freebuff/8cf9b5ede951a48b50443728` | `e97b7066ccd494e0e57f2fc5d66544d24d6bbb62` | 2026-12-19 |
| `freebuff/8f304e48099e7fbd027afa81` | `fd68300d6584708738d9a513b3490c80e5d10023` | 2026-12-17 |
| `freebuff/922d914d0edc9d6a80470fa3` | `6fb3d3b4d2fef527db396bc840437b29189f24b0` | 2026-12-15 |
| `freebuff/936944802a14be451558ab1c` | `49b9987be9523ed24862966253cd5a4c595f0a58` | 2026-12-18 |
| `freebuff/9cf7cf9805c01d1965093f9b` | `c2b1ed250441cb1d10979105b6a48d95295e45b1` | 2026-12-14 |
| `freebuff/a1205c721a1f0efcbb32e81e` | `9b04f2efb72e58f9c5d18fc47484a5cda26b024b` | 2026-12-20 |
| `freebuff/a3e6711558b8a776e1735568` | `f3fe033f2c3a19df5740fac9fa402bc089a9d924` | 2026-12-19 |
| `freebuff/a95666745263605b7690dd6b` | `83d83bfa7fe2c438f6339537ea70032059ca4758` | 2026-12-19 |
| `freebuff/a9fa99fbf7c69711b36fce4f` | `791f2d092a350a5236f3878e482b922929bb1dec` | 2026-12-15 |
| `freebuff/aa50237efd0741dc93c418c6` | `22f2dd303b9d33eabb8b6a04566b2e63f51f67c2` | 2026-12-11 |
| `freebuff/aaa2bb257e276733df65b7c7` | `f54933750dab68e26e821c787e63664a61147db6` | 2026-12-17 |
| `freebuff/b04dc56fff7214a86da69c9a` | `852bc45458dc7108010e8e1e449b69b0c70fe6c6` | 2026-12-18 |
| `freebuff/b099ec94230427a8a1395e30` | `4d443af2e294998deedf05f12427934eaefb8943` | 2026-12-18 |
| `freebuff/b0eff1fc8f80527de81211e3` | `4420518c36aecd14ea63fa1a189c06c2211305e5` | 2026-12-11 |
| `freebuff/b3e8d40e8eb690ad93302099` | `ea9403756bf24c0a7759beec6b5a8f3b692d980d` | 2026-12-14 |
| `freebuff/bd5e3cc098e2cd80baf888fc` | `362b199ba25c3055888e672270b0e3e9634cd189` | 2026-12-14 |
| `freebuff/c13c4a6c7ce963389a881ae3` | `e43f20cb2a06c4dda0ae842854920104ebc5e1e6` | 2026-12-18 |
| `freebuff/c5b9fcf3dcd0c36bdc0d78ff` | `ce014ecdcf3de95ecfeafd2891ddceecfaaf7b88` | 2026-12-20 |
| `freebuff/c77667a905c6825311be4cb5` | `736f9fcab91692c9ac20844c52387d6efaefc9e0` | 2026-12-18 |
| `freebuff/cf1e8f13bf03a4db7a74e98a` | `80c5940532a4f57cde2af9774b8d2950754e24e8` | 2026-12-18 |
| `freebuff/d22dbb5a3ea1db88b1d9cc19` | `dfe7729d99716a5ba45aaca74e6bf1c6f54ab486` | 2026-12-15 |
| `freebuff/d3111cc142fa1318e337b90e` | `714e9727c84dc27d8e627c07f8aa65a6310bc859` | 2026-12-16 |
| `freebuff/d3fa31dd308ebacd5a5e7d8c` | `720d7e2d91b41c23d7578aa8e2cde14d5b1d0b3a` | 2026-12-11 |
| `freebuff/da5983e813b39022c5d693cc` | `11d881607a17afa5a8dd49ddfb254d9071f0e5ba` | 2026-12-16 |
| `freebuff/ed3411b087e9e735a0d625c9` | `f3f9ca879b28a81cce28dc4d954352a6fc3cda9a` | 2026-12-18 |
| `freebuff/f10-7-import-counts` | `6279d84bd6d7392f6b9aafd1a83b96b1fb1a060d` | 2026-12-14 |
| `freebuff/f3b969fbe2989909e8c9be57` | `0ce2b7f413357ecd03909a761af75f24dc72b8d9` | 2026-12-18 |
| `freebuff/f605b31a7dbca16af0c44f17` | `a0c857a2aeae3c28af47352bf4d930c7e69f70dd` | 2026-12-15 |
| `freebuff/f95d167b79fdef589d0128da` | `84ea0dfdc7f631598f96fda85ab7524e3c8cab80` | 2026-12-14 |
| `freebuff/m8-a3-animal-csv-config` | `e809ba042c9a351401b9b2331232cd5a77db788c` | 2026-12-18 |
| `freebuff/offline-readiness-2026-12-14` | `1366a755c0d58e292335dd44d6e3e851c1d28f6b` | 2026-12-14 |

### Group 3 — Stale with unique work older than 7 days (53 branches)

Newest commit date and SHA are for the newest commit in `origin/main..<branch>`. The sentence says what the work looks like from the newest non-merge commit and the files it changes against the merge base.

| Branch | Newest commit date (UTC) | Commit SHA | What the work looks like |
| --- | --- | --- | --- |
| `bo-capabilities` | 2026-12-13 | `85bac6f05ad7858b06adf9b194064ccd0bcd9b01` | Docs-only change: What Buffy can do without spending an agent hour (1 file in docs). |
| `failed-1797185538119-7bfdafa` | 2026-12-13 | `7bfdafafe2a9e61767e717787183e5dea5a587e7` | Code and docs change: Regenerate after the merge (12 files in docs and src/components). |
| `failed-1797185550603-a19e47a` | 2026-12-13 | `a19e47a6aefb7d86f111829e3129c97f050d9833` | Code and docs change: The three fixed findings as musts, and where a data set can live Adds M8, M9 and M10 for the first-time walk's three worst findings, closes C12 into M10, records the three fixes in the walk doc with what a keeper sees now, and notes that AskKim/registration-samples is private so a walk data set has somewhere to be shelved (10 files in src/components and docs). |
| `failed-1797185202449-c83dc12` | 2026-12-13 | `c83dc12bb94db5add5c1b23712ef533f9b14364d` | Code and docs change: Regenerate after the merge (6 files in docs and repo root files). |
| `failed-1797174786868-2df7169` | 2026-12-13 | `2df71695fa55f427c5253dfc1bd67b5a9db47f6f` | Code and docs change: Add the hands-off list so two chats never lose work on one file (10 files in docs and scripts). |
| `failed-1797173867173-b76d123` | 2026-12-13 | `b76d123198162b10ce9be4af728a834e9b934158` | Code change: Decide the page exclusions from the build, not the config text (4 files in scripts and repo root files). |
| `failed-1797173386933-5af885d` | 2026-12-13 | `5af885dcd7f9b89aa1745469b7de6221b0502b3a` | Code change: Decide the page exclusions from the build, not the config text (4 files in scripts and repo root files). |
| `failed-1797156770805-dde575f` | 2026-12-13 | `dde575f18ee175521ec9549eb8c21df8b58db2b6` | Code change: Refuse a weigh-in with no readable number (5 files in src/components and src/domain). |
| `failed-1797156386586-9045ee1` | 2026-12-13 | `9045ee12ba84ed5a92fbc1b62d9ea8595e5b63db` | Code change: Refuse a weigh-in with no readable number (5 files in src/components and src/domain). |
| `failed-1797155995939-9dd1528` | 2026-12-13 | `9dd152847a7af3582268b43f27879ba49453c8a5` | Code change: Refuse a weigh-in with no readable number (5 files in src/components and src/domain). |
| `failed-1797155489714-d7193ae` | 2026-12-13 | `d7193ae49da81d3349720336a72d3c0828dc432b` | Code change: Refuse a weigh-in with no readable number (3 files in src/components and repo root files). |
| `failed-1797154823716-ed24e09` | 2026-12-13 | `ed24e09b06d4ceb71a72038382bffe069861301b` | Code change: Refuse a weigh-in with no readable number (6 files in src/components and repo root files). |
| `failed-1797153769659-bca31f3` | 2026-12-13 | `bca31f335ba7e8200b4a4920c7b758c94c23f027` | Code and docs change: Rebuild the renders the landing merge left stale (14 files in src/components and docs). |
| `failed-1797154069477-bca31f3` | 2026-12-13 | `bca31f335ba7e8200b4a4920c7b758c94c23f027` | Code and docs change: Rebuild the renders the landing merge left stale (14 files in src/components and docs). |
| `docs/handoff-and-titles` | 2026-12-13 | `f28eb4ce23c11565e60e1313657a4640a7ba367c` | Code and docs change: Match a deferred-split name as a whole phrase (12 files in docs and scripts). |
| `team/state-of-play` | 2026-12-13 | `0c0f25a04fddd3fcd0735012ef68a515188c13f7` | Docs-only change: Add the team folder: state of play for teammates and their agents (5 files in docs). |
| `failed-1797117766000-a75228519` | 2026-12-12 | `c8caf912310af9a2a0ec3979cd61223d06c0f1e6` | Code and docs change: Record the ultrasound due-date sentence at both widths (9 files in repo root files and src/components). |
| `failed-1797117374000-a75228519` | 2026-12-12 | `a7522851925919f4c77ca101ca336d4f513ea8c5` | Code change: Record the kindling dialog stays open and the fields my run could not reach (8 files in repo root files and src/components). |
| `failed-1797117143000-baf844964` | 2026-12-12 | `baf844964f81fb3a5768b6711332674199b01602` | Code change: One shared check for every due date (6 files in src/components and repo root files). |
| `failed-1797113785-645d8fd6` | 2026-12-12 | `645d8fd692fda1cad5ba550d36af8b887cf123a7` | Code and docs change: Bring the kindling CSV back in, and make the import speak (21 files in src/components and src). |
| `failed-1797111495-f1dcaa1b` | 2026-12-12 | `f1dcaa1b94a52a279b0064472f27fd15d3dc547a` | Code change: Put the precache ceiling back and fit the kindling card under it (10 files in src/domain and repo root files). |
| `failed-1797110972-c0022744` | 2026-12-12 | `c002274456267648431b4b7aa31b350e19676f4b` | Code change: Put the precache ceiling back and fit the kindling card under it (7 files in src/domain and repo root files). |
| `failed-1797109592-13418159` | 2026-12-12 | `1341815983cd75defcd9d49074e7c4475e526a50` | Code and docs change: Let the kindling history leave the app as a spreadsheet (9 files in src/domain and docs). |
| `failed-1797103517000-279aa35f` | 2026-12-12 | `279aa35fccfb73e416c8977b863236a7c43ec373` | Code and docs change: Draft the framework package and guard its exports (10 files in docs and scripts). |
| `failed-1797102078-359e70c7` | 2026-12-12 | `359e70c74c990b4d6eccc6ba2807ff844f7d1aa8` | Code and docs change: Say when the database driver will not start (19 files in src/engine and docs). |
| `failed-1797101262000-d43a4994` | 2026-12-12 | `d43a4994cc42c19cab0f2f5435c15dea1102e80c` | Code and docs change: Survey which flags every animal count honours (4 files in docs and src/app). |
| `failed-1797100847-82458abf` | 2026-12-12 | `82458abfd1f3fe778478910cc519153ab814097f` | Code and docs change: Close the dogfood survey and free the storage order (6 files in docs and src/app). |
| `failed-1797100247-286b9811` | 2026-12-12 | `286b98116ad3f62270bf9ef783f1b4b5b9ccf18c` | Code and docs change: Say what a Junior Kit is under the offspring list (13 files in docs and src/engine). |
| `failed-1797099897-e2479ef4` | 2026-12-12 | `e2479ef42d563e920cc131b36e94562e28ab394c` | Code and docs change: Keep a copy of a database the app cannot read (8 files in docs and src/engine). |
| `failed-1797098843-76f5125c` | 2026-12-12 | `76f5125c6d24dce70d9445194ab88ea778ea4033` | Code and docs change: Remove the phone header drop-down that covered every screen (16 files in docs and repo root files). |
| `failed-1797098156-23dd5fd1` | 2026-12-12 | `23dd5fd1351dde9398e7d546d8f895fee91848a7` | Code and docs change: Read a workflow id from the hash and name an unknown one (10 files in src/components and docs). |
| `failed-1797096328-8a605164` | 2026-12-12 | `8a605164b1ec9d755f47d8e66f7915f782302b3f` | Code and docs change: Give back bytes and drop a keyboard trap from the tab pass (9 files in src/components and docs). |
| `failed-1797096109-411cb74f` | 2026-12-12 | `411cb74f80fe3a26c0506a4499c6cb2a4f5e55ef` | Code and docs change: Give the Admin page a real anchor target (6 files in docs and src/components). |
| `failed-1797095858-1abb00af` | 2026-12-12 | `1abb00afd257ed9ce0bf461fed6bf930109f39fb` | Code and docs change: Fold the backlog audit note behind one readable line (5 files in docs and repo root files). |
| `failed-1797092433-1fa08b17` | 2026-12-12 | `1fa08b17795eccaf2bcbcf19243018b0c5b76c2d` | Code and docs change: Ask for the weather forecast once and name the kindling units (11 files in src/components and docs). |
| `failed-1797073976176-4f3516b` | 2026-12-12 | `4f3516beab8c1dd3ed90262876452585e138fdda` | Code change: Save the pet Birth Certificate as a real .PDF (10 files in src/domain and src/app). |
| `failed-1797026520000-5918cfc3` | 2026-12-11 | `5918cfc3f14151daaf8ae628f9a61f33cfe872db` | Code change: Keep the developer console and the hide-module helper out of the precache (4 files in repo root files and src). |
| `failed-1797026000000-ff7e4add` | 2026-12-11 | `ff7e4add20a6158a60df1ba1a3e9dce3f5a87f13` | Code and docs change: Repair the six stale breeding tests and record the floor on main (4 files in docs and repo root files). |
| `failed-1797016914000-679b993` | 2026-12-11 | `679b993a37c22921c0cc8152b4db8f060c2a86ca` | Code and docs change: Fold same-day breeding due pills, count every calendar pill once, gate shows (7 files in docs and src/components). |
| `failed-1797012475681-379b89b` | 2026-12-11 | `379b89b9a7b77b7c848318d474af13d1bfffb3d5` | Code change: Follow the queue the screen builds, not a pinned five (2 files in repo root files and src/components). |
| `failed-1796948075751-170453d` | 2026-12-11 | `170453d68b86c013a849f8d47be1710ea756aa7a` | Docs and repo files change: Check dev-repo push permission before the copy (1 file in .github). |
| `failed-1796947821476-c5a0443` | 2026-12-11 | `c5a04437ab9222ccfcb183d9fedc50e036c567cf` | Docs and repo files change: Check dev-repo push permission before the copy (2 files in .github). |
| `failed-1796945926109-4fae0e7` | 2026-12-10 | `4fae0e7cb153527dbdb2a9f90e15aac55df2518c` | Code and docs change: Finish the show, leg and calendar split (27 files in src/domain and src/components). |
| `failed-1796945428143-3d0537f` | 2026-12-10 | `3d0537fc1b0c49a73b45d422fa26fc5286cd0921` | Code and docs change: Finish the show, leg and calendar split (26 files in src/domain and src/components). |
| `failed-1796945353862-cd0861b` | 2026-12-10 | `cd0861b7955a39a4d811bf1466e1d83ded907341` | Code and docs change: Finish the show, leg and calendar split (26 files in src/domain and src/components). |
| `failed-1796914215225-b9e0c6c` | 2026-12-10 | `b9e0c6c9536537bc84a0d19e3c02d226389d11ca` | Docs-only change: Release the quiet coverage storage claim (2 files in docs). |
| `failed-1796890053445-2605a30` | 2026-12-10 | `2605a307c7bd66364163f91506bb2f4b829f23da` | Code and docs change: Close the async error toast coverage row (5 files in docs and repo root files). |
| `failed-1796889775055-8700bed` | 2026-12-10 | `8700bed1909dfef86e99ab053f6ff86259e62ccb` | Code and docs change: Close the lazy route boundary coverage row (5 files in docs and repo root files). |
| `failed-1796889677656-fe2a310` | 2026-12-10 | `fe2a3108f8a4573139ee60c06718059ec4eb3ae8` | Code and docs change: Close the lazy route boundary coverage row (5 files in docs and repo root files). |
| `failed-1796884255253-99af2d6` | 2026-12-10 | `99af2d68ccb6b6829d214d56a6b1fa464489a409` | Code and docs change: Close the opfsNamespaceAndCanary coverage row (5 files in docs and repo root files). |
| `failed-1796879838358-faaeb35` | 2026-12-10 | `faaeb35448a51b6da087128b225439b4820b9a55` | Code and docs change: Exercise every species selector on two species (3 files in repo root files and docs). |
| `AskKim-patch-1` | 2026-12-09 | `51c8be6af812f902c9822bb0487561947355915c` | Docs and repo files change: Add workflow to clean up failed branches (1 file in .github). |
| `failed-1796791294452-cec8a49` | 2026-12-09 | `cec8a4944ee149ad2a5ca372fc78ed1a4e058b8c` | Code and docs change: Cut pre-V3 Vitest overhead and decouple routine slices from coverage (24 files in src and docs). |

### Group 4 — Unique work newer than 7 days (116 branches)

| Branch | Newest commit date (UTC) | Commit SHA | What the work looks like |
| --- | --- | --- | --- |
| `queue-1797794488034-420028e` | 2026-12-20 | `420028ecb090751b2948631d957fa2edc048abaa` | Docs-only change: Add screens R5 code review findings page (6 files in docs). |
| `failed-1797790415183-220edde7f` | 2026-12-20 | `220edde7f5fad09821986da5d7076570ab586be9` | Docs-only change: Rescue R2, R3 and R4 review pages from failed branches (8 files in docs). |
| `failed-1797786730913-e55f80c` | 2026-12-20 | `e55f80cf10de83ef7244c8aaf77939203b554edc` | Code and docs change: Add verify:done-plan-paths check for [DONE] plan paths (IDLE-SHAPE-16-1) (5 files in repo root files and scripts). |
| `failed-1797786362235-82cdb0bd8` | 2026-12-20 | `82cdb0bd821ab148aa1c4d7725fb527d0b78ec5f` | Docs-only change: Add app and shell R7 code review findings page (6 files in docs). |
| `failed-1797785816663-2a5de44` | 2026-12-20 | `2a5de441214fdb280dd7f192469b04d5976abaf3` | Code and docs change: Keep visible labels on task and care-entry fields (24 files in docs and src/components). |
| `failed-1797785538359-b5b9118` | 2026-12-20 | `b5b91180322de91b7a40695c0fe09d36d06fb1b1` | Code and docs change: Give task, care and birth-date fields visible labels (25 files in docs and src/components). |
| `failed-1797785144264-f22ca9b` | 2026-12-20 | `f22ca9bbf49b87c155bee8579f4b6e37f78837dc` | Code and docs change: Close expected kindling chore when a litter is saved (9 files in src and repo root files). |
| `dependabot/github_actions/actions/checkout-7` | 2026-12-20 | `cc824289021117aa968dde4b98e104d4489e6270` | Docs and repo files change: Bump actions/checkout from 4 to 7 (1 file in .github). |
| `failed-1797784464948-4a181fe` | 2026-12-20 | `4a181fe1e30bdd45a3800a4d79fdabe4547b3f85` | Code and docs change: Close expected kindling chore when a litter is saved (9 files in src and repo root files). |
| `failed-1797782306865-705df77` | 2026-12-20 | `705df77cba842a274e46af3db6a43c77f3b5bdc7` | Code change: Match wiki species tags by whole name or alias (3 files in src/domain and repo root files). |
| `backup/nightly-upkeep-state` | 2026-12-20 | `1d4eae50c1282befb60c76cced4206c22e4ac8e7` | Docs and repo files change: State for 2026-12-20 (1 file in repo root files). |
| `failed-1797700000000-43a921281` | 2026-12-20 | `43a92128198adda0830a2d0da0c4dc2fbceafd4f` | Docs and repo files change: Replace master prompt Plan Lifecycle bullet (4 files in repo root files and docs). |
| `failed-1797775449304-d634b8ab0` | 2026-12-20 | `d634b8ab0bb1ecaf346b3518c110366b93f2e273` | Code change: Run extraction check for its helper files (3 files in repo root files and scripts). |
| `failed-1797774722349-4e59cdb` | 2026-12-20 | `4e59cdb90cacaadacf56d518abe890bb2c5e1c0d` | Merge-only tip: the only commits main lacks are merges of main; the branch tree is older than main and adds no new work. |
| `failed-1797772469759-8fbbfb5` | 2026-12-20 | `8fbbfb5152087deaf4157bb8b795a641f057aeb0` | Merge-only tip: the only commits main lacks are merges of main; the branch tree is older than main and adds no new work. |
| `tmp-merge-train-pairs-2` | 2026-12-20 | `0c958fff239bad2110a5a07c9a2e46d580c75e4d` | Code change: Tmp: pair drain with status-catch and owner hold (1 file in scripts). |
| `tmp-merge-train-pairs-bccb8746e` | 2026-12-20 | `2ef0a8d9461ab9a1dbfed86a2abf581e4035bc9b` | Code change: Tmp: pair drain with owner hold on queue- and protected paths (1 file in scripts). |
| `failed-1797740254916-fc0e845` | 2026-12-20 | `957e2c13681e5559f41b098e5be213341dfba72d` | Code and docs change: Raise dev preview precache ceiling 1 KiB for lazy kindling closer (11 files in docs and src). |
| `failed-1797741986319-fc0e845-2` | 2026-12-20 | `957e2c13681e5559f41b098e5be213341dfba72d` | Code and docs change: Raise dev preview precache ceiling 1 KiB for lazy kindling closer (11 files in docs and src). |
| `failed-1797742398173-fc0e845-3` | 2026-12-20 | `957e2c13681e5559f41b098e5be213341dfba72d` | Code and docs change: Raise dev preview precache ceiling 1 KiB for lazy kindling closer (11 files in docs and src). |
| `hold/plan-lifecycle-2026-12-20` | 2026-12-20 | `f91fdbe945de68c34ed1def5d58e4fabc5741d33` | Docs and repo files change: Replace master prompt Plan Lifecycle bullet (5 files in docs and repo root files). |
| `failed-1797761946498-2f054209b` | 2026-12-20 | `2f054209b2ecec3cdbab8397c10f7c4cb4787ad3` | Code and docs change: Extend duplicate-code source check to groups 11-18 (81 files in src/domain and repo root files). |
| `failed-1797757116998-33208b2` | 2026-12-20 | `c1b8c2a7e7614338f5afea2f939ddbd14dc915da` | Code and docs change: Add after-fix health reference screenshots for Cat, Cattle and Pig (31 files in docs and src/domain). |
| `failed-1797761333890-55d303560` | 2026-12-20 | `55d3035609b8f02f10fe65fc7d44b990b88d92ed` | Code and docs change: Verify the landing merge itself instead of scanning all history (17 files in scripts and docs). |
| `failed-1797761669077-edef170` | 2026-12-20 | `edef1709d3c04d57912d8797776688cbf133d63d` | Docs-only change: Fresh-eyes read of nightly upkeep (NIGHTLY-UPKEEP-READ-1) (3 files in docs). |
| `failed-1797760858175-ef24de3c9` | 2026-12-20 | `ef24de3c920fde33b157beb749c7fb07be5faf3d` | Code and docs change: Delete 53 low-value tests and record the done table (32 files in src and docs). |
| `failed-1797760514332-d67bd56` | 2026-12-20 | `d67bd563efb84f2192ab1d231af78d61a5b070fc` | Docs-only change: Add R3 hooks test review findings (6 files in docs). |
| `failed-1797759261701-3c30c97` | 2026-12-20 | `3c30c975f79dc8fd64aa752da353ab9f4cf1bf46` | Docs-only change: Add R2 storage chunk optimization review (4 files in docs). |
| `failed-1797759285854-0cf0cd34a` | 2026-12-20 | `0cf0cd34abfe2ab118d0b0bf59884c5bf9dd979e` | Code and docs change: Extend duplicate-code guard through groups six to ten (36 files in src/domain and repo root files). |
| `failed-1797759174863-db3b44c` | 2026-12-20 | `db3b44cb83f5cca5316a4b5fece0fe9b4d1fe689` | Code and docs change: Update R4 screen-tests findings page with the 23-file deletion table (36 files in src/components and docs). |
| `failed-1797757574426-bad3bf144` | 2026-12-20 | `bad3bf1448d596373510b95e7750ea8f28b84850` | Code change: Guard the five R1 duplicate-code singletons (17 files in src/domain and repo root files). |
| `failed-1797756519502-53f94caad` | 2026-12-20 | `53f94caad30384a6d852839e7da691ec2d58c2f4` | Docs-only change: Add R4 screen-tests review findings (6 files in docs). |
| `failed-1797755971699-a04fa304c` | 2026-12-20 | `a04fa304c6970f975013db1ca824a2163708e7df` | Docs-only change: Add health reference species walk findings (25 files in docs). |
| `failed-1797755136191-98f0d71a3` | 2026-12-20 | `98f0d71a3056c352e7d7d7e65bd9e827c7765c0e` | Docs-only change: Fix MEMORY_MAP reproducibility, commit, setup and metadata (7 files in docs). |
| `failed-1797752783498-628c574` | 2026-12-20 | `628c5740c9d84bf69da6085b3829a10f8bfd5e4e` | Docs and repo files change: Rewrite master prompt plan lifecycle line (MASTER-PROMPT-LINE-32-1) (5 files in docs and repo root files). |
| `failed-1797752255649-e83e845` | 2026-12-20 | `e83e84582b26eb12859bbcc426b1b87dd119ae0f` | Docs and repo files change: Rewrite master prompt plan lifecycle line (MASTER-PROMPT-LINE-32-1) (5 files in docs and repo root files). |
| `failed-1797752055971-cee02a0` | 2026-12-20 | `cee02a0bba645552ef6494b700839abb9e4f4490` | Merge-only tip: the only commits main lacks are merges of main; the branch tree is older than main and adds no new work. |
| `failed-!0-4fb8be2a1` | 2026-12-20 | `4fb8be2a14ab24fb78a0dd004cdd81a9be3e7550` | Docs and repo files change: Rewrite master prompt plan lifecycle line (MASTER-PROMPT-LINE-32-1) (5 files in docs and repo root files). |
| `failed-!0-72f7bce9f` | 2026-12-20 | `72f7bce9fbc962bdb40d191f4a238396bc6eb908` | Code change: Add Windows EXE, No breed phone check and Dependabot branch rows (2 files in repo root files and src/domain). |
| `failed-1797749211894-e9ed7426f` | 2026-12-20 | `72f7bce9fbc962bdb40d191f4a238396bc6eb908` | Code change: Add Windows EXE, No breed phone check and Dependabot branch rows (2 files in repo root files and src/domain). |
| `failed-!0-fc94ce18e` | 2026-12-20 | `fc94ce18ef6291b4f07f73dd9a6dcfc8b21ae3e8` | Docs and repo files change: Rewrite master prompt plan lifecycle line (MASTER-PROMPT-LINE-32-1) (5 files in docs and repo root files). |
| `failed-!0-0458d0f22` | 2026-12-20 | `0458d0f2244e0c4c634b1950314f444e2c25937f` | Docs and repo files change: Record MASTER-PROMPT-LINE-32-1 after merge (5 files in docs and repo root files). |
| `failed-1797749863135-5a330f759` | 2026-12-20 | `5a330f759b66fc24e3fb78aec0828ee4fa4adba8` | Code and docs change: Keep visible labels on task and care-entry fields (24 files in docs and src/components). |
| `failed-!c3eb44092` | 2026-12-20 | `c3eb440929c99f33e8a69233cc89e2a9a1946794` | Docs and repo files change: Rewrite master prompt plan lifecycle line (MASTER-PROMPT-LINE-32-1) (5 files in docs and repo root files). |
| `failed-1000000000000-c3eb44092` | 2026-12-20 | `c3eb440929c99f33e8a69233cc89e2a9a1946794` | Docs and repo files change: Rewrite master prompt plan lifecycle line (MASTER-PROMPT-LINE-32-1) (5 files in docs and repo root files). |
| `failed-1797740308758-a66301060` | 2026-12-20 | `a66301060d0da42b5b6eee2dee6b2459363aefa2` | Docs-only change: Fresh-eyes read of job 13 QR handoff (JOB-13-QR-HANDOFF-READ-1) (3 files in docs). |
| `failed-1797739849375-0fb26a67d` | 2026-12-20 | `0fb26a67dc872183999e6f248a21a55397b686b5` | Code and docs change: Give task, care and birth-date fields visible labels (25 files in docs and src/components). |
| `failed-1797739624365-562508384` | 2026-12-20 | `5625083843b7f6632335ace4c0ddcfe4f144f7ef` | Docs-only change: Fresh-eyes read of job 13 QR handoff (JOB-13-QR-HANDOFF-READ-1) (3 files in docs). |
| `failed-1797737865971-bbeca6ce9` | 2026-12-20 | `bbeca6ce9a7f8ef769555269cc899d76ce91c12e` | Docs-only change: Fresh-eyes read of job 13 QR handoff (JOB-13-QR-HANDOFF-READ-1) (3 files in docs). |
| `failed-1797736156137-f27b84a57` | 2026-12-20 | `f27b84a57c77dc7ff4cd000d1f3613fb11ff1241` | Docs-only change: Fix ARCHIVE and doc-index-check facts (ARCHIVE-READ-1) (4 files in docs). |
| `failed-1797733304232-41206474e` | 2026-12-20 | `41206474ee56cddf16b999f9a1fc6d850a65e5c0` | Code and docs change: Keep committed queue renders on an empty plans root (8 files in docs and src/app). |
| `failed-1797705683881-488e1ac` | 2026-12-19 | `488e1ac3b632637b88a5a7773dd005bdcb9c72d3` | Code and docs change: Read plans from one shared root (19 files in scripts and .github). |
| `failed-1797703321087-bc9db99` | 2026-12-19 | `bc9db994ac4ce2e7bbb8a6ec809d3ab31db52cf4` | Code and docs change: Move 45 no-reader pages from A3-5 to buffy (Batch 5) (109 files in docs and repo root files). |
| `failed-1797695133961-0c60ee9f9` | 2026-12-19 | `0c60ee9f9d3923a8d7fafda08c74f5930a6b9687` | Code and docs change: Use build base for browser redirects (OAUTH-REDIRECT-BASE-1) (13 files in src and docs). |
| `failed-1797692190372-172557f` | 2026-12-19 | `172557f831ec99731e89a89cf81b9a0eea42d89b` | Docs-only change: Add data dictionary fresh-eyes read on 7287f24aa (5 files in docs). |
| `freebuff/8dd42d2a26ddaf95a69dd87a` | 2026-12-19 | `2f7adcc30bec9c1c66fdc1d2a6ba91079d781647` | Docs-only change: Add fresh-assistant walkthrough state page (5 files in docs). |
| `failed-1797686330356-96695c14b` | 2026-12-19 | `96695c14be3b6321dd375153edd5cfbc40e9df4e` | Code and docs change: Add monitor-only check for stale generated files (13 files in docs and .github). |
| `failed-1797615146642-e419995` | 2026-12-18 | `e4199957bbd88a774cb63ebcedc8e6338cfbd3ef` | Code change: Keep release build keeper when DEV_PAGES_REPO is set (3 files in repo root files and scripts). |
| `failed-1797613867626-cc18c4edb` | 2026-12-18 | `cc18c4edb8ff99d0cd071a6747cc5f12fbd811da` | Code and docs change: Cover healthReference backlog edges (8 files in docs and repo root files). |
| `failed-1797612385000-04ae037b7` | 2026-12-18 | `04ae037b7a2f491fcdc29f4542318a19d13c4f40` | Docs-only change: Add code evaluation findings (1 file in docs). |
| `failed-1797612878000-04ae037b7` | 2026-12-18 | `04ae037b7a2f491fcdc29f4542318a19d13c4f40` | Docs-only change: Add code evaluation findings (1 file in docs). |
| `failed-1797612344105-11404e263` | 2026-12-18 | `11404e263b460dc69371e63463b2648574d7115a` | Code and docs change: Cover backupStatus coverage arms (7 files in docs and repo root files). |
| `failed-1797612012182-76316e9d6` | 2026-12-18 | `76316e9d645627528120ac10f6ba7ff3bb9b83d9` | Code and docs change: Cover healthReference backlog edges (8 files in docs and repo root files). |
| `failed-1797611344841-79ce55163` | 2026-12-18 | `79ce55163b169c5040fbf024f565202cd5333bb8` | Code and docs change: Cover healthReference backlog edges (8 files in docs and repo root files). |
| `failed-1797610753000-e013225` | 2026-12-18 | `e0132251159b02a9ab98e7b596168994a69b3c13` | Docs-only change: Add code evaluation findings (1 file in docs). |
| `freebuff/4e018c9c8363387a4deca2c6` | 2026-12-18 | `d4c463ee8c0411c6ffc0943ad429609076f1c7e8` | Code and docs change: Release M7 X5 claim (10 files in docs and scripts). |
| `failed-1797575283132-2330d7e14` | 2026-12-18 | `22fe8ee451f4df8b27cb9f84466059dbaa1bee30` | Code and docs change: Encode native bridge scoped keys for Windows key rule (9 files in repo root files and docs). |
| `failed-1797574747303-700b8ac1b` | 2026-12-18 | `56bcd2f6f1b3474fb7c819e0f8d0aba5cd3cff0a` | Code and docs change: Encode native bridge scoped keys for Windows key rule (9 files in repo root files and docs). |
| `failed-1797568716539-66dc58078` | 2026-12-18 | `077b6c3ceeabc76a95b3dc103da8321f0e7f7082` | Code and docs change: Record NEW-USER-ONBOARDING-TIDY-1 findings, state, walk and phone row (29 files in docs and src/components). |
| `failed-1797567297442-47a52e1f6` | 2026-12-18 | `b57aeb396285ba010fc8dc0dc782ef1e3eb71f7f` | Code and docs change: Record NEW-USER-ONBOARDING-TIDY-1 findings, state, walk and phone row (29 files in docs and src/components). |
| `failed-1797561356608-c6a3ec026` | 2026-12-18 | `c6a3ec0261cef73c543faaa9e59a92b064f38fcb` | Code and docs change: Calm the Home stack: one merged sample notice, compact backup row, collapsed tier row (18 files in docs and src/components). |
| `failed-1797560803614-ba0c63a63` | 2026-12-18 | `ba0c63a636e6cf741f82b33e3dd34001b9537235` | Code and docs change: Document silent catches for Admin Quick Add pack and panel (31 files in docs and src/components). |
| `failed-1797559222331-901c3f1cc` | 2026-12-18 | `901c3f1cc09aadb74d67d5b1cd2a20f0c316f67d` | Code and docs change: Add Admin Quick Add on the Add Rabbit Record screen (31 files in docs and src/components). |
| `failed-1797556545115-3c44ea0` | 2026-12-18 | `3c44ea0dfbd7bb4f3aa7c8d8e0b90323cc995d5c` | Docs-only change: Add herd walk fresh-eyes read (3 files in docs). |
| `failed-1797555254357-8f2038c` | 2026-12-18 | `8f2038c0aae1780b2d1bb72f3347f2522cd8a976` | Code and docs change: Add Back Up Now rescue action before V3 tag (17 files in docs and repo root files). |
| `failed-1797550588900-b8ad8fb` | 2026-12-17 | `b8ad8fb9632a4c2bcb2ad099ff87f2b2eacfaf0a` | Docs-only change: Add kb-refresh fresh-eyes read (4 files in docs). |
| `dependabot/npm_and_yarn/dev-dependencies-9c83fea29e` | 2026-12-17 | `e3ed242d3bae9a62759ffde58e64cb312fbb01ca` | Docs and repo files change: Bump the dev-dependencies group across 1 directory with 8 updates (2 files in repo root files). |
| `failed-1797527697826-f4840e9bf` | 2026-12-17 | `f4840e9bffb780a05f31158328dc1c7a5e979f66` | Code and docs change: Place wire entry in timestamp order (11 files in docs and src). |
| `failed-1797526946390-1fbb42549` | 2026-12-17 | `1fbb42549e7a1bc881ba3d90703d4e5df0ce722e` | Code and docs change: Keep the stale-update refresh notice and its words offline (11 files in docs and src). |
| `freebuff/322d9227a579a1482bb63702` | 2026-12-17 | `b49f18ff00caf2992dbf3f59440bf24f2d5fb7b5` | Code and docs change: Record Gradle 8.14.9 bump and CI evidence (10 files in .github and repo root files). |
| `failed-1797525320018-99be4244f` | 2026-12-17 | `99be4244f14911b1432f47bb29562f2a443e5ed6` | Code and docs change: Keep the stale-update refresh notice and its words offline (13 files in docs and src). |
| `failed-1797524286873-2d02cff2a` | 2026-12-17 | `2d02cff2a20a0a7593b3f21225deb3f941e60d71` | Code and docs change: Keep the stale-update refresh notice and its words offline (13 files in docs and src). |
| `failed-1797523526671-3d4bbb035` | 2026-12-17 | `3d4bbb0358e5a72f4541680fe1168f65a217270f` | Code and docs change: Keep the stale-update refresh notice and its words offline (13 files in docs and src). |
| `failed-1797518590255-2ef613e` | 2026-12-17 | `2ef613e9b63faf164f2aa38e6e48d65116553f94` | Code and docs change: Rename AskKim/Misc to AskKim/staging in live pages (16 files in docs and src/domain). |
| `failed-1797518163259-be0f816` | 2026-12-17 | `be0f816a21d307bf50fa164635f6265996c2e3e4` | Code and docs change: Rename AskKim/Misc to AskKim/staging in live pages (16 files in docs and src/domain). |
| `failed-1797513218177-d1858b9` | 2026-12-17 | `d1858b9a3c90752c4eea1aee77557072e52c9876` | Code and docs change: Add real tests for app, utils branch and component statement coverage (14 files in docs and src/app). |
| `failed-1797511707187-8f6a2a6` | 2026-12-17 | `8f6a2a68e3949805e206f17732f30adafdd61262` | Code and docs change: Add real tests for app, utils branch and component statement coverage (14 files in docs and src/app). |
| `failed-1797511978353-8f6a2a6` | 2026-12-17 | `8f6a2a68e3949805e206f17732f30adafdd61262` | Code and docs change: Add real tests for app, utils branch and component statement coverage (14 files in docs and src/app). |
| `failed-1797510960478-ead403e` | 2026-12-17 | `ead403edf359b81d772705e6976ef972c27bd774` | Code and docs change: Add real tests for app, utils branch and component statement coverage (14 files in docs and src/app). |
| `failed-1797491050493-5875cc7a4` | 2026-12-17 | `5875cc7a4f407f20ce5e48be152ed408dc864a25` | Docs-only change: Add team README fresh-eyes read (3 files in docs). |
| `failed-1797489154244-4eb3f8235` | 2026-12-17 | `4eb3f823541fcc6d9d20f79faed13eefc5b971fa` | Docs-only change: Fresh-eyes read of WIRE_HOWTO (3 files in docs). |
| `failed-1797487703458-caea70237` | 2026-12-17 | `caea7023750ce09740e3c4d2c7f0b1dbfe21e3d5` | Docs-only change: Fresh-eyes read of PLAN_LIFECYCLE (3 files in docs). |
| `failed-1797468022606-af3a8ed` | 2026-12-17 | `af3a8ed9ff5598cba64ee55ae743ce23c45da0af` | Code and docs change: Record WIN-PRINT-BOOTS-APP-1, WIN-SAVE-CANCEL-1, WIN-FILENAMES-1, WIN-CSP-VERSION-1 (23 files in repo root files and docs). |
| `freebuff/0b7b38448c6638cd3bd5a21d` | 2026-12-16 | `f20594cc7015edfaeda88b4d8f22fd6fb9ecb781` | Code and docs change: Record MESSY-5 sex warning fix, state page and browser check (15 files in docs and src/components). |
| `freebuff/b6331b9bc16907b3592bbfae` | 2026-12-16 | `7730ac0eea5bae2ec19efcb759613860304224ea` | Docs-only change: Add lesson 10 on the power to look and the bo wire entry (3 files in docs). |
| `failed-1797425408934-022acf1` | 2026-12-16 | `022acf12d249723da73609970037561a104d4f8d` | Docs and repo files change: Log lesson 8 recovery-keys decision row (5 files in docs and repo root files). |
| `walk/messy-data-2026-12-16` | 2026-12-16 | `8c0096d87f1853a23137b7000f0510c3889e689b` | Code and docs change: Record MESSY-1 fix (11 files in docs and src/components). |
| `check/untested-area-2026-12-16` | 2026-12-16 | `0da777745bf0c09cb3379c4c1207768891f64386` | Code and docs change: Record idle job 18 half-backup worker check and wire entry (10 files in docs and src). |
| `failed-1797367089861-1f0f5dd` | 2026-12-15 | `1f0f5dd26cc1e71bfd443011f9d182f686176302` | Code and docs change: Record the welcome-back door proof and findings (20 files in docs and src/components). |
| `failed-1797356690189-5eb25f8` | 2026-12-15 | `5eb25f8ed4457e5cf04734d51d978f28f6623dcc` | Code and docs change: Record BREED-CHORES-MISSING-1 proof and regression test (5 files in docs and repo root files). |
| `failed-1797356336034-73cc156` | 2026-12-15 | `73cc156aa68ef773a6e706a7f57a75000daf86ff` | Docs-only change: Record BREED-CHORES-MISSING-1 proof and regression test (2 files in docs). |
| `failed-1797345631077-5b2756b` | 2026-12-15 | `5b2756bf33bc61d2c292ab4d11b65875f31a9af9` | Docs-only change: Record bo wire entry and LANDED line for shows fixes (4 files in docs). |
| `freebuff/9eff2abc985d475c6cf47d7e` | 2026-12-15 | `9b870f745b49daea99084c7a51263579779076fc` | Merge-only tip: the only commits main lacks are merges of main; the branch tree is older than main and adds no new work. |
| `docs/assistant-round-2026-12-15` | 2026-12-15 | `0841b9ce2e9f402f817cb94539c4167023d445c9` | Docs-only change: Add the assistant-round rule page (AR: short close, WO: reply) (1 file in docs). |
| `fix/offline-notice-words` | 2026-12-15 | `3313aa47b13583e8f89c26200ca954074e0f33bc` | Code and docs change: Say Manual Offline the same way in the pill and the bar (11 files in docs and repo root files). |
| `fix/merge-button-weights` | 2026-12-15 | `10c2cebec08131da672bc8694ae4de12a8a87eb4` | Docs-only change: Record why the merge button names no weights (3 files in docs). |
| `perf/entry-chunk-room-final` | 2026-12-15 | `cbf96516c26dea53100bb406aa004a262032862d` | Code and docs change: Find 1,251 B for the entry chunk and put both ceilings back (12 files in docs and src/domain). |
| `fix/f10-6-doors` | 2026-12-15 | `124098d3cec8538aa904474c58956076bc02c9e2` | Code and docs change: Name the four export doors for what they do (F10-6) (13 files in src/components and docs). |
| `perf/entry-chunk-room` | 2026-12-15 | `06bdb77dcaf4e243afe95a18514f6fcc6f38b246` | Code and docs change: Take 1,251 B out of the entry chunk, not out of the ceiling (9 files in docs and src/domain). |
| `failed-1797248792945-1b464c7` | 2026-12-14 | `1b464c7e50601af21da0a66cf0651b3b3c04195c` | Docs-only change: Bea rules forgetPhoto may sit on HerdScreenStore (3 files in docs). |
| `failed-1797237252837-bb175b0` | 2026-12-14 | `bb175b0e87a33220e6bcd406b15faf36b2be4553` | Docs-only change: Rule the heap seed as a restored .JSON, not a visible importer (2 files in docs). |
| `failed-1797236923603-2ac15e1` | 2026-12-14 | `2ac15e10cee16311cfacfb076f80ada14f91c650` | Docs-only change: Rule the heap seed as a restored .JSON, not a visible importer (2 files in docs). |
| `failed-1797234804244-6379a85` | 2026-12-14 | `6379a85a32a42cda4f28797951c22dbbd0880a62` | Code and docs change: Say which reds are real, which are the machine, and why (8 files in docs and scripts). |
| `failed-1797235452598-6379a85` | 2026-12-14 | `6379a85a32a42cda4f28797951c22dbbd0880a62` | Code and docs change: Say which reds are real, which are the machine, and why (8 files in docs and scripts). |
| `failed-1797218912096-ddaaf4d` | 2026-12-14 | `ddaaf4d667b683c58d5431fb3bf0bb6a2b6da116` | Code change: Give the controllerchange test a page that booted under a worker (2 files in repo root files and src). |
| `failed-1797217669387-5ff6ad8` | 2026-12-14 | `5ff6ad855ec042831f503998ec08850af7bad67e` | Code and docs change: Point the pedigree tests at the five-generation floor (7 files in src/components and src). |

### Group 5 — Refs that cannot be handled normally (25 refs)

No branch name is over GitHub's 255-byte ref length limit at this measurement. The longest branch name is `dependabot/npm_and_yarn/dev-dependencies-9c83fea29e` at 51 bytes (62 bytes with `refs/heads/`). The earlier 256-byte `failed-*` ref named in `MERGE_TRAIN_STALL_2026-12-20.md` is no longer on the remote. `git check-ref-format --branch` accepts every name below; the problems are protection, shell-unsafe `!`, malformed ids and shared commits.

| Ref | Commit | Group | Why it is odd or refuses a normal delete |
| --- | --- | --- | --- |
| `main` | `8603d41d8d8111e93a66ffeddabc450303a64b42` | default branch | protected default branch; a normal delete refuses it, and the branch is live |
| `failed-1797752055971-cee02a0` | `cee02a0bba645552ef6494b700839abb9e4f4490` | unique work newer than 7 days | merge-only tip: not an ancestor of main, but every unique commit is a merge of main |
| `failed-1797772469759-8fbbfb5` | `8fbbfb5152087deaf4157bb8b795a641f057aeb0` | unique work newer than 7 days | merge-only tip: not an ancestor of main, but every unique commit is a merge of main |
| `failed-1797774722349-4e59cdb` | `4e59cdb90cacaadacf56d518abe890bb2c5e1c0d` | unique work newer than 7 days | merge-only tip: not an ancestor of main, but every unique commit is a merge of main |
| `freebuff/9eff2abc985d475c6cf47d7e` | `9b870f745b49daea99084c7a51263579779076fc` | unique work newer than 7 days | merge-only tip: not an ancestor of main, but every unique commit is a merge of main |
| `failed-!0-0458d0f22` | `0458d0f2244e0c4c634b1950314f444e2c25937f` | unique work newer than 7 days | name contains `!` (an unquoted shell delete command acts on `!`; quote the name); malformed failed id |
| `failed-!0-4fb8be2a1` | `4fb8be2a14ab24fb78a0dd004cdd81a9be3e7550` | unique work newer than 7 days | name contains `!` (an unquoted shell delete command acts on `!`; quote the name); malformed failed id |
| `failed-!0-72f7bce9f` | `72f7bce9fbc962bdb40d191f4a238396bc6eb908` | unique work newer than 7 days | name contains `!` (an unquoted shell delete command acts on `!`; quote the name); malformed failed id |
| `failed-!0-fc94ce18e` | `fc94ce18ef6291b4f07f73dd9a6dcfc8b21ae3e8` | unique work newer than 7 days | name contains `!` (an unquoted shell delete command acts on `!`; quote the name); malformed failed id |
| `failed-!c3eb44092` | `c3eb440929c99f33e8a69233cc89e2a9a1946794` | unique work newer than 7 days | name contains `!` (an unquoted shell delete command acts on `!`; quote the name); malformed failed id |
| `failed-0-9458dbc` | `9458dbc75c11836f96727e47845df8c8315cc796` | landed leftover | malformed failed id |
| `failed-1000000000000-c3eb44092` | `c3eb440929c99f33e8a69233cc89e2a9a1946794` | unique work newer than 7 days | malformed failed id |
| `failed-1797612385000-04ae037b7` | `04ae037b7a2f491fcdc29f4542318a19d13c4f40` | unique work newer than 7 days | duplicate ref: 2 refs point at `04ae037b7` |
| `failed-1797612878000-04ae037b7` | `04ae037b7a2f491fcdc29f4542318a19d13c4f40` | unique work newer than 7 days | duplicate ref: 2 refs point at `04ae037b7` |
| `failed-1797234804244-6379a85` | `6379a85a32a42cda4f28797951c22dbbd0880a62` | unique work newer than 7 days | duplicate ref: 2 refs point at `6379a85a3` |
| `failed-1797235452598-6379a85` | `6379a85a32a42cda4f28797951c22dbbd0880a62` | unique work newer than 7 days | duplicate ref: 2 refs point at `6379a85a3` |
| `failed-1797749211894-e9ed7426f` | `72f7bce9fbc962bdb40d191f4a238396bc6eb908` | unique work newer than 7 days | duplicate ref: 2 refs point at `72f7bce9f` |
| `failed-1797511707187-8f6a2a6` | `8f6a2a68e3949805e206f17732f30adafdd61262` | unique work newer than 7 days | duplicate ref: 2 refs point at `8f6a2a68e` |
| `failed-1797511978353-8f6a2a6` | `8f6a2a68e3949805e206f17732f30adafdd61262` | unique work newer than 7 days | duplicate ref: 2 refs point at `8f6a2a68e` |
| `failed-1797753038858-9458dbc` | `9458dbc75c11836f96727e47845df8c8315cc796` | landed leftover | duplicate ref: 2 refs point at `9458dbc75` |
| `failed-1797740254916-fc0e845` | `957e2c13681e5559f41b098e5be213341dfba72d` | unique work newer than 7 days | duplicate ref: 3 refs point at `957e2c136` |
| `failed-1797741986319-fc0e845-2` | `957e2c13681e5559f41b098e5be213341dfba72d` | unique work newer than 7 days | duplicate ref: 3 refs point at `957e2c136` |
| `failed-1797742398173-fc0e845-3` | `957e2c13681e5559f41b098e5be213341dfba72d` | unique work newer than 7 days | duplicate ref: 3 refs point at `957e2c136` |
| `failed-1797153769659-bca31f3` | `bca31f335ba7e8200b4a4920c7b758c94c23f027` | stale, unique work older than 7 days | duplicate ref: 2 refs point at `bca31f335` |
| `failed-1797154069477-bca31f3` | `bca31f335ba7e8200b4a4920c7b758c94c23f027` | stale, unique work older than 7 days | duplicate ref: 2 refs point at `bca31f335` |

Duplicate commit groups (all refs on one commit):

| Commit | Refs |
| --- | --- |
| `957e2c13681e5559f41b098e5be213341dfba72d` | `failed-1797740254916-fc0e845`, `failed-1797741986319-fc0e845-2`, `failed-1797742398173-fc0e845-3` |
| `72f7bce9fbc962bdb40d191f4a238396bc6eb908` | `failed-!0-72f7bce9f`, `failed-1797749211894-e9ed7426f` |
| `c3eb440929c99f33e8a69233cc89e2a9a1946794` | `failed-!c3eb44092`, `failed-1000000000000-c3eb44092` |
| `9458dbc75c11836f96727e47845df8c8315cc796` | `failed-0-9458dbc`, `failed-1797753038858-9458dbc` |
| `bca31f335ba7e8200b4a4920c7b758c94c23f027` | `failed-1797153769659-bca31f3`, `failed-1797154069477-bca31f3` |
| `6379a85a32a42cda4f28797951c22dbbd0880a62` | `failed-1797234804244-6379a85`, `failed-1797235452598-6379a85` |
| `8f6a2a68e3949805e206f17732f30adafdd61262` | `failed-1797511707187-8f6a2a6`, `failed-1797511978353-8f6a2a6` |
| `04ae037b7a2f491fcdc29f4542318a19d13c4f40` | `failed-1797612385000-04ae037b7`, `failed-1797612878000-04ae037b7` |

### Totals

- Merged non-main branches: 170 = 103 other + 67 landed leftovers.
- Stale unique work older than 7 days: 53.
- Unique work newer than 7 days: 116.
- Ref groups sum: 103 + 67 + 53 + 116 = 339 non-main branches; with `main` the fetched ref count is 340.
- Group 5 is a cross-cutting list of 25 refs already counted in the other groups, not an extra group.

