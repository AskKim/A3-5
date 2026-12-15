SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# BCS old scores — `BCS-OLD-SCORES-1` — 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Branch:** `fix/bcs-old-scores-2026-12-15`
**Base:** fresh `origin/main` at `0ed1689d3` (landed merge `6b8823d24`); merged fresh `origin/main` `0aa97198d` before landing
**Finding row:** C22 in [`FRIEND_READY_FLOOR.md`](./FRIEND_READY_FLOOR.md) (beside C20, the body-condition two-scale row)

## PART 1 — FOR HUMANS

### What was wrong

A landing earlier today changed body condition scoring from 1–5 to 1–9 (`BODY-CONDITION-TWO-SCALES-1`). Scores saved before that change carried no scale tag, so an old `3` saved on 1–5 was read and shown as `3/9` — a different meaning. The stored number itself was never changed; the label was wrong.

### Before (recorded before any code changed)

Built app served on the chat preview at 390 × 844 and 1280 × 900. Fresh Rabbit workspace, one animal added through the UI:

- Name `Willow`, Doe, New Zealand Red, DOB 2025-03-01, weight 10.5 lb.
- On the animal record: `Log Weight / Care` → type `Health Score / BCS` → short summary `Old 1–5 condition check` → body condition score `3` → `Save Entry`.

This is what the keeper saw before:

- **Animal record, Weight & Care Journal (390 and 1280):** `Old 1–5 condition check` / `Dec 15, 2026 · Health Score / BCS · BCS 3/9`. The old 3 on the 1–5 scale was labelled 3/9.
- **Bench, body condition card:** `Body Condition Score (BCS)` / `Latest: 3/9 (Dec 15, 2026)`, under `1–9 scale: 1 = thin, 5 = ideal, 9 = obese`.
- **Bench, queue row for Willow:** `Doe · 10 lb 8 oz · BCS 3/9`.
- **Bench, saved-session summary chip:** `BCS 7` (no scale).
- **Print / report `Body Condition & Parasite Score Report`:** the `BCS` column printed bare `3.0` and `Average BCS` printed bare `3.00`, mixing 1–5 and 1–9 in one average.
- **JSON backup/export (`careLogs`):** `"bodyConditionScore": 3` with no scale tag; an import read it back as plain `3`.
- **SQLite database (`care_logs`):** stored only `body_condition_score = 3`; no scale column.

Before screenshots under `docs/agent/state/bcs-old-scores-2026-12-15/`:
`390x844-before-record.png`, `390x844-before-bench-latest.png`, `390x844-before-bench-queue.png`, `1280x900-before-record.png`, `1280x900-before-bench-latest.png`, `1280x900-before-bench-queue.png`.

### Every place a stored BCS appears (before and after)

