SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Merge Train additive README row resolver, 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

The Merge Train now resolves one narrow conflict itself. When two jobs add
different complete table rows inside an existing Markdown table in
`docs/README.md` or `docs/agent/README.md`, the train keeps both rows. It does
this only when every conflict hunk is complete table rows added by both sides.

Any edit or deletion of an existing line quarantines the branch. Non-row text,
a malformed row, or a conflict in any other file also quarantines it. The train
never uses a blanket union merge.

The red-first tests proved the fault first: before the fix, the second of two
queued branches was quarantined with `conflict in docs/README.md` and with
`conflict in docs/agent/README.md`. After the fix all 18 train tests pass. The
edit, delete, non-row and malformed-row tests stay green and prove `main` does
not move when the branch is quarantined.

The code landed through the Merge Train as `09ca3bd2d`. The landing rule in
`docs/agent/rules/LANDING.md` says the same thing as the train code.

## PART 2 — FOR AI / DEVELOPERS

- **Code:** `scripts/merge-train.ts` — `resolveAdditiveRowFile` and
  `resolveAdditiveRowText` read the three index stages, validate every conflict
  hunk with `git merge-file --diff3`, require an empty base hunk, complete
  filled table rows, no duplicate rows, and insertion inside an existing table.
  Only `docs/README.md` and `docs/agent/README.md` are allowed. Any other
  conflict keeps the old quarantine path.
- **Tests:** `src/domain/__tests__/mergeTrain.test.ts` covers both README files,
  an edit of an existing line, a deletion of an existing line, non-row text,
  and a malformed row. Each negative case asserts `main` stays at its previous
  SHA and the branch is parked as `failed-*`.
- **Proof before the fix:** `npx vitest run
  src/domain/__tests__/mergeTrain.test.ts` gave 2 failed and 16 passed. The two
  failed tests were the additive-row tests for `docs/README.md` and
  `docs/agent/README.md`; both expected 2 landed and got 1 landed with the
  second branch quarantined. After the fix the same file gave 18 passed.
- **Checks on the code landing:** `npx tsc --noEmit` exit 0; `npx vitest run
  src/domain/__tests__/mergeTrain.test.ts` 18/18; `npm run verify:landing-tree`
  PASS; `npm run verify:gates` PASS. `KNOWLEDGE_BASE.md` was rebuilt with
  `npm run knowledge:write`.
- **Landing:** branch `freebuff/55c84e46e942d2cddbafde3f` commit `80eae948f`,
  queue branch `queue-1797504194047-80eae94`, landed on `origin/main` as merge
  `09ca3bd2d`; the merge-train commit status says `Landed on main as 09ca3bd`.
- **Files changed:** `scripts/merge-train.ts`,
  `src/domain/__tests__/mergeTrain.test.ts`, `docs/agent/rules/LANDING.md`,
  `KNOWLEDGE_BASE.md`, this state page, the two README index rows, and the `bo`
  wire entry with rebuilt `INDEX.md`.
- **Untouched:** no `failed-*` branch was deleted; the prune, batch 2 and batch
  1 branches were not landed by this job; no prompt, scorecard, deploy file,
  budget, ceiling, keep-off file or `AskKim/Pedigree` file changed.
