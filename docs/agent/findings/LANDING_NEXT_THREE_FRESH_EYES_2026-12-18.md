SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Landing next three fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/state/landing-next-three-2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/landing-next-three-2026-12-14.md)
on fresh `origin/main` `028d87e66` (`028d87e664a5d3c94b23abef8ffc3cdb5ec5f119`). The read started at
`80e0e4409`; the target page and the four proof files used for the breaks did not change between
those two tips. All 90 lines (72 non-blank, 5,530 bytes) were read word for word. Each path, file
name, commit, count, quoted wording, verdict and command was checked against the tree or a command
that ran on this machine. The source page was not edited; docs only. No code or copy changed.

**Result: 6 breaks. Fix status (2026-12-18): all 6 fixed in `c4934d5dd`; none was moot and none is open.**

| # | Lines | What the page says | What is true now | Proof | Proposed wording |
| --- | --- | --- | --- | --- | --- |
| 1 | 50 | Branch 1's audit gave 0 findings over 2,327 files on `b797a17ca`. | `audit:docs -- --check` on `b797a17ca` scans 2,328 files, 67 READMEs, 0 findings; `verify:gates` PASS also holds. | Worktree at `b797a17ca`, `./node_modules/.bin/tsx scripts/audit-docs.ts --check`: exit 0, `2328 files scanned, 67 README(s), 0 finding(s)`; `scripts/run-gates.ts`: exit 0, `[verify:gates] PASS`. | `0 findings over 2,328 files.` |
| 2 | 60 | Branch 2's audit gave 0 findings over 2,332 files on `ae455c3b2`. | `audit:docs -- --check` on `ae455c3b2` scans 2,333 files, 67 READMEs, 0 findings; `verify:gates` PASS also holds. | Worktree at `ae455c3b2`, same audit command: exit 0, `2333 files scanned, 67 README(s), 0 finding(s)`; same gates command: exit 0, `[verify:gates] PASS`. | `0 findings over 2,333 files.` |
| 3 | 77 | Branch 3's audit gave 0 findings over 2,333 files on `ce6dfd4fc`. | `audit:docs -- --check` on `ce6dfd4fc` scans 2,334 files, 67 READMEs, 0 findings; `verify:gates` PASS also holds. | Worktree at `ce6dfd4fc`, same audit command: exit 0, `2334 files scanned, 67 README(s), 0 finding(s)`; same gates command: exit 0, `[verify:gates] PASS`. | `0 findings over 2,334 files.` |
| 4 | 71-73 | "The ARBA readiness card says `15 things to fix in the 3-gen tree` with a line naming both parts (1 animal missing fields + 14 empty slots), instead of `15 3-gen nodes not filled` beside `14 missing ancestor slots`." | The card now reads `Not eligible for ARBA show registration yet — {X}/14 Gen 1–3 ancestors named` and its count line reads `{N} still needed: {N} recorded animal missing ARBA fields · {N} empty Gen 1–3 ancestor slots in the tree` for the 15 = 1 + 14 case. `15 things to fix in the 3-gen tree` now appears only on the chart badge. | `nl -ba src/components/pedigree/PedigreeControlsPanel.tsx` lines 429-431 and 449-464; `pedigreeScreenModes.render.test.tsx:389-392` forbids `things to fix` in the banner and `:429-443` asserts `15 still needed`, `1 recorded animal missing ARBA fields` and `14 empty Gen 1–3 ancestor slots in the tree`; `c493b5015` (2026-12-15) changed the card heading and line. | Mark the card wording as at landing, or give the current heading and count line: `Not eligible for ARBA show registration yet — X/14 Gen 1–3 ancestors named` and `15 still needed: 1 recorded animal missing ARBA fields · 14 empty Gen 1–3 ancestor slots in the tree`. |
| 5 | 56, 86-87 | "The breed-alias decision is left as a written finding"; under Left to do, "the breed-alias question in `docs/agent/findings/BREED_SPELLING_F10-4.md` is the owner's call (Option A, B or C)". | The question was ruled on 2026-12-14: Option C, warn on the Add form when a typed breed is a variety of a herd breed; an alias table stays a later path. The warning itself is not in source at `23380296f`. | `docs/decisions/decisions.json:1449` row `2026-12-14-breed-alias-warns-on-the-form-first`; `docs/agent/findings/BREED_SPELLING_F10-4.md:16-20, 74-76` records the ruling and says it landed in `e427e6403`; `git merge-base --is-ancestor e427e6403 origin/main` exit 0. | "The breed-alias question was ruled on 2026-12-14: Option C, warn on the form first (`2026-12-14-breed-alias-warns-on-the-form-first`, landed `e427e6403`); an alias table stays a later path and the warning is not in source yet." |
| 6 | 87-88 | "The `ARBA Reg (15)` chart badge is unchanged because the brief said not to touch the pedigree drawing." | The badge was later changed to name what it counts: it reads `{N} things to fix in the 3-gen tree` (or `thing` for one) and never bare `ARBA Reg (15)`. | `src/components/pedigree/PedigreeCanvas.tsx:193-195`; `src/components/__tests__/pedigreeScreenModes.render.test.tsx:446-466` expects `15 things to fix in the 3-gen tree` and `queryByRole(... /ARBA Reg \(15\)/)` null; commits `2b2e87c78` (test, 2026-12-16) and `29566336e` (fix, 2026-12-16); `docs/decisions/decisions.json:1431` row `2026-12-14-arba-reg-badge-names-the-thing`. | "The `ARBA Reg (15)` chart badge was later changed to name what it counts (`15 things to fix in the 3-gen tree`); fixed in `29566336e` and pinned in `2b2e87c78`." |

