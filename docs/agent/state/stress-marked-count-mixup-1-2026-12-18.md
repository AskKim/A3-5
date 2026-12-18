SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `STRESS-MARKED-COUNT-MIXUP-1` fixed (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Findings page: `STRESS_MARKED_COUNT_MIXUP_1_2026-12-18.md` — retired 2026-12-18; see docs/agent/state/stress-marked-count-mixup-1-2026-12-18.md.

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

- **Defect:** `STRESS-MARKED-COUNT-MIXUP-1` (row and failing check in the findings page).
- **Code:** `stressRowSetWritten` in `src/app/storageStressRun.ts`; `StorageStressPage.tsx`
  marked-count memo, edge batch storage, fixed-run partial storage and `FailureReport` label/time.
- **Tests:** `src/components/__tests__/storageStressPage.markedCount.test.tsx` (3 tests, red 3/3
  before fix), edge refusal expectation updated to distinct rows, `stressRowSetWritten` tests.
- **Checks:** focused 11 files / 80 tests passed; `npx tsc --noEmit` exit 0; `npm run verify:gates`
  passed; wire entry in `docs/agent/team/wire/chats.md`.
- **No change:** live repo, gates, ceilings, budget, master prompt, domain strict predicates,
  duplicate mirror release, or the Edge completed-batch report meaning.