| # | Place a keeper sees / export carries the score | File and line before | What it showed before | What it shows after |
| --- | --- | --- | --- | --- |
| 1 | Animal record care-journal history row inline detail | `src/components/herd/HerdCareJournal.tsx:528` (`BCS ${log.bodyConditionScore}/9`) | `BCS 3/9` for an untagged old `3` | `BCS 3/5` for an old untagged `3`; `BCS 7/9` for a new `7` (`HerdCareJournal.tsx:542`) |
| 2 | Animal record care-journal history row title | `src/components/herd/HerdCareJournal.tsx` title line (`log.title \|\| log.type`), default Bench title at `src/domain/bench.ts:335` | Bench-created old log showed `Body Condition Score (3)` with a bare number | Old generated title displays as `Body Condition Score (3/5)` without rewriting the stored title; new saved title is `Body Condition Score (7/9)` |
| 3 | Animal record new-entry form copy & save | `src/components/herd/HerdCareJournal.tsx:404-444`, `HerdScreen.tsx:1037` | Form named 1–9 for a new entry; saved the number with no scale tag | Form stays 1–9 (new entries default 1–9); `HerdScreen.tsx:1039` saves `bodyConditionScale: 9` with each new health score |
| 4 | Bench latest score | `src/components/BenchScreen.tsx:1024-1026` (`${activeRow.latestBcs}/9`) and `src/domain/bench.ts:143-159, 213-223` | `Latest: 3/9 (date)` for an untagged old `3` | `Latest: 3/5 (date)` for an old `3`, with the quiet line below; `Latest: 7/9 (date)` for a new `7`, no quiet line (`BenchScreen.tsx:1026-1035`) |
| 5 | Bench queue row | `src/components/BenchScreen.tsx:1393` (`· BCS ${row.latestBcs}/9`) | `· BCS 3/9` for an untagged old `3` | `· BCS 3/5` for an old `3`; `· BCS 7/9` for a new `7` (`BenchScreen.tsx:1400`); fits at 390 px, no fallback needed |
| 6 | Bench saved-session summary chip | `src/domain/bench.ts:344` (`summaryParts.push('BCS ${validBcs}')`), shown in `BenchScreen.tsx` session summaries | `BCS 7` (no scale) | `BCS 7/9` (`bench.ts:356`) |
| 7 | Bench new-entry title & scale tag stored in the log | `src/domain/bench.ts:334-338` (`title: Body Condition Score (${validBcs})`, `bodyConditionScore: validBcs`) | `Body Condition Score (7)` saved with no scale tag | `Body Condition Score (7/9)` saved with `bodyConditionScore: 7` and `bodyConditionScale: 9` (`bench.ts:348-350`) |
| 8 | Print / report `Body Condition & Parasite Score Report` row | `src/domain/reportGenerators/reports/healthReports.ts:124,140` (`bcs.toFixed(1)`) | Bare `3.0`, no scale | `3.5/5` for an old score, `7.0/9` for a new score (`healthReports.ts:127-142`; `formatReportBodyCondition`) |
| 9 | Print / report `Average BCS` summary metric | `src/domain/reportGenerators/reports/healthReports.ts:145-147,168` (`meanBcs`) | Bare `Average BCS 3.00`, mixing scales | Split and labelled: `Average BCS (1–5)` = `3.50/5`, `Average BCS (1–9)` = `7.00/9`; never mixes scales (`healthReports.ts:136-162`) |
| 10 | Report CSV / printable HTML export | `src/domain/reportGenerators.ts` `exportReportToCsv` / `buildPrintableReportHtml`, called from `ReportsScreen.tsx` | Bare `BCS` cells and `Average BCS` | Same labelled cells and split averages (`3.5/5`, `7.0/9`, `Average BCS (1–5)`, `Average BCS (1–9)`) because both exports use the report cells/metrics |
| 11 | JSON workspace backup / species backup (`careLogs`) | `src/domain/syncAndExports.ts:655-690` and `:814-839`; `src/domain/workspaceBackupParsing.ts:737` | Bare `bodyConditionScore`, no scale field | New scores export `bodyConditionScale: 9`; old untagged scores export no scale field and stay untagged; `workspaceBackupParsing.ts:736-740` reads and preserves the tag |
| 12 | SQLite local database (`care_logs`) and its row mapper/writer | `src/storage/sqliteSchema.ts:212`, `src/storage/webSqliteSchema.ts:79`, `src/storage/sqliteRowWriters.ts:415-432`, `src/storage/sqliteRowMappers.ts:699` | Only `body_condition_score`, no scale column | Schema v18 adds `body_condition_scale INTEGER NOT NULL DEFAULT 0` (`sqliteSchema.ts:213`; migration in `webSqliteSchema.ts:80`); writer stores `9`/`5` or `0` for untagged old rows (`sqliteRowWriters.ts:433`); mapper omits the field for `0`, so old rows stay untagged (`sqliteRowMappers.ts:700-701`) |
| 13 | Care-log model and sync sanitization allowlist | `src/domain/models/herdRecords.ts:295`, `src/domain/inputSanitization.ts:248` | `bodyConditionScore` only, no scale field | `bodyConditionScale?: 5 \| 9` on `CareLog` (`herdRecords.ts:297`) and allowed in the careLog sanitization allowlist (`inputSanitization.ts:249`) |

Checked and not a score display: pedigree `.HTM` / PDF and binder do not print a body condition score; species dashboard and Shortcuts mention `BCS` as a feature name, not a stored score. Report/print is hidden by the default module setup in this build, but its generated cells/metrics and CSV/print export are fixed and covered by domain tests.

### Bea's four points — what was done