### Fix status (2026-12-18)

All 6 breaks were re-checked on fresh `origin/main` `f250d58f8` before editing: worktree audits at
`b797a17ca`, `ae455c3b2` and `ce6dfd4fc` again printed 2,328 / 2,333 / 2,334 files scanned
(67 READMEs, 0 findings); `PedigreeControlsPanel.tsx:429-431, 449-464` and
`PedigreeCanvas.tsx:193-195` still carry the current card and badge wording;
`docs/decisions/decisions.json:1431, 1449` hold both rows; and
`git merge-base --is-ancestor e427e6403 origin/main` exits 0. The source page was changed only in
the six places below, using the proposed wording in the breaks table; no code, copy or other rules
pages changed.

| Break at read | Status |
| --- | --- |
| 1: line 50 branch 1 audit count | Fixed in `c4934d5ddf36605f0d4bd08fe237984336d02d78` |
| 2: line 60 branch 2 audit count | Fixed in `c4934d5ddf36605f0d4bd08fe237984336d02d78` |
| 3: line 77 branch 3 audit count | Fixed in `c4934d5ddf36605f0d4bd08fe237984336d02d78` |
| 4: lines 71-73 ARBA readiness card wording | Fixed in `c4934d5ddf36605f0d4bd08fe237984336d02d78` |
| 5: lines 56, 86-87 breed-alias question | Fixed in `c4934d5ddf36605f0d4bd08fe237984336d02d78` |
| 6: lines 87-88 `ARBA Reg (15)` badge | Fixed in `c4934d5ddf36605f0d4bd08fe237984336d02d78` |

### What matched

- Header and shape: SPDX header, title, Last-Edited `2026-12-14`, Part 1 before Part 2, and the
  intro match. The page is 90 lines (72 non-blank, 5,530 bytes), last changed in
  `2b3f6a04dc8d76fa9c27a348f5b062d102a29040` on 2026-12-14T22:42:53+00:00. Its target blob at the
  read basis is `a87fd4ee32bb59dd5064d62ee678a0822191f11c`.
- Repo names: `AskKim/A3-5` is the dev copy and `AskKim/Pedigree` the live repo; the live hosting
  rule and `git remote -v` match.
- Tip warning and last tip: the page tells the reader to run `git fetch origin main` and
  `git log --oneline -1 origin/main`; both commands work. "Last main tip this page was read on is
  `ce6dfd4fc`" is true at its closing commit `2b3f6a04d` (parent `ce6dfd4fc`); the page itself warns
  the tip moves, so current main `028d87e66` is not counted as a break.
- Landing facts and train reports: all three branch tips (`acf61fbb9`, `f557953db`, `b019c7c63`),
  queue branches (`queue-1797286767745-abe14c0a6`, `queue-1797287433985-575baf6dc`,
  `queue-1797287805447-332b61779`), landed commits (`abe14c0a6`, `575baf6dc`, `332b61779`) and
  merges (`076e52262`, `ae455c3b2`, `ce6dfd4fc`) exist and are ancestors of `origin/main`. The
  queue names match each merge subject. GitHub commit statuses report `Landed on main as aee256f`,
  `ae455c3` and `ce6dfd4`; `aee256f` resolves to `aee256f02`, the auto-claim commit after `076e52262`
  that contains it, and the other two short hashes resolve to their merge commits.
