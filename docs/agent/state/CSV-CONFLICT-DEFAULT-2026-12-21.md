SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — CSV conflict default starts on the current herd value (OWNER-CALLS-ANSWERED-1 K1) — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `OWNER-CALLS-ANSWERED-1` row K1 (`CSV-IMPORT-CLICKS-1`), from Kim's decision at 19:16 Central on 2026-12-21 in `AskKim/staging` `plans/decisions-owner-calls-2026-12-21.md`.
**Base:** fresh `origin/main` `94e05e9c4` from `AskKim/A3-5`.
**Scope:** K1 only. Code and its pinned test, the owner-call record, and this page. K2 and K3 are not in this landing.

## PART 1 — FOR HUMANS

Kim's rule: when a CSV import finds an animal already in the herd, the current herd value starts every field that disagrees. Before this change, the weight field started on the incoming file value. It now starts on `Current in App` like every other normal field.

What a keeper sees:

- If the CSV has a different weight for an animal already in the herd, the review panel starts with the current herd weight selected. The keeper can still pick `Incoming Import` or the bulk buttons.
- Notes still start on `Combine Both`, so two notes are kept together as before.
- The archived flag is unchanged: a row that says archived still starts on incoming, as the row intends to file the animal away.
- Every other conflicting field still starts on the current herd value.

No keeper-visible words changed. The review sentence does not name weight as incoming, so no copy was edited and no Bea wording read was needed.

## PART 2 — FOR AI / DEVELOPERS

- **Decision file:** `AskKim/staging` `plans/decisions-owner-calls-2026-12-21.md` (86ed52d), workorder `plans/workorder-owner-calls-answered-1.yaml` (c57aeba).
- **Source change:** `src/domain/importers/conflictResolver.ts`:
  - weight contradiction near line 342: `defaultChoice: 'incoming'` -> `'existing'`.
  - resolution fallback near line 487: `selections[...] || 'incoming'` -> `|| 'existing'`, so an omitted weight choice also keeps the current herd value.
- **Defaults checked in the same file:** text fields use `existing` (or `combine` where `supportsCombine` is true for notes); sex, status, birth date, parents and other text use `existing`; archived stays `incoming` when the incoming row is archived else `existing`.
- **Copy check:** `src/components/external-importer/ImportReviewSection.tsx` shows `Current in App`, `Incoming Import` and `Combine Both` with a check on the selected value. Its sentence says `Click the value you want to keep for each contradicting field below (or apply a bulk rule).` It does not name weight as incoming, so no copy edit.
- **Owner queue:** removed the answered `decision-csv-conflict-default` row from `src/domain/humanAttentionRegister.ts` and recorded Kim's answer in `docs/agent/state/OWNER-CALLS-2026-12-21.md`.
- **Tests:** updated the weight-default expectation in `src/domain/__tests__/domainImporterResiduals.test.ts` from `incoming` to `existing`, and the merge test now also checks that no explicit weight choice keeps the current value.
- **Checks:** `npx vitest run src/domain/__tests__/domainImporterResiduals.test.ts` — 1 file, 47 tests pass; `npm run lint` (`tsc --noEmit`) — PASS; `npm run verify:human-register` — PASS (58 open rows, 12 sections); `npm run verify:gates` — PASS (the coverage floor is not run by that half-gate command); `npm run knowledge:write` regenerated `KNOWLEDGE_BASE.md`.
- **Budget:** `npm run verify:bundle-budget` — PASS both directions with no ceiling raised. Dev preview 115 chunks / 676 static edges / 134 prepatch entries / 4958 KiB of 4961 KiB, boot 24 chunks / 1221 KiB of 1222 KiB; keeper 107 chunks / 630 edges / 127 entries / 4643 KiB of 4643 KiB, boot 24 chunks / 1218 KiB. The keeper precache stays inside the same ceiling; the change measured the same as base `94e05e9c4`.
- **Checks not run:** `npm run verify:coverage` (CI-owned outer gate), the full test suite, `npm run verify:build` (no import changed), and a browser walk (no keeper-visible UI or wording changed).
