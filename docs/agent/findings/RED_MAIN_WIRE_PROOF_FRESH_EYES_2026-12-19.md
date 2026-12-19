SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Red-main wire-proof state page fresh-eyes read — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/red-main-wire-proof-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/red-main-wire-proof-2026-12-15.md)
on fresh `origin/main` `967c4fdb2400c9e29dc3a256eed2fcc22778b66c`, fetched on 2026-12-19. All 52
lines (32 non-blank, 3,751 bytes) were read. The page was added and last changed in `17e004765`
(2026-12-15 04:17:29 UTC, parent `cc52f53d7`); blob
`2f8bc2373cb20caeb989e7a3f710de8aae6ed988`. It landed in merge `069bd0b4a` (2026-12-15 04:32:46
UTC, queue `queue-1797308912688-b937ace`) after branch merges `b22cc468c` and `b937aced2`. The target
state page, code, tests, plans, workflows and old wire entries were not edited; only this findings
page, one row in each README and one `chats` wire entry are added. The target state page already has
rows in `docs/README.md:464` and `docs/agent/README.md:413`, so no state row was added.

**Result: 5 breaks.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `6e4df3797`, commit `7eeb65ddf`).** All 5
breaks are fixed in [`docs/agent/state/red-main-wire-proof-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/red-main-wire-proof-2026-12-15.md)
in `7eeb65ddf` (break count stays 5): break 1 names the two tests (`storageStressPage.edge.test.tsx:147`
and `storageStressPage.finish.test.tsx:86`); break 2 credits `ed8b77495` with adding one 21:48 `bo`
entry that reached `main` in merge `cc52f53d7`; break 3 records the rule at `cc52f53d7`, marks
`851061591` as superseding it and `502b8211c` as the re-sign, and points at `AskKim/buffy`
`agent/team/WIRE_HOWTO.md` after `a1dc8c987` (both state README rows moved); break 4 says
full-suite totals were not recorded for that run and quotes the wire entry's targeted-test result;
break 5 fixes `docs/agent/README.md:413` to
`src/components/__tests__/storageStressPage.edge.test.tsx:196` and the final full stop. Old wire
entries are left as written history; a new `chats` wire entry records the fix and carries the
correction to the old `bo` wire entry. The read below is kept as written and the break count stays 5.

**Breaks.**

1. **Line 12 says `2afa92ca0` "updated one test"; it updated two tests.** The page says "Commit
   `2afa92ca0` changed the page label and updated one test". The commit diff changes two tests in
   two files: `src/components/__tests__/storageStressPage.edge.test.tsx:147` and
   `src/components/__tests__/storageStressPage.finish.test.tsx:86`, both replacing
   `/Bytes written by this run:/` with the new label. Smallest fix: replace "updated one test" with
   "updated two tests".
2. **Line 16 credits merge `cc52f53d7` with adding "`bo` entries dated `21:48`"; commit `ed8b77495`
   added one entry.** The page says "`cc52f53d7` added `bo` entries dated `21:48` with the heading
   `bo (chat: c8c703f)`." Commit `ed8b77495` (2026-12-15 03:48:42 UTC, "docs(storage-stress): final
   U4 walk on merged main") added one `bo` entry dated `21:48` with that heading; merge `cc52f53d7`
   is what carried it to `main` through second parent `dfc706454` (`ed8b77495` is an ancestor of
   `cc52f53d7`). Smallest fix: say "`ed8b77495` added one `bo` entry dated `21:48` with the heading
   `bo (chat: c8c703f)`, which reached `main` in merge `cc52f53d7`".
3. **Line 35 calls the entry valid under a rule that changed before the page landed, and cites a
   file no longer in this repo; `docs/README.md:464` repeats "valid".** The page says "The wire
   entry `bo (chat: c8c703f)` is valid: a person's wire entry may carry `--chat`, as
   `WIRE_HOWTO.md` says and `wire-append` and `parseHeading` in `scripts/lib/teamWire.ts`
   implement. The proof test's private parser was stale, not the wire." At `cc52f53d7`,
   `docs/agent/team/WIRE_HOWTO.md:80-81` and `CHANNEL.md:160-161` did allow `--chat` on a person's
   author. Commit `851061591` (2026-12-15 04:18:56 UTC, parent `f5785f433`) then changed
   `docs/agent/team/CHANNEL.md` to say a person's entry ends at their own name and carries no chat
   label, and the proof refuses it so the person re-signs without the label; `bea`'s wire entry at
   `docs/agent/team/wire/bea.md:57-61` records it, and `bo` re-signed without the suffix in
   `502b8211c` (entry dated `22:06`, on `main` through `f5785f433` at 04:12:41 UTC). The state page
   landed in `069bd0b4a` at 04:32:46 UTC, after that rule change. `WIRE_HOWTO.md` and `CHANNEL.md`
   were also moved out of A3-5 to `AskKim/buffy` in `a1dc8c987` (Batch 4; both README Batch 4 rows
   name them), so `WIRE_HOWTO.md` is not in the tree at the tip. `docs/README.md:464` repeats "the
   valid `bo (chat: c8c703f)` heading". Smallest fix: date-stamp line 35 as the rule at
   `cc52f53d7`, note that `851061591` superseded it and `502b8211c` re-signed the entry, point at
   `AskKim/buffy` `agent/team/WIRE_HOWTO.md`, and remove "valid" from line 35 and the README row.
4. **Line 45 says full-suite totals are recorded in the wire entry; the entry has no totals.** The
   page says "`bun run test` — pass; totals recorded in the wire entry and final report." The fix
   wire entry added in `17e004765` (`docs/agent/team/wire/bo.md:1106-1108`) records only `targeted
   test 3 passed, verify:wire and verify:wire-index PASS`; it gives no file or test totals.
   Smallest fix: give the measured full-suite totals, or replace the clause with what the wire entry
   records (`targeted test 3 passed, verify:wire and verify:wire-index PASS`).
5. **`docs/agent/README.md:413` names a test path that does not exist.** The row says
   `src/components/tests/storageStressPage.edge.test.tsx:196: it looked for ...`. The actual path,
   at `5976bf302` and at the tip, is `src/components/__tests__/storageStressPage.edge.test.tsx:196`
   (and the row ends `GiB..`). Smallest fix: replace `tests/` with `__tests__/` and use one full stop
   after the quoted label.

**What matched.**

- **First failure on `5976bf302`.** GitHub API run `49458602019` is Deploy to GitHub Pages on
  `main` at `5976bf30243cbd0a1f460e8af505631fa640b922`, conclusion `failure`; job `152249864123`
  (`build`) failed at step 5 `Run domain unit tests`. Its check annotation names
  `src/components/__tests__/storageStressPage.edge.test.tsx:196` with
  `TestingLibraryElementError: Unable to find an element with the text: /Bytes written by this
  run: 2\\.0 GiB\\./`. The test name `storageStressPage.edge.test.tsx > Find the edge stops at the
  tool cap > says the cap, not the phone, ended the run` matches the two `describe`/`it` lines
  (`182-183`) in that file at `5976bf302`. A replay at `5976bf302` gives `Test Files 1 failed (1)`,
  `Tests 1 failed | 3 passed (4)`, failing at line 196.
- **Label change, cap test and deploy timeline.** `2afa92ca0` changed the page label to `Bytes
  written by this run (includes rewrites):` and updated the two tests above; `0b8959595` added the
  cap test with the old label; `7b0d26337` (parents `07d2e4b9c` and `fa3d45e1e`) is the first tree
  carrying both (`0b8959595` is an ancestor of the first parent, `2afa92ca0` of the second). Deploy
  run `49456987216` failed on `c3eaee64c`; runs `49457795565` on `35811500d`, `49458602019` on
  `5976bf302` and `49459519459` on `cc52f53d7` also failed (`failure`). `cc52f53d7` carries the new
  label at `storageStressPage.edge.test.tsx:196`, clearing the first failure.
- **Second failure on `cc52f53d7`.** Run `49459519459` failed; job `152252916006` (`build`) failed at
  step 5 `Run domain unit tests`, and its check annotation names
  `src/domain/__tests__/agentWirePlainTextProof.test.ts:100` with
  `AssertionError: expected null not to be null` at `:100:24`. A replay at `cc52f53d7` gives
  `Test Files 1 failed (1)`, `Tests 1 failed | 2 passed (3)`, failing at `:100:24`.
- **Parser and fix.** At `cc52f53d7`, `headingAuthor` accepts only a bare roster person or `chats
  (chat: <label>)`, and the test at lines `90-100` reads only the newest entry; at `5976bf302` the
  newest `bo` heading was `21:37`, and the `21:48` `bo (chat: c8c703f)` entry is present only at
  `cc52f53d7`. `scripts/lib/teamWire.ts` reads the shape in `parseHeading`, and `wire-append --chat`
  allows a person's own chat label. The `17e004765` diff adds `PERSON_CHAT_HEADING`, accepts `bo
  (chat: c8c703f)`, rejects `bo (chat: )` and `nobody (chat: c8c703f)`, keeps `chats` without a
  label and `nobody` rejected, and adds those positive and negative expects (test lines `83-93`).
  No existing assertion was removed; `docs/agent/known-red-tests.json` is unchanged. A replay at
  `17e004765` of both focused files gives `Test Files 2 passed (2)`, `Tests 7 passed (7)`; the tip
  also gives `7 passed (7)`. The test still accepts `bo (chat: c8c703f)` at
  `agentWirePlainTextProof.test.ts:88`, matching the page's description of the fix.
- **Footprint and not-touched list.** `17e004765` changes only `KNOWLEDGE_BASE.md`, `docs/README.md`,
  the target state page, `docs/agent/team/wire/INDEX.md`, `docs/agent/team/wire/bo.md` and
  `src/domain/__tests__/agentWirePlainTextProof.test.ts`. It touches no prompt, scorecard, deploy
  file, budget, keep-off list or `known-red-tests.json`. The fix wire entry is at `bo.md:1106-1108`;
  `bo`'s 22:06 re-sign entry is at `bo.md:1110-1114` (added in `502b8211c`).
- **Page history, landing and README rows.** The target page has one commit, `17e004765`, parent
  `cc52f53d7`, and is an ancestor of `origin/main` through merge `069bd0b4a`. Both README state rows
  exist and both links resolve; `docs/README.md:464` was added in `17e004765`, and
  `docs/agent/README.md:413` was added later in `9edfad5b7` (the wrong path is in that row). The page
  makes no landing claim; the landing merge is `069bd0b4a`.

### What could not be checked

- The full-suite runs: `bun run test` on `5976bf302` (`1 failed | 734 passed (735)` files, `1 failed
  | 7855 passed (7856)` tests) and the fix-tip pass and totals. Only the focused files were replayed
  at `5976bf302`, `cc52f53d7`, `17e004765` and the tip.
- The fix-tip `npx tsc --noEmit`, `npm run verify:gates` and `npm run build`; the "final report" named
  on line 45 is not in this repo.
- The `AskKim/Pedigree` and `release` branch tips named in the Not touched section.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `967c4fdb2400c9e29dc3a256eed2fcc22778b66c`, fetched 2026-12-19.
Target page 52 lines, 32 non-blank, 3,751 bytes, blob
`2f8bc2373cb20caeb989e7a3f710de8aae6ed988`; commit `17e004765` (parent `cc52f53d7`), landing merge
`069bd0b4a` (parents `33a22b801` and `b937aced2`, queue `queue-1797308912688-b937ace`), branch merges
`b22cc468c` and `b937aced2`.

**Checks run.** Read all 52 target lines; `git show`, `git log`, `git diff`, `git merge-base
--is-ancestor` and `git rev-parse` on `2afa92ca0`, `0b8959595`, `7b0d26337`, `c3eaee64c`,
`35811500d`, `5976bf302`, `cc52f53d7`, `dfc706454`, `ed8b77495`, `17e004765`, `502b8211c`,
`851061591`, `a1dc8c987` and `9edfad5b7`; GitHub API run, job and check-annotation reads for
`49458602019`, `49456987216` and `49459519459` plus deploy run list around 2026-12-15 03:00-05:00
UTC; detached worktrees at `5976bf302`, `cc52f53d7` and `17e004765` running the cited focused files
(`storageStressPage.edge.test.tsx` at 5976: `1 failed | 3 passed`; `agentWirePlainTextProof.test.ts`
at cc52: `1 failed | 2 passed`; both at `17e004765`: `7 passed`); current tip running both files
(`2 passed (2)`, `7 passed (7)`); source reads in the state page, fix test, `teamWire.ts`,
`storageStressPage.edge.test.tsx` at 5976 and cc52, `bo.md`, `bea.md`, both README rows,
`docs/agent/README.md`, `docs/README.md` Batch 4 rows, `known-red-tests.json` and `WIRE.md`. No
target page, code, test, plan, workflow or old wire entry changed.

**Break count.** 5: line 12 "updated one test" vs two tests in two files; line 16 credits
`cc52f53d7` with adding one 21:48 `bo (chat: c8c703f)` entry (commit `ed8b77495` wrote it); line 35
calls the entry valid after `851061591` made a person's entry carry no chat label and cites
`WIRE_HOWTO.md`, which moved to `AskKim/buffy` in `a1dc8c987` (`docs/README.md:464` repeats
"valid"); line 45 says full-suite totals are in the wire entry, which records only targeted test 3
passed and `verify:wire`/`verify:wire-index` PASS; `docs/agent/README.md:413` names
`src/components/tests/storageStressPage.edge.test.tsx:196` instead of
`src/components/__tests__/storageStressPage.edge.test.tsx:196`.

**Fix round (2026-12-19).** State page fix `7eeb65ddf` on top of fresh `origin/main` `6e4df3797`
addresses breaks 1-5 as recorded in PART 1 and moves both state README rows (`docs/README.md`,
`docs/agent/README.md`). This fix-status block, this note, the new `chats` wire entry and its
correction to the old `bo` wire entry are added in the follow-up docs commit. Checks re-run on the
fix tree: `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:wire`,
`npm run verify:wire-index`, `npm run verify:gates`, `git diff --check`; focused
`agentWirePlainTextProof.test.ts` and `storageStressPage.edge.test.tsx` replay 2 files / 7 passed.

**Checks on this docs commit.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:gates`, `git diff --check`.