1. **Scale tag on each score.** Added `bodyConditionScale?: 5 | 9` to `CareLog`, with shared rules in `src/domain/bodyConditionScale.ts`. New scores from the animal record and Bench save `9`; old entries with no tag resolve as `5` and keep no tag on disk/export. SQLite has `body_condition_scale` (schema v18; migration adds it to a v17 database with default `0`).
2. **Scale wherever a score is shown.** `BCS 3/5` / `BCS 7/9` on the animal record and Bench latest/queue; report rows `3.0/5` / `7.0/9`; report averages split as `Average BCS (1–5)` and `Average BCS (1–9)`; CSV/print carry those same labelled cells and metrics; session chip `BCS 7/9`; JSON/SQLite persistence carries the tag.
3. **Quiet line beside an old editable score.** Exact text on the care-journal old-score row and beside Bench's old `Latest` score: `Saved on the old 1–5 scale. Enter a new score to move it to 1–9.` New scores show no line.
4. **Never convert or renumber a stored value.** The old `3` stays `3` with no scale tag in storage/export; only its displayed label becomes `3/5`. Entering a new score adds a new log with `7` and `bodyConditionScale: 9`; the old log is untouched.
5. **Phone width.** No fallback was needed: at 390 × 844 the record row, Bench latest and queue row all fit `3/5` and `7/9` (the quiet line wraps below the old score). Kept the full scale label rather than abbreviating.

### After browser proof (built app, 390 × 844 and 1280 × 900)

Built app served fresh on the chat preview at 390 × 844 and 1280 × 900 with the new bundle (screenshots on `index-DDmtPeJj.js`; the final keeper build, 379,526 B, was rechecked after clearing the SW cache and showed the same old/new readings persisted). To load old data the same way a keeper would, the workspace backup was restored with one untagged `Health Score / BCS` log (score `3`, title `Body Condition Score (3)`, no `bodyConditionScale`):

- **Old score loaded:** animal record showed `Body Condition Score (3/5)` / `Nov 10, 2026 · Health Score / BCS · BCS 3/5`, with the quiet line `Saved on the old 1–5 scale. Enter a new score to move it to 1–9.`; Bench showed `Latest: 3/5 (Nov 10, 2026)` with the quiet line and queue row `Doe · 10 lb 8 oz · BCS 3/5`. No screen showed `3/9` for it.
- **New score saved through the animal record form:** entered `7` on `Dec 15, 2026` with summary `Current 1–9 condition check`; record then showed the new row as `Dec 15, 2026 · Health Score / BCS · BCS 7/9` beside the untouched old `Nov 10, 2026 · Health Score / BCS · BCS 3/5` row with its quiet line; Bench showed `Latest: 7/9 (Dec 15, 2026)` and queue row `Doe · 10 lb 8 oz · BCS 7/9`, with no quiet line beside the new latest score.
- **Read back after a full reload:** record still showed old `3/5` with quiet line and new `7/9`; Bench after reload still showed `Latest: 7/9` and queue `BCS 7/9`.

After screenshots under `docs/agent/state/bcs-old-scores-2026-12-15/`:
`390x844-after-old-record.png`, `1280x900-after-old-record.png`,
`390x844-after-old-bench-latest.png`, `1280x900-after-old-bench-latest.png`,
`390x844-after-old-bench-queue.png`, `1280x900-after-old-bench-queue.png`,
`390x844-after-new-record.png`, `1280x900-after-new-record.png`,
`390x844-after-bench-latest.png`, `1280x900-after-bench-latest.png`,
`390x844-after-bench-queue.png`, `1280x900-after-bench-queue.png`.

### Tests (red-first)

Before any source change, the new/modified tests were run and failed: **8 files, 16 failed, 136 passed**. After implementation they pass.

