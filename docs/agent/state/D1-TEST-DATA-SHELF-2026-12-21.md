SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — D1 test-data shelf round trip, 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `D1`, row in `AskKim/staging` `plans/workorder-test-signals-and-fixtures.yaml` (`test-data sets | D1 — the exportable test-data shelf`). Waits for `0.1.0-alpha.3`; the tag is cut, so the row is open.
**Base:** fresh `AskKim/A3-5` `origin/main` `6e24a0696` (after the 2026-12-21 MEMORY_JOGGER doc landing).

## PART 1 — FOR HUMANS

### What changed

One small test now proves the exportable test-data shelf: a tiny workspace with one animal is exported to a JSON file in the system temp folder, read back, parsed into an empty workspace, and the animal survives the round trip. The temp file is deleted before the test ends. No sample data lives under `src/` or `public/`, and no new dependency was added.

### Proof

`src/domain/__tests__/ddRestore1.test.ts`, new test `D1 round-trips a small test-data set through a temp file`: 10 tests in that file pass, including the new one. The temp file is written with `writeFileSync`, read with `readFileSync`, parsed with `parseWorkspaceBackupJson`, and removed in a `finally` block with `unlinkSync`. `git status` is clean after the run.

## PART 2 — FOR AI / DEVELOPERS

- **Source change:** none under `src/` or `public/`. Test-only change in `src/domain/__tests__/ddRestore1.test.ts` (extended the existing restore round-trip file).
- **Checks:** `npx vitest run src/domain/__tests__/ddRestore1.test.ts` 10/10 pass; `npm run verify:gates` pass; `git diff --check` clean.
- **Not changed:** no gate, floor, allowlist, boot lock, master prompt, `release.yml` or `deploy-pages.yml` change.
- **Staging / wire:** D1 row marked `[DONE]`; dana wire line appended.
