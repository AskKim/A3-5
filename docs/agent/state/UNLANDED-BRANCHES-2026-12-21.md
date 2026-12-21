SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Unlanded remote branches — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

This report reads every remote branch of `AskKim/A3-5` except `main` after `git fetch --prune origin` on 2026-12-21 (440 remote heads: `main` plus 439 others; `origin/main` at `740f6ba791d1`, 2026-12-21 21:02 UTC). A branch is unlanded when `git merge-base --is-ancestor <branch> origin/main` is false. It records the tip commit, author, how many commits `origin/main` lacks, which of `src/`, `scripts/`, `.github/` or `docs/` the branch diff touches from its merge base, and whether a `failed-*` or `queue-*` name marks it as abandoned-looking. It does not judge whether any branch is worth keeping, does not compare patches by equivalence (ancestry only), does not open the live repo `AskKim/Pedigree`, and does not change any branch, gate, ceiling, chunk budget or the master prompt. Groups are exclusive: merge-only branches go to group (d) first, then abandoned-looking names or tips older than 14 days (before 2026-12-07 UTC) go to group (c), and the rest split into source work (a) and docs, state or other non-source work (b). No branch outside `failed-*`/`queue-*` is older than 14 days; the oldest is `AskKim-patch-1` at 2026-12-09.

| Group | Branches |
| --- | --- |
| (a) Holds source work main lacks | 18 |
| (b) Holds docs, state pages or other non-source work main lacks | 9 |
| (c) Abandoned-looking (`failed-*`, `queue-*`, or older than 14 days) | 190 |
| (d) Merge-only, nothing of its own | 1 |
| Total unlanded by ancestry | 218 |
| Unlanded that hold work main lacks (excludes group d) | 217 |

### Look at first

Group (a), newest first:

1. `freebuff/bc46d79ffddda1f9a9b81b5b` — `0f49eef07303` 2026-12-21, Buffy, 9 commit(s) main lacks
2. `freebuff/7bfe398231596693a90e7d1b` — `3c21abc6581b` 2026-12-21, Buffy, 3 commit(s) main lacks
3. `freebuff/half-write-notice-1` — `902985778d6f` 2026-12-21, Buffy, 1 commit(s) main lacks
4. `dependabot/github_actions/actions/checkout-7` — `cc8242890211` 2026-12-20, dependabot[bot], 1 commit(s) main lacks
5. `tmp-merge-train-pairs-2` — `0c958fff239b` 2026-12-20, test, 1 commit(s) main lacks
6. `tmp-merge-train-pairs-bccb8746e` — `2ef0a8d9461a` 2026-12-20, test, 1 commit(s) main lacks
7. `freebuff/4e018c9c8363387a4deca2c6` — `d4c463ee8c04` 2026-12-18, bo, 2 commit(s) main lacks
8. `freebuff/322d9227a579a1482bb63702` — `b49f18ff00ca` 2026-12-17, github-actions[bot], 2 commit(s) main lacks
9. `freebuff/0b7b38448c6638cd3bd5a21d` — `f20594cc7015` 2026-12-16, AskKim, 3 commit(s) main lacks
10. `walk/messy-data-2026-12-16` — `8c0096d87f18` 2026-12-16, Buffy B, 2 commit(s) main lacks
11. `check/untested-area-2026-12-16` — `0da777745bf0` 2026-12-16, Bo, 2 commit(s) main lacks
12. `freebuff/9eff2abc985d475c6cf47d7e` — `9b870f745b49` 2026-12-15, Bo, 2 commit(s) main lacks
13. `fix/offline-notice-words` — `3313aa47b135` 2026-12-15, Buffy, 1 commit(s) main lacks
14. `perf/entry-chunk-room-final` — `cbf96516c26d` 2026-12-15, Freebuff, 1 commit(s) main lacks
15. `fix/f10-6-doors` — `124098d3cec8` 2026-12-15, Buffy, 1 commit(s) main lacks
16. `perf/entry-chunk-room` — `06bdb77dcaf4` 2026-12-15, Freebuff, 1 commit(s) main lacks
17. `docs/handoff-and-titles` — `f28eb4ce23c1` 2026-12-13, AskKim, 6 commit(s) main lacks
18. `AskKim-patch-1` — `51c8be6af812` 2026-12-09, AskKim, 1 commit(s) main lacks

Also note for a person: `hold/plan-lifecycle-2026-12-20` in group (b) touches `prompts/master_system_prompt.md`, and `dependabot/npm_and_yarn/dev-dependencies-9c83fea29e` in group (b) touches `package.json` and `package-lock.json`. Group (c) is abandoned-looking by its name only.

## PART 2 — FOR AI / DEVELOPERS

