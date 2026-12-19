SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `STRESS-MARKED-COUNT-MIXUP-1` fixed (2026-12-18)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Findings page: `docs/agent/findings/STRESS_MARKED_COUNT_MIXUP_1_2026-12-18.md` — retired and removed in `ea885b4aa` (2026-12-18; listed in `docs/agent/state/findings-retirement-landed-2026-12-18.md:96`); old text in git at `ea885b4aa^:docs/agent/findings/STRESS_MARKED_COUNT_MIXUP_1_2026-12-18.md`.

Kim's Edge run reported 27,231 rows in 10 completed batches and the Clear card said 39,919 rows now
marked. The refused 11th batch had already written its profile, 11,543 animals and 1,154 breedings
before its photo write failed; those rows were really on disk (39,919 distinct rows after counting
the shared profile once). The page mixed the live progress counter with the snapshot for the card,
and Clear built its list from the whole refused batch, including the photo that was never written.
A failed Clear also said `Small run` because its error path hardcoded that label.

The fix makes the card, Clear question and Clear delete one set: generated stress rows only, from
the snapshot and the tables each run really wrote. A failed Clear names only the Clear, with its own
time and rows removed.

## PART 2 — FOR AI / DEVELOPERS

- **Fix commit:** `ce5299ab7` (`fix(stress): count only written generated rows for Clear`,
  2026-12-18T01:14:14Z, parent base `e41316a4c`).
- **Defect:** `STRESS-MARKED-COUNT-MIXUP-1` — defect row in git at
  `ea885b4aa^:docs/agent/findings/STRESS_MARKED_COUNT_MIXUP_1_2026-12-18.md:40-42`; failing check
  `src/components/__tests__/storageStressPage.markedCount.test.tsx` failed 3/3 on `ce5299ab7^` and
  passes after the fix.
- **Code:** `stressRowSetWritten` in `src/app/storageStressRun.ts`; `StorageStressPage.tsx`
  marked-count memo, edge batch storage, fixed-run partial storage and `FailureReport` label/time.
- **Tests:** `src/components/__tests__/storageStressPage.markedCount.test.tsx` (3 tests, red 3/3
  before fix), edge refusal expectation updated to distinct rows in
  `src/components/__tests__/storageStressPage.edge.test.tsx` (6 distinct rows), `stressRowSetWritten`
  tests in `src/app/__tests__/storageStressRun.test.ts`; the focused 11-file set also includes
  `src/storage/__tests__/storageStressWriteCost.test.ts`.
- **Checks:** focused 11 files / 80 tests passed; `npx tsc --noEmit` exit 0; `npm run verify:gates`
  passed; wire entry in `docs/agent/team/wire/chats.md`.
- **Docs:** `AskKim/buffy` `agent/PHONE_TEST_LIST.md` updated with the refused-batch note and the Clear row;
  `KNOWLEDGE_BASE.md` and both README rows refreshed.
- **Limits:** proven by jsdom page tests and domain/store tests; the changed page was not reopened
  on a physical phone in this run, and Kim's Cricket Icon 5 build still needs a Clear-count recheck
  after a refused Edge run.
- **No change:** live repo, gates, ceilings, budget, master prompt, domain strict predicates,
  duplicate mirror release, or the Edge completed-batch report meaning.