- Branch 1 content: `docs/agent/state/fix-sample-count-gap.md` records the Goat 326 of 326 and
  Alpaca 358 of 358 counts, the 390 × 844 screenshots exist under
  `docs/screenshots/sample-count-gap-2026-12-14/`, and `speciesDataActions.test.ts` has
  `writes every sample row Getting Started offers, for every species`, which loops all 11
  `PREDEFINED_SPECIES_PRESETS` (`grep -c` found 11 `species-*` ids) and compares the offered bundle
  count to `countSpeciesTestingRecords`.
- Branch 2 content and conflicts: `src/domain/breedSpelling.ts`, the breed-default tests and
  `docs/agent/findings/BREED_SPELLING_F10-4.md` exist; `f557953db` changes the editor form default
  and adds herd spelling; `575baf6dc` touches `docs/agent/rules/AGENT_READING_MAP.md` and
  `docs/README.md`, and `npm run regen:agent-config` writes `AGENT_READING_MAP.md`. The three named
  gates (`verify:modules`, `verify:inventory`, `verify:agent-config`) are in `scripts/gates.json`;
  `scripts/list-modules.ts --write` and `scripts/verify-inventory.ts --write` exist and accept
  `--write`.
- Branch 3 content: `b019c7c63` changed only `PedigreeControlsPanel.tsx`, its tests, a domain test
  and docs, not drawing or counting rules; `332b61779` touches `docs/README.md` and
  `docs/agent/rules/AGENT_READING_MAP.md`, matching the named README conflict.
- Procedure and commands: `knowledge:write`, `rules:load`, `wire:index`, `plans:index`, `regen:agent-config`,
  `verify:gates`, `audit:docs` and `land` all exist in `package.json`; `plans:index` runs
  `scripts/remaining-work.ts`. Each branch merge commit (`abe14c0a6`, `575baf6dc`, `332b61779`)
  updates both `docs/agent/team/LANDED.md` and the state page, and puts its landing bullet at the
  end of the `### 2026-12-14` section. The `failed-*` quarantine rule matches
  `docs/agent/rules/LANDING.md:12-14`; no `failed-*` ref on the remote carries these three queue
  timestamps, and all three commit statuses are success.
- Scope claims: `git diff --name-only <merge>^1 <merge>` for `076e52262`, `ae455c3b2` and
  `ce6dfd4fc`, and the three branch commits, show no `scripts/chunk-budget.json`, `scripts/gates.json`,
  `.github/workflows/`, deploy or release file change. All paths the page names exist.

### Notes and what could not be verified

- Main moved from `80e0e4409` at the start of the read to `028d87e66` while the read was under way.
  `git diff --name-only 80e0e4409..HEAD` was empty for the target page, `BREED_SPELLING_F10-4.md`,
  `PedigreeControlsPanel.tsx`, `PedigreeCanvas.tsx` and `pedigreeScreenModes.render.test.tsx`; all
  line references and probes are against `028d87e66`.
- `docs/agent/team/LANDED.md:186` also repeats the stale breed-alias and `ARBA Reg (15)` left-to-do
  claims. That page is outside this read; noted only, not edited.
- The historical "none" and "one" conflict counts cannot be replayed from git; the named conflict
  files and the merge commits' touched files match the page. The 390 px browser walk was not rerun;
  the screenshots exist and the linked state page records the same measured counts.
- `AskKim/Pedigree` was not opened; the read-only live-repo claim matches the rules and the repo
  remotes.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `028d87e664a5d3c94b23abef8ffc3cdb5ec5f119` (`028d87e66`), read started