Method: fetched all heads from `origin` (`git fetch --prune origin`), then for each remote branch other than `origin/main` ran `git merge-base --is-ancestor <branch> origin/main`, `git rev-list --count origin/main..<branch>`, and `git diff --name-only $(git merge-base origin/main <branch>) <branch>`. A branch is merge-only when every commit in `origin/main..<branch>` is a merge whose parents are all ancestors of `origin/main`. Dates are the tip commit date in UTC; the 14-day cutoff is 2026-12-07 UTC.

### Group (a) — holds source work main lacks

| Branch | Newest commit | Author | Commits main lacks | Diff touches | Abandoned-looking name |
| --- | --- | --- | --- | --- | --- |
| `freebuff/bc46d79ffddda1f9a9b81b5b` | `0f49eef07303` 2026-12-21 | Buffy | 9 | src/ | no |
| `freebuff/7bfe398231596693a90e7d1b` | `3c21abc6581b` 2026-12-21 | Buffy | 3 | src/ | no |
| `freebuff/half-write-notice-1` | `902985778d6f` 2026-12-21 | Buffy | 1 | src/ | no |
| `dependabot/github_actions/actions/checkout-7` | `cc8242890211` 2026-12-20 | dependabot[bot] | 1 | .github/ | no |
| `tmp-merge-train-pairs-2` | `0c958fff239b` 2026-12-20 | test | 1 | scripts/ | no |
| `tmp-merge-train-pairs-bccb8746e` | `2ef0a8d9461a` 2026-12-20 | test | 1 | scripts/ | no |
| `freebuff/4e018c9c8363387a4deca2c6` | `d4c463ee8c04` 2026-12-18 | bo | 2 | src/ + scripts/ | no |
| `freebuff/322d9227a579a1482bb63702` | `b49f18ff00ca` 2026-12-17 | github-actions[bot] | 2 | scripts/ + .github/ | no |
| `freebuff/0b7b38448c6638cd3bd5a21d` | `f20594cc7015` 2026-12-16 | AskKim | 3 | src/ | no |
| `walk/messy-data-2026-12-16` | `8c0096d87f18` 2026-12-16 | Buffy B | 2 | src/ | no |
| `check/untested-area-2026-12-16` | `0da777745bf0` 2026-12-16 | Bo | 2 | src/ | no |
| `freebuff/9eff2abc985d475c6cf47d7e` | `9b870f745b49` 2026-12-15 | Bo | 2 | src/ | no |
| `fix/offline-notice-words` | `3313aa47b135` 2026-12-15 | Buffy | 1 | src/ | no |
| `perf/entry-chunk-room-final` | `cbf96516c26d` 2026-12-15 | Freebuff | 1 | src/ + scripts/ | no |
| `fix/f10-6-doors` | `124098d3cec8` 2026-12-15 | Buffy | 1 | src/ | no |
| `perf/entry-chunk-room` | `06bdb77dcaf4` 2026-12-15 | Freebuff | 1 | src/ | no |
| `docs/handoff-and-titles` | `f28eb4ce23c1` 2026-12-13 | AskKim | 6 | scripts/ | no |
| `AskKim-patch-1` | `51c8be6af812` 2026-12-09 | AskKim | 1 | .github/ | no |

### Group (b) — holds docs, state pages or other non-source work main lacks

| Branch | Newest commit | Author | Commits main lacks | Diff touches | Abandoned-looking name |
| --- | --- | --- | --- | --- | --- |
| `backup/nightly-upkeep-state` | `f25028624fce` 2026-12-21 | github-actions[bot] | 1 | other: nightly-upkeep-state.json | no |
| `hold/plan-lifecycle-2026-12-20` | `f91fdbe945de` 2026-12-20 | Dana (Buffy D) | 1 | other: docs/agent/rules/AGENT_READING_MAP.md, docs/agent/rules/PLATFORM_RULES_FINDINGS.md, docs/agent/team/wire/INDEX.md … | no |
| `freebuff/8dd42d2a26ddaf95a69dd87a` | `2f7adcc30bec` 2026-12-19 | Buffy B | 1 | docs only | no |
| `dependabot/npm_and_yarn/dev-dependencies-9c83fea29e` | `e3ed242d3bae` 2026-12-17 | dependabot[bot] | 1 | other: package-lock.json, package.json | no |
| `freebuff/b6331b9bc16907b3592bbfae` | `7730ac0eea5b` 2026-12-16 | AskKim | 1 | docs only | no |
| `fix/merge-button-weights` | `10c2cebec081` 2026-12-15 | Buffy | 1 | docs only | no |
| `docs/assistant-round-2026-12-15` | `0841b9ce2e9f` 2026-12-15 | Casey | 1 | docs only | no |
| `bo-capabilities` | `85bac6f05ad7` 2026-12-13 | AskKim | 1 | docs only | no |
| `team/state-of-play` | `0c0f25a04fdd` 2026-12-12 | AskKim | 1 | docs only | no |