- `src/components/__tests__/herdRegistry.render.test.tsx`: old untagged `3` reads `Body Condition Score (3/5)`, `BCS 3/5`, never `3/9`, shows the exact quiet line, stored `3` and absent tag unchanged; saving a new record score `7` passes `bodyConditionScore: 7, bodyConditionScale: 9` and leaves the old log untouched; existing new-score fixture now carries `bodyConditionScale: 9`.
- `src/components/__tests__/benchScreenFlows.render.test.tsx`: old untagged `3` shows `Latest: 3/5` and queue `BCS 3/5`, never `3/9`, quiet line present; new `7` shows `Latest: 7/9`, queue `BCS 7/9`, quiet line absent; stored old log unchanged.
- `src/domain/__tests__/bench.test.ts`: new commit plan saves `bodyConditionScale: 9`, title `Body Condition Score (3.5/9)`, summary `BCS 3.5/9`, stored score unchanged; queue resolves untagged old `3` to scale `5` and new `7` to scale `9` without rewriting stored values.
- `src/hooks/__tests__/careAndBreedingWritesResiduals.test.ts`: new Bench entry for `7` saves tag `9`, summary `BCS 7/9`, old untagged `3` unchanged; existing new-score summary now expects `BCS 3/9` and saved tag `9`.
- `src/domain/__tests__/reportGenerators.test.ts`: old row `3.5/5`, new row `7.0/9`; mixed report has separate `Average BCS (1–5)` = `3.50/5` and `Average BCS (1–9)` = `7.00/9`; CSV and printable HTML carry labels.
- `src/domain/__tests__/bcsOldScores.test.ts`: JSON backup keeps old untagged `3` with no scale field and round-trips new `7` with tag `9`; old stored value never rewritten.
- `src/storage/__tests__/snapshotRestoreRoundTrip.test.ts`: SQLite round-trip keeps old `3` untagged and new `7` with `bodyConditionScale: 9`.
- `src/storage/__tests__/schemaMigrations.test.ts`: expects schema version `18`, adds fixture `17: 0`, and proves a v17 database gains `body_condition_scale` and stamps version `18`.

### Room

Keeper entry before: **379,477 B** (1,451 B room under the existing ceiling). After: **379,522 B** (final merged keeper build `dist/assets/index-Ds7HVZgg.js`), growth **+45 B**, remaining room **1,406 B**. No ceiling, budget, gate or deploy file was touched. `verify:gates`, `preflight:lint`, `gen-preflight`, `verify:chunks`, `verify:bundle-budget`, `verify:dual-audience`, `verify:agent-doc-links` and `verify:licence` all pass.

## PART 2 — FOR AI / DEVELOPERS

### Source changes

- `src/domain/bodyConditionScale.ts` (new): `BodyConditionScale`, `OLD_BODY_CONDITION_SCALE`, `NEW_BODY_CONDITION_SCALE`, `OLD_BODY_CONDITION_NOTE`, `normalizeBodyConditionScale`, `resolveBodyConditionScale`, `isOldBodyConditionScale`, `formatBodyConditionScore`, `formatReportBodyCondition`.
- `src/domain/models/herdRecords.ts`: `CareLog.bodyConditionScale?: 5 | 9`.
- `src/domain/inputSanitization.ts`: `bodyConditionScale` in careLog allowlist.
- `src/components/HerdScreen.tsx`: tags new health-score saves with `NEW_BODY_CONDITION_SCALE` (9).
- `src/domain/bench.ts`: `latestBcsScale`, resolves scale from each log (default 5 for untagged), new BCS log stores scale 9 and title `Body Condition Score (x/9)`, summary `BCS x/9`.
- `src/components/BenchScreen.tsx`: Latest uses `latestBcs/latestBcsScale`, quiet line for scale 5, queue row uses `latestBcs/latestBcsScale`.
- `src/components/herd/HerdCareJournal.tsx`: history detail `formatBodyConditionScore(score, resolveBodyConditionScale(log))`, generated old title labelled with `/5` without rewriting stored title, quiet line on old editable score rows; form remains 1–9 for new entries.
- `src/domain/reportGenerators/reports/healthReports.ts`: row `formatReportBodyCondition`, averages split `bcsListOld` / `bcsListNew` with labelled metrics.
- `src/domain/workspaceBackupParsing.ts`: reads `bodyConditionScale` through `normalizeBodyConditionScale` and only includes it when valid (old logs stay untagged).
- `src/storage/sqliteSchema.ts`, `webSqliteSchema.ts` (v18 + ALTER), `sqliteRowWriters.ts` (`body_condition_scale` stored 9/5 or 0), `sqliteRowMappers.ts` (maps 9/5, omits field for 0).

### Proof commands

- Red-first targeted vitest run: `RED_EXIT:1`, `Test Files 8 failed (8)`, `Tests 16 failed | 136 passed (152)` (one file had an extra test added before the final run).
- Green targeted run: all 9 files / 158 tests passed on the merged tree (the 8 red-first files plus `reportsPhase1.test.ts`); `npx tsc --noEmit` exit 0; `npm run build` exit 0.
- Browser proof run on the built app at `https://pv-9d193ec95c1d-agent37-7c2b582a-2777-4cce-bad2-77f8fc281b9c.freebuff.site` after clearing the old service worker cache and loading the new bundle.