at `80e0e4409`; `docs/agent/state/landing-next-three-2026-12-14.md` is unchanged between the two
tips (blob `a87fd4ee32bb59dd5064d62ee678a0822191f11c`). The page is 90 lines, 72 non-blank, 5,530
bytes, last changed in `2b3f6a04d` on 2026-12-14T22:42:53+00:00. Read-only on the source page; docs
only; no code, copy, gate or test changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.4ccd4d6d4a38.json` |
| `git fetch origin main`; `git rev-parse`; `git diff --name-only 80e0e4409..HEAD -- <target and 4 proof files>` | read start `80e0e4409`, fresh `028d87e66`; no target/proof file changed; target blob `a87fd4ee32bb...` |
| `wc -l`, `grep -cv '^, `wc -c`; `git log -1 --format=... -- <target>` | 90 lines, 72 non-blank, 5,530 bytes; `2b3f6a04d` 2026-12-14T22:42:53+00:00 |`,  CODE2 ;  CODE3  | 90 lines, 72 non-blank, 5,530 bytes;  CODE4  2026-12-14T22:42:53+00:00 |
| `git show -s`, `git merge-base --is-ancestor` for tips, queue commits, landed commits, merges, `2b3f6a04d`, `e427e6403`, `2b2e87c78`, `29566336e` | all named commits exist; all tested ancestors return 0; merge subjects carry the three queue names |
| GitHub commit statuses API `commits/<sha>/statuses` for `abe14c0a6`, `575baf6dc`, `332b61779` | `merge-train` success: `Landed on main as aee256f`, `ae455c3`, `ce6dfd4`; `076e52262` is ancestor of `aee256f02` |
| Worktree audit at `b797a17ca`, `ae455c3b2`, `ce6dfd4fc`: `./node_modules/.bin/tsx scripts/audit-docs.ts --check` | exit 0; `2328 files scanned, 67 README(s), 0 finding(s)`; `2333 files scanned, 67 README(s), 0 finding(s)`; `2334 files scanned, 67 README(s), 0 finding(s)` (breaks 1-3) |
| Worktree gates at `b797a17ca`, `ae455c3b2`, `ce6dfd4fc`: `./node_modules/.bin/tsx scripts/run-gates.ts` | exit 0 on all three; `[verify:gates] PASS` |
| `git diff --name-only <merge>^1 <merge>` and branch commit file lists, filtered for budget/gate/deploy/release | no matching files in `076e52262`, `ae455c3b2`, `ce6dfd4fc`, `acf61fbb9`, `f557953db`, `b019c7c63`; landing merge diffs have no budget/gate/deploy path |
| Merge commit file lists (branches `abe14c0a6`, `575baf6dc`, `332b61779`) | each touches `docs/agent/team/LANDED.md` and `docs/agent/state/landing-next-three-2026-12-14.md`; landing bullets are last in the `### 2026-12-14` section at those commits |
| Package and script probe (`node -e` over `package.json`; `grep -- "--write"`; `grep` gates) | all eight named npm scripts exist; `list-modules.ts` and `verify-inventory.ts` support `--write`; `regen-agent-config.ts` writes `AGENT_READING_MAP.md`; the three gate names are in `scripts/gates.json`; `remaining-work.ts` owns `plans:index` |
| Source and test reads (`nl -ba`, `sed`, `grep`) | card breaks 4 at `PedigreeControlsPanel.tsx:429-431, 449-464`; badge break 6 at `PedigreeCanvas.tsx:193-195` and test `:446-466`; `BREED_SPELLING_F10-4.md:16-20, 74-76`; `decisions.json:1431, 1449`; `LANDED.md:186`; `fix-sample-count-gap.md` counts and 11 `species-*` presets |
| `npm run audit:docs -- --check` | exit 0; `4999 files scanned, 72 README(s), 0 finding(s)` |
| `npm run verify:agent-doc-links` | exit 0; `PASS — 4008 Markdown link(s) across 690 file(s)` and `143 #fragment(s)` |
| `npm run verify:gates` | exit 0; `[verify:gates] PASS` |
| `git diff --check` | exit 0, no output |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-10 | SPDX, title, Last-Edited, intro, repo names | match; `AskKim/A3-5` dev, `AskKim/Pedigree` live; `2b3f6a04d` |
| 14-24 | live-tip commands, summary table, closing tip | commands work; merges and 0-finding verdicts match; counts break rows 1-3; `ce6dfd4fc` true at closing commit and page warns tip moves |
| 30-40 | merge procedure, LANDED/state-page update, gates, queue path, quarantine | all commands exist; merge commits update both pages with end-of-section bullet; queue naming and `LANDING.md:12-14` match |
| 42-51 | Branch 1 tip, sample-door counts, test, landing, train report, gate/audit, conflicts | tips/counts/11-preset test/status/ancestry/PASS match; audit count break 1 |
| 53-67 | Branch 2 breed default/spelling, finding, landing, gates, conflict and rebuilt renders | branch files, conflict file, scripts, gate names and PASS match; audit count break 2; breed-alias open claim break 5 |
| 69-80 | Branch 3 ARBA card wording, drawing/counting rule, landing, gates, conflict | branch files, no drawing/count rule change, merge/status/conflict/PASS match; audit count break 3; current card wording break 4 |
| 82-90 | Left to do, final page commit, breed-alias, `ARBA Reg (15)` badge, budget/quarantine | final commit and no budget/gate landing changes match; breed-alias break 5; badge break 6; no matching failed refs |