### Group (c) — abandoned-looking (`failed-*`, `queue-*`, or older than 14 days)

| Branch | Newest commit | Author | Commits main lacks | Diff touches | Abandoned-looking name |
| --- | --- | --- | --- | --- | --- |
| `queue-halfwrite-fix` | `6d4213de3c50` 2026-12-21 | Buffy | 1 | docs only | yes |
| `failed-1797872252046-0ce9dee` | `0ce9dee60efd` 2026-12-21 | dana | 1 | src/ | yes |
| `queue-tidy-resubmit2` | `0a83509f707d` 2026-12-21 | Buffy | 1 | src/ | yes |
| `queue-tidy-resubmit` | `77bc14c5d45d` 2026-12-21 | Buffy | 1 | src/ | yes |
| `failed-1797864252156-7e24bebae` | `69930b0b5944` 2026-12-21 | Buffy | 2 | src/ | yes |
| `failed-1797870018160-29fae7c` | `29fae7cae98a` 2026-12-21 | AskKim | 1 | src/ | yes |
| `failed-1797869284425-f6bbd3d` | `f6bbd3df7242` 2026-12-21 | Buffy | 5 | src/ | yes |
| `failed-1797868385404-34a61e8` | `34a61e837fd8` 2026-12-21 | AskKim | 1 | src/ | yes |
| `failed-1797868256722-b5a6c40` | `b5a6c40c5530` 2026-12-21 | AskKim | 1 | src/ | yes |
| `failed-1797868083684-512410e` | `512410e3fd43` 2026-12-21 | AskKim | 1 | src/ | yes |
| `failed-1797867860213-5a66fd8` | `5a66fd86cf3c` 2026-12-21 | AskKim | 1 | src/ | yes |
| `failed-1797863986919-6060d6fdb` | `6060d6fdb47f` 2026-12-21 | Buffy | 1 | docs only | yes |
| `failed-1797863152668-45800ada8` | `45800ada8349` 2026-12-21 | Buffy | 1 | docs only | yes |
| `failed-1797860097847-481a68b` | `481a68b532c2` 2026-12-21 | Buffy | 1 | src/ | yes |
| `failed-1797858796721-6d9173c` | `6d9173c8826b` 2026-12-21 | Buffy | 1 | docs only | yes |
| `failed-1797853677569-26daeb4` | `26daeb4a6934` 2026-12-21 | Buffy | 2 | docs only | yes |
| `failed-1797853553687-e398b27` | `e398b277a4eb` 2026-12-21 | Buffy | 1 | docs only | yes |
| `failed-1797853393636-2a6beb0` | `2a6beb0ded9b` 2026-12-21 | Buffy | 1 | docs only | yes |
| `failed-1797851268019-3b419c0` | `3b419c0fc53c` 2026-12-21 | Dana (Buffy D) | 1 | docs only | yes |
| `failed-1797847947765-5da6e80f1` | `5da6e80f1264` 2026-12-21 | Buffy | 4 | src/ + scripts/ | yes |
| `failed-1797846468484-89f27b77d` | `89f27b77dd29` 2026-12-21 | Buffy | 1 | src/ | yes |
| `failed-1797845831610-8cc2b5e87` | `8cc2b5e87819` 2026-12-21 | Buffy | 4 | src/ | yes |
| `failed-1797845246681-aa8fd5408` | `aa8fd5408f41` 2026-12-21 | Buffy | 3 | src/ | yes |
| `failed-1797844985949-ca97ab275` | `ca97ab275f0f` 2026-12-21 | Buffy | 2 | src/ | yes |
| `failed-1797844218211-1b8c2d7d0` | `1b8c2d7d02c8` 2026-12-21 | Buffy | 1 | src/ | yes |
| `failed-1797843968297-1ff9d97e2` | `1ff9d97e2cd4` 2026-12-21 | Buffy | 5 | src/ | yes |
| `failed-1797843240643-456cdabb9` | `f075b7581e41` 2026-12-21 | Buffy | 4 | src/ | yes |
| `failed-1797843796597-f075b7581` | `f075b7581e41` 2026-12-21 | Buffy | 4 | src/ | yes |
| `failed-1797842935237-f4955f470` | `75d67a47b453` 2026-12-21 | Buffy | 2 | src/ | yes |
| `failed-1797842733833-215954b3c` | `f4955f47030f` 2026-12-21 | Buffy | 2 | src/ | yes |
| `failed-1797836799225-c7e2857` | `c7e28570ba4a` 2026-12-21 | Buffy | 1 | src/ | yes |
| `failed-1797833367398-1478bfb` | `1478bfbd3a5b` 2026-12-21 | Buffy | 1 | docs only | yes |
| `failed-1797830000000-d6bf4fa` | `d6bf4fa60e5f` 2026-12-21 | Buffy | 2 | src/ | yes |
| `failed-1797823200000-f948136` | `f948136663ce` 2026-12-21 | Buffy | 1 | src/ | yes |
| `failed-1797823250000-f948136` | `f948136663ce` 2026-12-21 | Buffy | 1 | src/ | yes |
| `failed-1797823300000-f948136` | `f948136663ce` 2026-12-21 | Buffy | 1 | src/ | yes |
| `failed-1797824000000-f948136` | `f948136663ce` 2026-12-21 | Buffy | 1 | src/ | yes |
| `failed-1797824659653-21548eb` | `21548eb333cc` 2026-12-21 | github-actions[bot] | 1 | src/ | yes |
| `failed-1797823830381-a52fc177a` | `a52fc177ac75` 2026-12-21 | AskKim | 1 | src/ | yes |
| `failed-1797823403922-84dc829` | `84dc829972ca` 2026-12-21 | Buffy | 1 | src/ | yes |
| `failed-1797822982702-653ae1203` | `653ae1203a71` 2026-12-21 | AskKim | 1 | src/ | yes |
| `failed-1797821700000-d7ca844` | `d7ca8448e806` 2026-12-21 | Buffy | 1 | src/ | yes |
| `failed-1797822400000-d7ca844` | `d7ca8448e806` 2026-12-21 | Buffy | 1 | src/ | yes |
| `failed-1797817669555-b92247f4d` | `b92247f4d919` 2026-12-21 | AskKim | 1 | src/ | yes |
| `failed-1797813551440-235e0ea` | `235e0ea8926e` 2026-12-21 | Dana (Buffy D) | 1 | src/ | yes |
| `failed-1797812460657-5963952` | `59639524e906` 2026-12-21 | Dana (Buffy D) | 1 | src/ | yes |
| `failed-1797809950343-97589a925` | `97589a925b3e` 2026-12-20 | AskKim | 1 | src/ | yes |
| `failed-1797805549841-777c9676e` | `777c9676ef43` 2026-12-20 | Codebuff | 1 | src/ | yes |
| `failed-1797805048302-42319d679` | `42319d679c1b` 2026-12-20 | Codebuff | 1 | src/ | yes |
| `failed-1797790415183-220edde7f` | `220edde7f5fa` 2026-12-20 | Buffy | 1 | docs only | yes |
| `failed-1797786730913-e55f80c` | `e55f80cf10de` 2026-12-20 | Buffy | 1 | scripts/ | yes |
| `failed-1797786362235-82cdb0bd8` | `82cdb0bd821a` 2026-12-20 | Buffy | 1 | docs only | yes |
| `failed-1797785816663-2a5de44` | `2a5de441214f` 2026-12-20 | Dana (Buffy D) | 1 | src/ | yes |
| `failed-1797785538359-b5b9118` | `b5b91180322d` 2026-12-20 | Dana (Buffy D) | 1 | src/ | yes |
| `failed-1797785144264-f22ca9b` | `f22ca9bbf49b` 2026-12-20 | Dana (Buffy D) | 2 | src/ + scripts/ | yes |
| `failed-1797784464948-4a181fe` | `4a181fe1e30b` 2026-12-20 | Dana (Buffy D) | 1 | src/ + scripts/ | yes |
| `failed-1797782306865-705df77` | `705df77cba84` 2026-12-20 | Buffy | 1 | src/ | yes |
| `failed-1797700000000-43a921281` | `43a92128198a` 2026-12-20 | Dana (Buffy D) | 1 | other: KNOWLEDGE_BASE.md, docs/agent/rules/AGENT_READING_MAP.md, docs/agent/rules/PLATFORM_RULES_FINDINGS.md … | yes |
| `failed-1797775449304-d634b8ab0` | `d634b8ab0bb1` 2026-12-20 | github-actions[bot] | 1 | src/ + scripts/ | yes |
| `failed-1797740254916-fc0e845` | `957e2c13681e` 2026-12-20 | Freebuff | 5 | src/ + scripts/ | yes |
| `failed-1797741986319-fc0e845-2` | `957e2c13681e` 2026-12-20 | Freebuff | 5 | src/ + scripts/ | yes |
| `failed-1797742398173-fc0e845-3` | `957e2c13681e` 2026-12-20 | Freebuff | 5 | src/ + scripts/ | yes |
| `failed-1797761946498-2f054209b` | `2f054209b2ec` 2026-12-20 | Buffy | 24 | src/ | yes |
| `failed-1797757116998-33208b2` | `c1b8c2a7e761` 2026-12-20 | Buffy | 4 | src/ | yes |
| `failed-1797761333890-55d303560` | `55d3035609b8` 2026-12-20 | Buffy | 1 | scripts/ + .github/ | yes |
| `failed-1797761669077-edef170` | `edef1709d3c0` 2026-12-20 | Buffy | 1 | docs only | yes |
| `failed-1797760858175-ef24de3c9` | `ef24de3c920f` 2026-12-20 | Codebuff | 4 | src/ | yes |
| `failed-1797760514332-d67bd56` | `d67bd563efb8` 2026-12-20 | Buffy | 1 | docs only | yes |
| `failed-1797759261701-3c30c97` | `3c30c975f79d` 2026-12-20 | Codebuff | 1 | docs only | yes |
| `failed-1797759285854-0cf0cd34a` | `0cf0cd34abfe` 2026-12-20 | Buffy | 13 | src/ | yes |
| `failed-1797759174863-db3b44c` | `db3b44cb83f5` 2026-12-20 | Buffy | 3 | src/ | yes |
| `failed-1797757574426-bad3bf144` | `bad3bf1448d5` 2026-12-20 | Buffy | 6 | src/ | yes |
| `failed-1797756519502-53f94caad` | `53f94caad303` 2026-12-20 | Buffy | 1 | docs only | yes |
| `failed-1797755971699-a04fa304c` | `a04fa304c697` 2026-12-20 | bo | 1 | docs only | yes |
| `failed-1797755136191-98f0d71a3` | `98f0d71a3056` 2026-12-20 | Buffy | 4 | docs only | yes |
| `failed-1797752783498-628c574` | `628c5740c9d8` 2026-12-20 | Dana (Buffy D) | 1 | other: docs/agent/rules/AGENT_READING_MAP.md, docs/agent/rules/PLATFORM_RULES_FINDINGS.md, docs/agent/team/wire/INDEX.md … | yes |
| `failed-1797752255649-e83e845` | `e83e84582b26` 2026-12-20 | Dana (Buffy D) | 1 | other: docs/agent/rules/AGENT_READING_MAP.md, docs/agent/rules/PLATFORM_RULES_FINDINGS.md, docs/agent/team/wire/INDEX.md … | yes |
| `failed-!0-4fb8be2a1` | `4fb8be2a14ab` 2026-12-20 | Dana (Buffy D) | 1 | other: docs/agent/rules/AGENT_READING_MAP.md, docs/agent/rules/PLATFORM_RULES_FINDINGS.md, docs/agent/team/wire/INDEX.md … | yes |
| `failed-!0-72f7bce9f` | `72f7bce9fbc9` 2026-12-20 | Buffy B | 2 | src/ | yes |
| `failed-1797749211894-e9ed7426f` | `72f7bce9fbc9` 2026-12-20 | Buffy B | 2 | src/ | yes |
| `failed-!0-fc94ce18e` | `fc94ce18ef62` 2026-12-20 | Dana (Buffy D) | 1 | other: docs/agent/rules/AGENT_READING_MAP.md, docs/agent/rules/PLATFORM_RULES_FINDINGS.md, docs/agent/team/wire/INDEX.md … | yes |
| `failed-!0-0458d0f22` | `0458d0f2244e` 2026-12-20 | Dana (Buffy D) | 4 | other: docs/agent/rules/AGENT_READING_MAP.md, docs/agent/rules/PLATFORM_RULES_FINDINGS.md, docs/agent/team/wire/INDEX.md … | yes |
| `failed-1797749863135-5a330f759` | `5a330f759b66` 2026-12-20 | Buffy | 2 | src/ | yes |
| `failed-!c3eb44092` | `c3eb440929c9` 2026-12-20 | Dana (Buffy D) | 1 | other: docs/agent/rules/AGENT_READING_MAP.md, docs/agent/rules/PLATFORM_RULES_FINDINGS.md, docs/agent/team/wire/INDEX.md … | yes |
| `failed-1000000000000-c3eb44092` | `c3eb440929c9` 2026-12-20 | Dana (Buffy D) | 1 | other: docs/agent/rules/AGENT_READING_MAP.md, docs/agent/rules/PLATFORM_RULES_FINDINGS.md, docs/agent/team/wire/INDEX.md … | yes |
| `failed-1797740308758-a66301060` | `a66301060d0d` 2026-12-20 | Buffy | 1 | docs only | yes |
| `failed-1797739849375-0fb26a67d` | `0fb26a67dc87` 2026-12-20 | Buffy | 1 | src/ | yes |
| `failed-1797739624365-562508384` | `5625083843b7` 2026-12-20 | Buffy | 1 | docs only | yes |
| `failed-1797737865971-bbeca6ce9` | `bbeca6ce9a7f` 2026-12-20 | Buffy | 1 | docs only | yes |
| `failed-1797736156137-f27b84a57` | `f27b84a57c77` 2026-12-20 | Buffy | 1 | docs only | yes |
| `failed-1797733304232-41206474e` | `41206474ee56` 2026-12-20 | Buffy | 1 | src/ + scripts/ | yes |
| `failed-1797705683881-488e1ac` | `488e1ac3b632` 2026-12-19 | bo | 1 | src/ + scripts/ + .github/ | yes |
| `failed-1797703321087-bc9db99` | `bc9db994ac4c` 2026-12-19 | Buffy | 1 | .github/ | yes |
| `failed-1797695133961-0c60ee9f9` | `0c60ee9f9d39` 2026-12-19 | github-actions[bot] | 4 | src/ | yes |
| `failed-1797692190372-172557f` | `172557f831ec` 2026-12-19 | Buffy | 1 | docs only | yes |
| `failed-1797686330356-96695c14b` | `96695c14be3b` 2026-12-19 | bo | 1 | src/ + scripts/ + .github/ | yes |
| `failed-1797615146642-e419995` | `e4199957bbd8` 2026-12-18 | github-actions[bot] | 1 | src/ + scripts/ | yes |
| `failed-1797613867626-cc18c4edb` | `cc18c4edb8ff` 2026-12-18 | AskKim | 3 | src/ | yes |
| `failed-1797612385000-04ae037b7` | `04ae037b7a2f` 2026-12-18 | AskKim | 2 | docs only | yes |
| `failed-1797612878000-04ae037b7` | `04ae037b7a2f` 2026-12-18 | AskKim | 2 | docs only | yes |
| `failed-1797612344105-11404e263` | `11404e263b46` 2026-12-18 | Buffy B | 1 | src/ | yes |
| `failed-1797612012182-76316e9d6` | `76316e9d6456` 2026-12-18 | AskKim | 2 | src/ | yes |
| `failed-1797611344841-79ce55163` | `79ce55163b16` 2026-12-18 | AskKim | 1 | src/ | yes |
| `failed-1797610753000-e013225` | `e0132251159b` 2026-12-18 | Antigravity | 1 | docs only | yes |
| `failed-1797575283132-2330d7e14` | `22fe8ee451f4` 2026-12-18 | Buffy | 1 | src/ | yes |
| `failed-1797574747303-700b8ac1b` | `56bcd2f6f1b3` 2026-12-18 | Buffy | 1 | src/ | yes |
| `failed-1797568716539-66dc58078` | `077b6c3ceeab` 2026-12-18 | Buffy | 2 | src/ | yes |
| `failed-1797567297442-47a52e1f6` | `b57aeb396285` 2026-12-18 | Buffy | 2 | src/ | yes |
| `failed-1797561356608-c6a3ec026` | `c6a3ec0261ce` 2026-12-18 | AskKim | 1 | src/ | yes |
| `failed-1797560803614-ba0c63a63` | `ba0c63a636e6` 2026-12-18 | github-actions[bot] | 4 | src/ + scripts/ | yes |
| `failed-1797559222331-901c3f1cc` | `901c3f1cc09a` 2026-12-18 | github-actions[bot] | 1 | src/ + scripts/ | yes |
| `failed-1797556545115-3c44ea0` | `3c44ea0dfbd7` 2026-12-18 | Buffy | 1 | docs only | yes |
| `failed-1797555254357-8f2038c` | `8f2038c0aae1` 2026-12-18 | Buffy | 3 | src/ + scripts/ | yes |
| `failed-1797550588900-b8ad8fb` | `b8ad8fb9632a` 2026-12-17 | Buffy | 2 | docs only | yes |
| `failed-1797527697826-f4840e9bf` | `f4840e9bffb7` 2026-12-17 | AskKim | 11 | src/ | yes |
| `failed-1797526946390-1fbb42549` | `1fbb42549e7a` 2026-12-17 | AskKim | 8 | src/ | yes |
| `failed-1797525320018-99be4244f` | `99be4244f149` 2026-12-17 | AskKim | 6 | src/ | yes |
| `failed-1797524286873-2d02cff2a` | `2d02cff2a20a` 2026-12-17 | AskKim | 3 | src/ | yes |
| `failed-1797523526671-3d4bbb035` | `3d4bbb0358e5` 2026-12-17 | AskKim | 1 | src/ | yes |
| `failed-1797518590255-2ef613e` | `2ef613e9b63f` 2026-12-17 | AskKim | 3 | src/ | yes |
| `failed-1797518163259-be0f816` | `be0f816a21d3` 2026-12-17 | AskKim | 2 | src/ | yes |
| `failed-1797513218177-d1858b9` | `d1858b9a3c90` 2026-12-17 | Buffy | 1 | src/ | yes |
| `failed-1797511707187-8f6a2a6` | `8f6a2a68e394` 2026-12-17 | Buffy | 1 | src/ | yes |
| `failed-1797511978353-8f6a2a6` | `8f6a2a68e394` 2026-12-17 | Buffy | 1 | src/ | yes |
| `failed-1797510960478-ead403e` | `ead403edf359` 2026-12-17 | Buffy | 1 | src/ | yes |
| `failed-1797491050493-5875cc7a4` | `5875cc7a4f40` 2026-12-17 | Buffy | 1 | docs only | yes |
| `failed-1797489154244-4eb3f8235` | `4eb3f823541f` 2026-12-17 | Buffy | 1 | docs only | yes |
| `failed-1797487703458-caea70237` | `caea7023750c` 2026-12-17 | Buffy | 1 | docs only | yes |
| `failed-1797468022606-af3a8ed` | `af3a8ed9ff55` 2026-12-17 | AskKim | 5 | src/ + scripts/ + .github/ | yes |
| `failed-1797425408934-022acf1` | `022acf12d249` 2026-12-16 | Buffy B | 1 | other: KNOWLEDGE_BASE.md, docs/agent/rules/AGENT_READING_MAP.md, docs/agent/team/wire/INDEX.md … | yes |
| `failed-1797367089861-1f0f5dd` | `1f0f5dd26cc1` 2026-12-15 | Codebuff | 2 | src/ | yes |
| `failed-1797356690189-5eb25f8` | `5eb25f8ed445` 2026-12-15 | Codebuff | 4 | src/ | yes |
| `failed-1797356336034-73cc156` | `73cc156aa68e` 2026-12-15 | Codebuff | 1 | docs only | yes |
| `failed-1797345631077-5b2756b` | `5b2756bf33bc` 2026-12-15 | Bo | 1 | docs only | yes |
| `failed-1797248792945-1b464c7` | `1b464c7e5060` 2026-12-14 | AskKim | 1 | docs only | yes |
| `failed-1797237252837-bb175b0` | `bb175b0e87a3` 2026-12-14 | AskKim | 1 | docs only | yes |
| `failed-1797236923603-2ac15e1` | `2ac15e10cee1` 2026-12-14 | AskKim | 1 | docs only | yes |
| `failed-1797234804244-6379a85` | `6379a85a32a4` 2026-12-14 | Buffy | 1 | scripts/ | yes |
| `failed-1797235452598-6379a85` | `6379a85a32a4` 2026-12-14 | Buffy | 1 | scripts/ | yes |
| `failed-1797218912096-ddaaf4d` | `ddaaf4d667b6` 2026-12-14 | AskKim | 1 | src/ | yes |
| `failed-1797217669387-5ff6ad8` | `5ff6ad855ec0` 2026-12-14 | AskKim | 1 | src/ | yes |
| `failed-1797185538119-7bfdafa` | `7bfdafafe2a9` 2026-12-13 | Freebuff agent | 3 | src/ | yes |
| `failed-1797185550603-a19e47a` | `a19e47a6aefb` 2026-12-13 | Buffy | 5 | src/ | yes |
| `failed-1797185202449-c83dc12` | `c83dc12bb94d` 2026-12-13 | Freebuff agent | 2 | src/ | yes |
| `failed-1797174786868-2df7169` | `2df71695fa55` 2026-12-13 | AskKim | 1 | scripts/ + .github/ | yes |
| `failed-1797173867173-b76d123` | `b76d12319816` 2026-12-13 | Buffy | 2 | src/ + scripts/ | yes |
| `failed-1797173386933-5af885d` | `5af885dcd7f9` 2026-12-13 | Buffy | 1 | src/ + scripts/ | yes |
| `failed-1797156770805-dde575f` | `dde575f18ee1` 2026-12-13 | AskKim | 1 | src/ | yes |
| `failed-1797156386586-9045ee1` | `9045ee12ba84` 2026-12-13 | AskKim | 1 | src/ | yes |
| `failed-1797155995939-9dd1528` | `9dd152847a7a` 2026-12-13 | AskKim | 5 | src/ | yes |
| `failed-1797155489714-d7193ae` | `d7193ae49da8` 2026-12-13 | AskKim | 4 | src/ | yes |
| `failed-1797154823716-ed24e09` | `ed24e09b06d4` 2026-12-13 | AskKim | 2 | src/ | yes |
| `failed-1797153769659-bca31f3` | `bca31f335ba7` 2026-12-13 | Freebuff agent | 7 | src/ + scripts/ | yes |
| `failed-1797154069477-bca31f3` | `bca31f335ba7` 2026-12-13 | Freebuff agent | 7 | src/ + scripts/ | yes |
| `failed-1797117766000-a75228519` | `c8caf912310a` 2026-12-12 | AskKim | 3 | src/ | yes |
| `failed-1797117374000-a75228519` | `a75228519259` 2026-12-12 | AskKim | 2 | src/ | yes |
| `failed-1797117143000-baf844964` | `baf844964f81` 2026-12-12 | AskKim | 1 | src/ | yes |
| `failed-1797113785-645d8fd6` | `645d8fd692fd` 2026-12-12 | Buff | 1 | src/ | yes |
| `failed-1797111495-f1dcaa1b` | `f1dcaa1b94a5` 2026-12-12 | AskKim | 1 | src/ + scripts/ | yes |
| `failed-1797110972-c0022744` | `c00227445626` 2026-12-12 | AskKim | 1 | src/ + scripts/ | yes |
| `failed-1797109592-13418159` | `1341815983cd` 2026-12-12 | AskKim | 1 | src/ | yes |
| `failed-1797103517000-279aa35f` | `279aa35fccfb` 2026-12-12 | AskKim | 1 | src/ + scripts/ + .github/ | yes |
| `failed-1797102078-359e70c7` | `359e70c74c99` 2026-12-12 | AskKim | 3 | src/ | yes |
| `failed-1797101262000-d43a4994` | `d43a4994cc42` 2026-12-12 | t | 1 | src/ | yes |
| `failed-1797100847-82458abf` | `82458abfd1f3` 2026-12-12 | AskKim | 1 | src/ | yes |
| `failed-1797100247-286b9811` | `286b98116ad3` 2026-12-12 | AskKim | 2 | src/ | yes |
| `failed-1797099897-e2479ef4` | `e2479ef42d56` 2026-12-12 | AskKim | 1 | src/ | yes |
| `failed-1797098843-76f5125c` | `76f5125c6d24` 2026-12-12 | AskKim | 2 | src/ + scripts/ | yes |
| `failed-1797098156-23dd5fd1` | `23dd5fd1351d` 2026-12-12 | AskKim | 1 | src/ | yes |
| `failed-1797096328-8a605164` | `8a605164b1ec` 2026-12-12 | AskKim | 3 | src/ | yes |
| `failed-1797096109-411cb74f` | `411cb74f80fe` 2026-12-12 | AskKim | 2 | src/ | yes |
| `failed-1797095858-1abb00af` | `1abb00afd257` 2026-12-12 | AskKim | 1 | src/ | yes |
| `failed-1797092433-1fa08b17` | `1fa08b17795e` 2026-12-12 | AskKim | 1 | src/ | yes |
| `failed-1797073976176-4f3516b` | `4f3516beab8c` 2026-12-12 | AskKim | 1 | src/ | yes |
| `failed-1797026520000-5918cfc3` | `5918cfc3f141` 2026-12-11 | AskKim | 2 | src/ | yes |
| `failed-1797026000000-ff7e4add` | `ff7e4add20a6` 2026-12-11 | AskKim | 1 | src/ | yes |
| `failed-1797016914000-679b993` | `679b993a37c2` 2026-12-11 | AskKim | 1 | src/ | yes |
| `failed-1797012475681-379b89b` | `379b89b9a7b7` 2026-12-11 | AskKim | 1 | src/ | yes |
| `failed-1796948075751-170453d` | `170453d68b86` 2026-12-11 | AskKim | 2 | .github/ | yes |
| `failed-1796947821476-c5a0443` | `c5a04437ab92` 2026-12-11 | AskKim | 1 | .github/ | yes |
| `failed-1796945926109-4fae0e7` | `4fae0e7cb153` 2026-12-10 | AskKim | 2 | src/ + scripts/ | yes |
| `failed-1796945428143-3d0537f` | `3d0537fc1b0c` 2026-12-10 | AskKim | 2 | src/ + scripts/ | yes |
| `failed-1796945353862-cd0861b` | `cd0861b7955a` 2026-12-10 | AskKim | 1 | src/ + scripts/ | yes |
| `failed-1796914215225-b9e0c6c` | `b9e0c6c95365` 2026-12-10 | AskKim | 1 | docs only | yes |
| `failed-1796890053445-2605a30` | `2605a307c7bd` 2026-12-10 | AskKim | 1 | src/ | yes |
| `failed-1796889775055-8700bed` | `8700bed1909d` 2026-12-10 | AskKim | 1 | src/ | yes |
| `failed-1796889677656-fe2a310` | `fe2a3108f8a4` 2026-12-10 | AskKim | 1 | src/ | yes |
| `failed-1796884255253-99af2d6` | `99af2d68ccb6` 2026-12-10 | AskKim | 1 | src/ | yes |
| `failed-1796879838358-faaeb35` | `faaeb35448a5` 2026-12-10 | AskKim | 1 | src/ | yes |
| `failed-1796791294452-cec8a49` | `cec8a4944ee1` 2026-12-09 | AskKim | 1 | src/ | yes |

### Group (d) — merge-only, nothing of its own

| Branch | Newest commit | Author | Commits main lacks | Diff touches | Abandoned-looking name |
| --- | --- | --- | --- | --- | --- |
| `failed-1797818587977-290bc6a` | `290bc6a1b184` 2026-12-21 | Buffy | 1 | no own diff (merge of main only) | yes |

**Summary:** 439 remote branches other than `main` were read; 218 are unlanded by ancestry (18 source, 9 docs/other, 190 abandoned-looking, 1 merge-only), and 217 hold work `main` lacks.
